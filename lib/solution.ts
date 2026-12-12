import { Chess } from "chess.js";

// Shared by the admin editor (browser) and the admin actions (server).

const UCI = /^[a-h][1-8][a-h][1-8][qrbn]?$/;

// Returns an error message, or null if the FEN and solution are usable:
// a valid position, legal moves, starting and ending with the student's move.
export function checkSolution(fen: string, moves: string[]): string | null {
  let game: Chess;
  try {
    game = new Chess(fen);
  } catch {
    return "That FEN isn't a valid position.";
  }
  if (game.isGameOver()) return "The game is already over in this position.";

  if (moves.length === 0) return "Record at least one move.";
  if (moves.length % 2 === 0) {
    return "The solution must end with the student's move.";
  }

  for (const move of moves) {
    if (typeof move !== "string" || !UCI.test(move)) {
      return `"${move}" isn't a move.`;
    }
    try {
      game.move({ from: move.slice(0, 2), to: move.slice(2, 4), promotion: move[4] });
    } catch {
      return `${move} isn't legal here.`;
    }
  }
  return null;
}

// "1. Rd8+ Rxd8 2. Rxd8#" (or "1... Rd1+ 2. Rxd1 Rxd1#" when Black starts).
export function solutionToSan(fen: string, moves: string[]): string {
  const game = new Chess(fen);
  const parts: string[] = [];
  for (const move of moves) {
    const number = game.moveNumber();
    const white = game.turn() === "w";
    const san = game.move({
      from: move.slice(0, 2),
      to: move.slice(2, 4),
      promotion: move[4],
    }).san;
    if (white) parts.push(`${number}. ${san}`);
    else if (parts.length === 0) parts.push(`${number}... ${san}`);
    else parts.push(san);
  }
  return parts.join(" ");
}
