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

export type CheckMoveResult =
  // The move follows the solution.
  | {
      result: "correct";
      attemptId: string;
      reply: string | null;
      done: boolean;
      mistakes: number;
    }
  // A legal move that isn't the solution: counted as a mistake.
  | { result: "wrong"; attemptId: string; mistakes: number }
  // Not logged in, unknown position or attempt, or moves that don't fit.
  | { result: "error" };

const ERROR = { result: "error" } as const;
const UCI = /^[a-h][1-8][a-h][1-8][qrbn]?$/;

// `moves` = every move played so far in this attempt (including opponent
// replies), with the newest move last. `attemptId` is null for the first
// move of an attempt; the server then creates the attempt and returns its id.
export async function checkMove(
  positionId: string,
  moves: string[],
  attemptId: string | null,
): Promise<CheckMoveResult> {
  if (typeof positionId !== "string" || !Array.isArray(moves)) return ERROR;
  if (moves.length === 0) return ERROR;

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

  // The first move starts a new attempt; later moves continue the open one.
  let attempt;
  if (attemptId === null) {
    if (index !== 0) return ERROR;
    attempt = await startAttempt(user.id, positionId);
  } else {
    if (typeof attemptId !== "string") return ERROR;
    attempt = await getOpenAttempt(attemptId, user.id, positionId);
    if (!attempt) return ERROR;
  }

  if (moves[index] !== solution[index]) {
    const mistakes = await recordMistake(attempt);
    return { result: "wrong", attemptId: attempt.id, mistakes };
  }

  const reply = solution[index + 1] ?? null;
  const done = index + (reply ? 2 : 1) >= solution.length;
  if (done) await finishAttempt(attempt.id);

  return {
    result: "correct",
    attemptId: attempt.id,
    reply,
    done,
    mistakes: attempt.mistakes,
  };
}
