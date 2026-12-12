import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { getFirstPosition } from "@/lib/positions";

// Temporary: jump to the first book's first position.
// The profile page (book list) will replace this.
export default function TrainPage() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center p-6">
      <Suspense fallback={<p className="text-zinc-500">Loading…</p>}>
        <GoToFirstPosition />
      </Suspense>
    </main>
  );
}

async function GoToFirstPosition() {
  await connection(); // read the database per request, not at build time
  const first = await getFirstPosition();
  if (!first) {
    return <p className="text-zinc-600">No books yet.</p>;
  }
  redirect(`/train/${first.bookId}/${first.sortOrder}`);
}
