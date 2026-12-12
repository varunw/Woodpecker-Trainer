import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { getBook } from "@/lib/admin";
import PositionEditor from "../../../../PositionEditor";

export default function NewPositionPage({
  params,
}: PageProps<"/admin/books/[bookId]/positions/new">) {
  return (
    <main className="mx-auto w-full max-w-4xl flex-1 p-6">
      <Suspense fallback={<p className="text-zinc-500">Loading…</p>}>
        <NewPosition params={params} />
      </Suspense>
    </main>
  );
}

async function NewPosition({
  params,
}: {
  params: PageProps<"/admin/books/[bookId]/positions/new">["params"];
}) {
  const { bookId } = await params;
  await requireAdmin(`/admin/books/${bookId}/positions/new`);
  const book = await getBook(bookId);
  if (!book) notFound();

  return (
    <>
      <Link
        href={`/admin/books/${book.id}`}
        className="text-sm text-zinc-500 hover:underline"
      >
        ← {book.title}
      </Link>
      <h1 className="mb-6 mt-2 text-2xl font-semibold">New position</h1>
      <PositionEditor
        bookId={book.id}
        positionId={null}
        initialFen=""
        initialMoves={[]}
      />
    </>
  );
}
