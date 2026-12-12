import "server-only";

// Hardcoded until the database exists. Solutions must never reach the browser,
// which is why this module is server-only.

export type Puzzle = {
  id: string;
  fen: string;
  solution: string[]; // UCI moves, both sides, starting with the side to move
};

export type PublicPuzzle = Pick<Puzzle, "id" | "fen">;

const puzzles: Puzzle[] = [
  {
    id: "back-rank-1",
    fen: "2r3k1/5ppp/8/8/8/8/3R1PPP/3R2K1 w - - 0 1",
    solution: ["d2d8", "c8d8", "d1d8"],
  },
];

export function getPuzzle(id: string): Puzzle | undefined {
  return puzzles.find((p) => p.id === id);
}

export function getPublicPuzzle(id: string): PublicPuzzle | undefined {
  const puzzle = getPuzzle(id);
  return puzzle && { id: puzzle.id, fen: puzzle.fen };
}
