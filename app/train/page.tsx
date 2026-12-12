import { notFound } from "next/navigation";
import { getPublicPuzzle } from "@/lib/puzzles";
import TrainingBoard from "./TrainingBoard";

export default function TrainPage() {
  const puzzle = getPublicPuzzle("back-rank-1");
  if (!puzzle) notFound();

  return (
    <main className="flex flex-1 flex-col items-center justify-center p-6">
      <TrainingBoard puzzleId={puzzle.id} fen={puzzle.fen} />
    </main>
  );
}
