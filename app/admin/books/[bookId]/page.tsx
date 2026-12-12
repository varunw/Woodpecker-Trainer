import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { getBook, getPositions } from "@/lib/admin";
import { solutionToSan } from "@/lib/solution";
import {
  deleteBook,
  deletePosition,
  movePosition,
  updateBook,
} from "../../actions";
import ConfirmButton from "../../ConfirmButton";
import MiniBoard from "../../MiniBoard";
import { DANGER, INPUT, PRIMARY, SECONDARY } from "../../styles";

export default function AdminBookPage({
  params,
}: PageProps<"/admin/books/[bookId]">) {
  return (
    <main className="mx-auto w-full max-w-2xl flex-1 p-6">
      <Suspense fallback={<p className="text-zinc-500">Loading…</p>}>
        <AdminBook params={params} />
      </Suspense>
    </main>
  );
}

async function AdminBook({
  params,
}: {
  params: PageProps<"/admin/books/[bookId]">["params"];
}) {
  const { bookId } = await params;
  await requireAdmin(`/admin/books/${bookId}`);

  const book = await getBook(bookId);
  if (!book) notFound();
  const positions = await getPositions(bookId);

  return (
    <>
      <Link href="/admin" className="text-sm text-zinc-500 hover:underline">
        ← All books
      </Link>

      <form
        action={updateBook.bind(null, book.id)}
        className="mt-4 flex flex-col gap-3"
      >
        <input
          name="title"
          required
          defaultValue={book.title}
          className={`${INPUT} text-lg font-semibold`}
        />
        <textarea
          name="description"
          rows={2}
          defaultValue={book.description}
          placeholder="Description (optional)"
          className={INPUT}
        />
        <div>
          <button type="submit" className={PRIMARY}>
            Save book
          </button>
        </div>
      </form>

      <div className="mt-10 flex items-center justify-between">
        <h2 className="text-lg font-semibold">
          Positions ({positions.length})
        </h2>
        <Link href={`/admin/books/${book.id}/positions/new`} className={PRIMARY}>
          Add position
        </Link>
      </div>

      {positions.length === 0 ? (
        <p className="mt-4 text-zinc-600 dark:text-zinc-400">No positions yet.</p>
      ) : (
        <ol className="mt-4 flex flex-col gap-3">
          {positions.map((p, i) => (
            <li
              key={p.id}
              className="flex items-center gap-4 rounded-lg border border-zinc-200 p-3 dark:border-zinc-800"
            >
              <span className="w-6 text-right text-sm text-zinc-500">{i + 1}</span>
              <MiniBoard id={p.id} fen={p.fen} />
              <p className="flex-1 font-mono text-sm">
                {solutionToSan(p.fen, p.solution)}
              </p>
              <div className="flex flex-col gap-1">
                <div className="flex gap-1">
                  <form action={movePosition.bind(null, p.id, "up")}>
                    <button
                      type="submit"
                      disabled={i === 0}
                      aria-label="Move up"
                      className={SECONDARY}
                    >
                      ↑
                    </button>
                  </form>
                  <form action={movePosition.bind(null, p.id, "down")}>
                    <button
                      type="submit"
                      disabled={i === positions.length - 1}
                      aria-label="Move down"
                      className={SECONDARY}
                    >
                      ↓
                    </button>
                  </form>
                </div>
                <Link
                  href={`/admin/books/${book.id}/positions/${p.id}`}
                  className={`${SECONDARY} text-center`}
                >
                  Edit
                </Link>
                <form action={deletePosition.bind(null, p.id)}>
                  <ConfirmButton
                    message="Delete this position? Students' attempts at it are deleted too."
                    className={`${DANGER} w-full`}
                  >
                    Delete
                  </ConfirmButton>
                </form>
              </div>
            </li>
          ))}
        </ol>
      )}

      <div className="mt-12 border-t border-zinc-200 pt-6 dark:border-zinc-800">
        <form action={deleteBook.bind(null, book.id)}>
          <ConfirmButton
            message={`Delete "${book.title}"? This deletes all its positions and every student's attempts at them. It can't be undone.`}
            className={DANGER}
          >
            Delete book
          </ConfirmButton>
        </form>
      </div>
    </>
  );
}
