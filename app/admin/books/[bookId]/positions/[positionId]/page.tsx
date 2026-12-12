import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { getBook, getPosition } from "@/lib/admin";
import PositionEditor from "../../../../PositionEditor";

// Sends the solution to the browser: allowed only because this page is
// admin-only (requireAdmin). Student pages never receive solutions.
export default function EditPositionPage({
  params,
}: PageProps<"/admin/books/[bookId]/positions/[positionId]">) {
  return (
    <main className="mx-auto w-full max-w-4xl flex-1 p-6">
      <Suspense fallback={<p className="text-zinc-500">Loading…</p>}>
        <EditPosition params={params} />
      </Suspense>
    </main>
  );
}

async function EditPosition({
  params,
}: {
  params: PageProps<"/admin/books/[bookId]/positions/[positionId]">["params"];
}) {
  const { bookId, positionId } = await params;
  await requireAdmin(`/admin/books/${bookId}/positions/${positionId}`);

  const [book, position] = await Promise.all([
    getBook(bookId),
    getPosition(positionId),
  ]);
  if (!book || !position || position.bookId !== book.id) notFound();

  return (
    <>
      <Link
        href={`/admin/books/${book.id}`}
        className="text-sm text-zinc-500 hover:underline"
      >
        ← {book.title}
      </Link>
      <h1 className="mb-6 mt-2 text-2xl font-semibold">Edit position</h1>
      <PositionEditor
        bookId={book.id}
        positionId={position.id}
        initialFen={position.fen}
        initialMoves={position.solution}
      />
    </>
  );
}
