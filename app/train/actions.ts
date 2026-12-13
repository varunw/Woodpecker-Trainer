"use server";

import { Chess } from "chess.js";
import { getCurrentUser } from "@/lib/auth";
import { getSolution } from "@/lib/positions";
import {
  finishAttempt,
  getOpenAttempt,
  recordMistake,
  startAttempt,
} from "@/lib/attempts";
import { finishCycleIfComplete, getCycle, getOpenCycle } from "@/lib/cycles";

export type BeginAttemptResult = { attemptId: string } | { error: true };

// Called once when a position appears on the board: starts the clock.
// Needs an open cycle for the position's book.
export async function beginAttempt(positionId: string): Promise<BeginAttemptResult> {
  if (typeof positionId !== "string") return { error: true };
  const user = await getCurrentUser();
  if (!user) return { error: true };

  const position = await getSolution(positionId);
  if (!position) return { error: true };
  const cycle = await getOpenCycle(user.id, position.bookId);
  if (!cycle) return { error: true };

  return { attemptId: await startAttempt(user.id, positionId, cycle.id) };
}

export type CheckMoveResult =
  // The move follows the solution. cycleDone: this solved the cycle's last position.
  | {
      result: "correct";
      reply: string | null;
      done: boolean;
      mistakes: number;
      cycleDone: boolean;
    }
  // A legal move that isn't the solution: counted as a mistake.
  | { result: "wrong"; mistakes: number }
  // Not logged in, unknown position or attempt, or moves that don't fit.
  | { result: "error" };

const ERROR = { result: "error" } as const;
const UCI = /^[a-h][1-8][a-h][1-8][qrbn]?$/;

// `moves` = every move played so far in this attempt (including opponent
// replies), with the newest move last. `attemptId` comes from beginAttempt.
export async function checkMove(
  positionId: string,
  moves: string[],
  attemptId: string,
): Promise<CheckMoveResult> {
  if (typeof positionId !== "string" || typeof attemptId !== "string") return ERROR;
  if (!Array.isArray(moves) || moves.length === 0) return ERROR;

  // Server actions are public endpoints: check the login here too.
  const user = await getCurrentUser();
  if (!user) return ERROR;

  const position = await getSolution(positionId);
  if (!position) return ERROR;

  const { fen, solution } = position;
  const index = moves.length - 1;
  if (index >= solution.length) return ERROR;

  // Earlier moves must follow the solution; the new move must be legal.
  const game = new Chess(fen);
  for (let i = 0; i < moves.length; i++) {
    const move = moves[i];
    if (typeof move !== "string" || !UCI.test(move)) return ERROR;
    if (i < index && move !== solution[i]) return ERROR;
    try {
      game.move({
        from: move.slice(0, 2),
        to: move.slice(2, 4),
        promotion: move[4],
      });
    } catch {
      return ERROR;
    }
  }

  const attempt = await getOpenAttempt(attemptId, user.id, positionId);
  if (!attempt) return ERROR;

  if (moves[index] !== solution[index]) {
    const mistakes = await recordMistake(attempt);
    return { result: "wrong", mistakes };
  }

  const reply = solution[index + 1] ?? null;
  const done = index + (reply ? 2 : 1) >= solution.length;
  let cycleDone = false;
  if (done) {
    await finishAttempt(attempt.id);
    const cycle = await getCycle(attempt.cycleId);
    // Only report the cycle finishing if it was still open before this move.
    if (cycle && !cycle.finishedAt) cycleDone = await finishCycleIfComplete(cycle);
  }

  return { result: "correct", reply, done, mistakes: attempt.mistakes, cycleDone };
}
