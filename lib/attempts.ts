import "server-only";
import { supabaseAdmin } from "./supabase/admin";
import { isUuid } from "./positions";

// Attempts are written only here, on the server, for a user id that came
// from getCurrentUser() - never from the browser.

export type OpenAttempt = { id: string; mistakes: number; cycleId: string };

// Called when a position appears, so thinking time before the first move counts.
export async function startAttempt(
  userId: string,
  positionId: string,
  cycleId: string,
): Promise<string> {
  const { data, error } = await supabaseAdmin()
    .from("attempts")
    // Stamp the start with the same clock as finishAttempt, so durations
    // aren't skewed by a difference between this server and the database.
    .insert({
      user_id: userId,
      position_id: positionId,
      cycle_id: cycleId,
      started_at: new Date().toISOString(),
    })
    .select("id")
    .single();
  if (error) throw error;
  return data.id;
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
    .select("id, mistakes, cycle_id")
    .eq("id", attemptId)
    .eq("user_id", userId)
    .eq("position_id", positionId)
    .is("finished_at", null)
    .not("cycle_id", "is", null)
    .maybeSingle();
  if (error) throw error;
  return data && { id: data.id, mistakes: data.mistakes, cycleId: data.cycle_id };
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
