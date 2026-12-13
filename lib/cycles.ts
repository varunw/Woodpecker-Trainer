import "server-only";
import { supabaseAdmin } from "./supabase/admin";
import { allRows } from "./supabase/all-rows";
import { isUuid } from "./positions";

// Woodpecker cycles: one pass through a whole book. A student has at most one
// open cycle per book; every attempt belongs to a cycle. Only the first
// finished attempt at each position in a cycle counts towards its stats.

export type Cycle = {
  id: string;
  bookId: string;
  number: number;
  startedAt: Date;
  finishedAt: Date | null;
};

export type CycleSummary = Cycle & {
  solved: number; // positions with a finished attempt in this cycle
  clean: number; // ...whose first finished attempt had no mistakes
  solvingMs: number; // time from each position appearing until solved, summed
  lastTrained: Date | null; // latest finished attempt in this cycle
};

type CycleRow = {
  id: string;
  book_id: string;
  number: number;
  started_at: string;
  finished_at: string | null;
};

const CYCLE_COLUMNS = "id, book_id, number, started_at, finished_at";

function toCycle(row: CycleRow): Cycle {
  return {
    id: row.id,
    bookId: row.book_id,
    number: row.number,
    startedAt: new Date(row.started_at),
    finishedAt: row.finished_at ? new Date(row.finished_at) : null,
  };
}

export async function getOpenCycle(userId: string, bookId: string): Promise<Cycle | null> {
  if (!isUuid(bookId)) return null;
  const { data, error } = await supabaseAdmin()
    .from("cycles")
    .select(CYCLE_COLUMNS)
    .eq("user_id", userId)
    .eq("book_id", bookId)
    .is("finished_at", null)
    .maybeSingle();
  if (error) throw error;
  return data ? toCycle(data) : null;
}

// Starts the next cycle, or returns the open one if there is one.
export async function startCycle(userId: string, bookId: string): Promise<Cycle | null> {
  if (!isUuid(bookId)) return null;
  const open = await getOpenCycle(userId, bookId);
  if (open) return open;

  const db = supabaseAdmin();
  const { data: last, error } = await db
    .from("cycles")
    .select("number")
    .eq("user_id", userId)
    .eq("book_id", bookId)
    .order("number", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) throw error;

  const { data, error: insertError } = await db
    .from("cycles")
    .insert({
      user_id: userId,
      book_id: bookId,
      number: (last?.number ?? 0) + 1,
      started_at: new Date().toISOString(), // same clock as the attempts
    })
    .select(CYCLE_COLUMNS)
    .single();
  // A double click can race: the unique indexes let only one insert win.
  if (insertError) return getOpenCycle(userId, bookId);
  return toCycle(data);
}

// Positions of the cycle's book, in order, and which are solved in the cycle.
async function cycleProgress(cycle: Cycle) {
  const db = supabaseAdmin();
  // Books can have over 1000 positions, so fetch every page.
  const [positions, attempts] = await Promise.all([
    allRows<{ id: string; sort_order: number }>((from, to) =>
      db
        .from("positions")
        .select("id, sort_order")
        .eq("book_id", cycle.bookId)
        .order("sort_order")
        .range(from, to),
    ),
    allRows<{ position_id: string }>((from, to) =>
      db
        .from("attempts")
        .select("position_id")
        .eq("cycle_id", cycle.id)
        .not("finished_at", "is", null)
        .order("id")
        .range(from, to),
    ),
  ]);

  const solved = new Set(attempts.map((a) => a.position_id));
  return { positions, solved };
}

// For the line above the board: "Cycle 2 · 12 / 40".
export async function getCycleCounts(cycle: Cycle): Promise<{ solved: number; total: number }> {
  const { positions, solved } = await cycleProgress(cycle);
  return {
    solved: positions.filter((p) => solved.has(p.id)).length,
    total: positions.length,
  };
}

// The first position number not yet solved in this cycle, or null.
export async function firstUnsolved(cycle: Cycle): Promise<number | null> {
  const { positions, solved } = await cycleProgress(cycle);
  return positions.find((p) => !solved.has(p.id))?.sort_order ?? null;
}

