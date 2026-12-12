import { Suspense } from "react";
import { notFound, redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { getFirstSortOrder } from "@/lib/positions";

// Start a book: go to its first position.
export default function StartBookPage({
  params,
}: PageProps<"/train/[bookId]">) {
  return (
    <main className="flex flex-1 flex-col items-center justify-center p-6">
      <Suspense fallback={<p className="text-zinc-500">Loading…</p>}>
        <GoToFirstPosition params={params} />
      </Suspense>
    </main>
  );
}

async function GoToFirstPosition({
  params,
}: {
  params: PageProps<"/train/[bookId]">["params"];
}) {
  const { bookId } = await params;
  await requireUser(`/train/${bookId}`);

  const first = await getFirstSortOrder(bookId);
  if (first === null) notFound();
  return redirect(`/train/${bookId}/${first}`);
}
