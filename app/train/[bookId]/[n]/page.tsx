import { Suspense } from "react";
import { notFound, redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { getCycleCounts, getOpenCycle } from "@/lib/cycles";
import { getPositionForStudent } from "@/lib/positions";
import ProgressBar from "../../../ProgressBar";
import TrainingBoard from "../../TrainingBoard";

export default function TrainPositionPage({
  params,
}: PageProps<"/train/[bookId]/[n]">) {
  return (
    <main className="flex flex-1 flex-col items-center px-4 py-6 sm:justify-center sm:py-10">
      <Suspense fallback={<p className="text-muted">Loading position…</p>}>
        <Position params={params} />
      </Suspense>
    </main>
  );
}

async function Position({
  params,
}: {
  params: PageProps<"/train/[bookId]/[n]">["params"];
}) {
  const { bookId, n } = await params;
  const user = await requireUser(`/train/${bookId}/${n}`);
  const position = await getPositionForStudent(bookId, Number(n));
  if (!position) notFound();

  // Training always happens inside a cycle, started from the profile page.
  const cycle = await getOpenCycle(user.id, bookId);
  if (!cycle) return redirect("/profile");
  const counts = await getCycleCounts(cycle);

  const nextHref =
    position.nextSortOrder === null
      ? null
      : `/train/${bookId}/${position.nextSortOrder}`;

  const whiteToMove = position.fen.split(" ")[1] !== "b";

  return (
    <div className="flex w-[min(480px,92vw)] flex-col gap-4">
      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between gap-3">
          <p className="font-serif text-xl font-semibold">Position {n}</p>
          <span className="flex items-center gap-2 rounded-full bg-card px-3 py-1 text-sm font-medium ring-1 ring-line">
            <span
              aria-hidden
              className={`size-3 rounded-full ring-1 ring-ink/40 ${whiteToMove ? "bg-white" : "bg-zinc-900"}`}
            />
            {whiteToMove ? "White" : "Black"} to move
          </span>
        </div>
        <div className="flex items-center gap-3 text-xs text-muted">
          <span className="shrink-0">Cycle {cycle.number}</span>
          <ProgressBar
            value={counts.solved}
            max={counts.total}
            label={`Cycle ${cycle.number} progress`}
          />
          <span className="shrink-0 tabular-nums">
            {counts.solved} / {counts.total}
          </span>
        </div>
      </div>
      {/* Next.js keeps visited pages' state alive; the cycle in the key gives
          each cycle a fresh board (and a fresh attempt) for this position. */}
      <TrainingBoard
        key={`${cycle.id}:${position.id}`}
        positionId={position.id}
        fen={position.fen}
        nextHref={nextHref}
        cycleNumber={cycle.number}
      />
    </div>
  );
}
