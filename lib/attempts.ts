import "server-only";
import { supabaseAdmin } from "./supabase/admin";
import { isUuid } from "./positions";

// Attempts are written only here, on the server, for a user id that came
// from getCurrentUser() - never from the browser.

export type OpenAttempt = { id: string; mistakes: number };

export async function startAttempt(
  userId: string,
  positionId: string,
): Promise<OpenAttempt> {
  const { data, error } = await supabaseAdmin()
    .from("attempts")
    // Stamp the start with the same clock as finishAttempt, so durations
    // aren't skewed by a difference between this server and the database.
    .insert({
      user_id: userId,
      position_id: positionId,
      started_at: new Date().toISOString(),
    })
    .select("id, mistakes")
    .single();
  if (error) throw error;
  return data;
}

// The attempt, if it belongs to this user and position and isn't finished.
export async function getOpenAttempt(
  attemptId: string,
  userId: string,
  positionId: string,
): Promise<OpenAttempt | null> {
  if (!isUuid(attemptId)) return null;

  const { data, error } = await supabaseAdmin()
    .from("attempts")
    .select("id, mistakes")
    .eq("id", attemptId)
    .eq("user_id", userId)
    .eq("position_id", positionId)
    .is("finished_at", null)
    .maybeSingle();
  if (error) throw error;
  return data;
}

// Returns the new mistake count. A plain read-then-write is fine here:
// Next.js sends one server action at a time per browser tab.
export async function recordMistake(attempt: OpenAttempt): Promise<number> {
  const mistakes = attempt.mistakes + 1;
  const { error } = await supabaseAdmin()
    .from("attempts")
    .update({ mistakes })
    .eq("id", attempt.id)
    .is("finished_at", null);
  if (error) throw error;
  return mistakes;
}

export async function finishAttempt(attemptId: string): Promise<void> {
  const { error } = await supabaseAdmin()
    .from("attempts")
    .update({ solved: true, finished_at: new Date().toISOString() })
    .eq("id", attemptId)
    .is("finished_at", null);
  if (error) throw error;
}

export type BookProgress = {
  clean: number; // latest finished attempt had 0 mistakes
  withMistakes: number; // latest finished attempt had 1+ mistakes
  lastTrained: Date;
};

// Progress per book, keyed by book id. For each position only the user's
// latest finished attempt counts. Books with no finished attempts are absent.
export async function getBookProgress(
  userId: string,
): Promise<Map<string, BookProgress>> {
  const { data, error } = await supabaseAdmin()
    .from("attempts")
    .select("position_id, finished_at, mistakes, positions(book_id)")
    .eq("user_id", userId)
    .not("finished_at", "is", null)
    .order("finished_at", { ascending: false });
  if (error) throw error;

  const progress = new Map<string, BookProgress>();
  const counted = new Set<string>();

  for (const attempt of data) {
    if (counted.has(attempt.position_id)) continue; // an older attempt
    counted.add(attempt.position_id);

    const position = attempt.positions as unknown as { book_id: string };
    let book = progress.get(position.book_id);
    if (!book) {
      // Rows are newest first, so the first one seen is the latest.
      book = { clean: 0, withMistakes: 0, lastTrained: new Date(attempt.finished_at) };
      progress.set(position.book_id, book);
    }
    if (attempt.mistakes === 0) book.clean++;
    else book.withMistakes++;
  }
  return progress;
}
