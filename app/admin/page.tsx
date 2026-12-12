import { Suspense } from "react";
import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { getBooks } from "@/lib/positions";
import { createBook } from "./actions";
import { INPUT, PRIMARY, SECONDARY } from "./styles";

export default function AdminPage() {
  return (
    <main className="mx-auto w-full max-w-2xl flex-1 p-6">
      <Suspense fallback={<p className="text-zinc-500">Loading…</p>}>
        <Admin />
      </Suspense>
    </main>
  );
}

async function Admin() {
  await requireAdmin("/admin");
  const books = await getBooks();

  return (
    <>
      <h1 className="text-2xl font-semibold">Books</h1>

      {books.length === 0 ? (
        <p className="mt-6 text-zinc-600 dark:text-zinc-400">No books yet.</p>
      ) : (
        <ul className="mt-6 flex flex-col gap-2">
          {books.map((book) => (
            <li
              key={book.id}
              className="flex items-center justify-between gap-4 rounded-lg border border-zinc-200 px-4 py-3 dark:border-zinc-800"
            >
              <div>
                <p className="font-medium">{book.title}</p>
                <p className="text-sm text-zinc-500">
                  {book.positionCount} position{book.positionCount === 1 ? "" : "s"}
                </p>
              </div>
              <Link href={`/admin/books/${book.id}`} className={SECONDARY}>
                Edit
              </Link>
            </li>
          ))}
        </ul>
      )}

      <h2 className="mt-10 text-lg font-semibold">New book</h2>
      <form action={createBook} className="mt-3 flex flex-col gap-3">
        <input name="title" required placeholder="Title" className={INPUT} />
        <textarea
          name="description"
          rows={2}
          placeholder="Description (optional)"
          className={INPUT}
        />
        <div>
          <button type="submit" className={PRIMARY}>
            Create book
          </button>
        </div>
      </form>
    </>
  );
}
