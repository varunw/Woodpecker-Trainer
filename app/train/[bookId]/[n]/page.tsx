import { Suspense } from "react";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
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
  await requireUser(`/train/${bookId}/${n}`);
  const position = await getPositionForStudent(bookId, Number(n));
  if (!position) notFound();

  const nextHref =
    position.nextSortOrder === null
      ? null
      : `/train/${bookId}/${position.nextSortOrder}`;

  return (
    <TrainingBoard
      key={position.id}
      positionId={position.id}
      fen={position.fen}
      nextHref={nextHref}
    />
  );
}
