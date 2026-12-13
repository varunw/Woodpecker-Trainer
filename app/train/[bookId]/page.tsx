import { Suspense } from "react";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { finishCycleIfComplete, firstUnsolved, getOpenCycle } from "@/lib/cycles";

// Continue a book: go to the first position not yet solved in the open cycle.
export default function ContinueBookPage({
  params,
}: PageProps<"/train/[bookId]">) {
  return (
    <main className="flex flex-1 flex-col items-center justify-center p-6">
      <Suspense fallback={<p className="text-zinc-500">Loading…</p>}>
        <GoToNextPosition params={params} />
      </Suspense>
    </main>
  );
}

async function GoToNextPosition({
  params,
}: {
  params: PageProps<"/train/[bookId]">["params"];
}) {
  const { bookId } = await params;
  const user = await requireUser(`/train/${bookId}`);

  const cycle = await getOpenCycle(user.id, bookId);
  if (!cycle) return redirect("/profile");

  const next = await firstUnsolved(cycle);
  if (next !== null) return redirect(`/train/${bookId}/${next}`);

  // Everything is solved (for example, a position was deleted mid-cycle).
  await finishCycleIfComplete(cycle);
  return redirect("/profile");
}
