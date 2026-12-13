import { Suspense } from "react";
import { notFound, redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { getCycleCounts, getOpenCycle } from "@/lib/cycles";
import { getPositionForStudent } from "@/lib/positions";
import TrainingBoard from "../../TrainingBoard";

export default function TrainPositionPage({
  params,
}: PageProps<"/train/[bookId]/[n]">) {
  return (
    <main className="flex flex-1 flex-col items-center justify-center p-6">
      <Suspense fallback={<p className="text-zinc-500">Loading position…</p>}>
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

  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm text-zinc-500">
        Cycle {cycle.number} · {counts.solved} / {counts.total} solved · Position {n}
      </p>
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