// Marks the cycle finished once every position in the book is solved in it.
// Returns true if the cycle is finished.
export async function finishCycleIfComplete(cycle: Cycle): Promise<boolean> {
  if (cycle.finishedAt) return true;
  const { positions, solved } = await cycleProgress(cycle);
  if (positions.length === 0 || positions.some((p) => !solved.has(p.id))) return false;

  const { error } = await supabaseAdmin()
    .from("cycles")
    .update({ finished_at: new Date().toISOString() })
    .eq("id", cycle.id)
    .is("finished_at", null);
  if (error) throw error;
  return true;
}

export async function getCycle(cycleId: string): Promise<Cycle | null> {
  if (!isUuid(cycleId)) return null;
  const { data, error } = await supabaseAdmin()
    .from("cycles")
    .select(CYCLE_COLUMNS)
    .eq("id", cycleId)
    .maybeSingle();
  if (error) throw error;
  return data ? toCycle(data) : null;
}

type AttemptRow = {
  cycle_id: string;
  position_id: string;
  started_at: string;
  finished_at: string;
  mistakes: number;
};

// All of a student's cycles with their stats, per book id, oldest cycle first.
export async function getCycleSummaries(userId: string): Promise<Map<string, CycleSummary[]>> {
  const db = supabaseAdmin();
  const [cycles, attempts] = await Promise.all([
    allRows<CycleRow>((from, to) =>
      db.from("cycles").select(CYCLE_COLUMNS).eq("user_id", userId).order("id").range(from, to),
    ),
    // Many cycles of a big book add up to well over 1000 attempts.
    allRows<AttemptRow>((from, to) =>
      db
        .from("attempts")
        .select("cycle_id, position_id, started_at, finished_at, mistakes")
        .eq("user_id", userId)
        .not("cycle_id", "is", null)
        .not("finished_at", "is", null)
        .order("finished_at")
        .order("id")
        .range(from, to),
    ),
  ]);

  const summaries = new Map<string, CycleSummary>();
  for (const row of cycles.sort((a, b) => a.number - b.number)) {
    summaries.set(row.id, {
      ...toCycle(row),
      solved: 0,
      clean: 0,
      solvingMs: 0,
      lastTrained: null,
    });
  }

  // Oldest first, so the first attempt seen for a position is the one that counts.
  const counted = new Set<string>();
  for (const a of attempts) {
    const key = `${a.cycle_id}:${a.position_id}`;
    const summary = summaries.get(a.cycle_id);
    if (!summary) continue;
    summary.lastTrained = new Date(a.finished_at); // rows are oldest first
    if (counted.has(key)) continue;
    counted.add(key);
    summary.solved++;
    if (a.mistakes === 0) summary.clean++;
    summary.solvingMs += Math.max(0, Date.parse(a.finished_at) - Date.parse(a.started_at));
  }

  const byBook = new Map<string, CycleSummary[]>();
  for (const summary of summaries.values()) {
    const list = byBook.get(summary.bookId) ?? [];
    list.push(summary);
    byBook.set(summary.bookId, list);
  }
  return byBook;
}

export type TrainingOverview = { lastTrained: Date | null; openCycles: number };

// For the admin Students page: when each user last finished a position in a
// cycle, and how many cycles they have open. One small query per user.
export async function getTrainingOverview(userId: string): Promise<TrainingOverview> {
  const db = supabaseAdmin();
  const [latest, open] = await Promise.all([
    db
      .from("attempts")
      .select("finished_at")
      .eq("user_id", userId)
      .not("cycle_id", "is", null)
      .not("finished_at", "is", null)
      .order("finished_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
    db
      .from("cycles")
      .select("id", { count: "exact", head: true })
      .eq("user_id", userId)
      .is("finished_at", null),
  ]);
  if (latest.error) throw latest.error;
  if (open.error) throw open.error;
  return {
    lastTrained: latest.data ? new Date(latest.data.finished_at) : null,
    openCycles: open.count ?? 0,
  };
}
