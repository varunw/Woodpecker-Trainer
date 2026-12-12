"use server";

import { Chess } from "chess.js";
import { getCurrentUser } from "@/lib/auth";
import { getSolution } from "@/lib/positions";

export type CheckMoveResult =
  | { correct: false }
  | { correct: true; reply: string | null; done: boolean };

const UCI = /^[a-h][1-8][a-h][1-8][qrbn]?$/;

// `moves` = every move played so far in this attempt (including opponent
// replies), with the newest move last.
export async function checkMove(
  positionId: string,
  moves: string[],
): Promise<CheckMoveResult> {
  if (typeof positionId !== "string" || !Array.isArray(moves)) {
    return { correct: false };
  }
  if (moves.length === 0) return { correct: false };

  // Server actions are public endpoints: check the login here too.
  if (!(await getCurrentUser())) return { correct: false };

  const position = await getSolution(positionId);
  if (!position) return { correct: false };

  const { fen, solution } = position;
  const index = moves.length - 1;
  if (index >= solution.length) return { correct: false };

  // Earlier moves must follow the solution; the new move must be legal.
  const game = new Chess(fen);
  for (let i = 0; i < moves.length; i++) {
    const move = moves[i];
    if (typeof move !== "string" || !UCI.test(move)) return { correct: false };
    if (i < index && move !== solution[i]) return { correct: false };
    try {
      game.move({
        from: move.slice(0, 2),
        to: move.slice(2, 4),
        promotion: move[4],
      });
    } catch {
      return { correct: false };
    }
  }

  if (moves[index] !== solution[index]) return { correct: false };

  const reply = solution[index + 1] ?? null;
  const done = index + (reply ? 2 : 1) >= solution.length;
  return { correct: true, reply, done };
}
