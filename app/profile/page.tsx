import { Suspense } from "react";
import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { getBooks } from "@/lib/positions";

export default function ProfilePage() {
  return (
    <main className="mx-auto w-full max-w-2xl flex-1 p-6">
      <Suspense fallback={<p className="text-zinc-500">Loading…</p>}>
        <Profile />
      </Suspense>
    </main>
  );
}

async function Profile() {
  const user = await requireUser("/profile");
  const books = await getBooks();

  return (
    <>
      <h1 className="text-2xl font-semibold">Your books</h1>
      <p className="mt-1 text-sm text-zinc-500">Signed in as {user.email}</p>

      {books.length === 0 ? (
        <p className="mt-8 text-zinc-600 dark:text-zinc-400">No books yet.</p>
      ) : (
        <ul className="mt-6 flex flex-col gap-4">
          {books.map((book) => (
            <li
              key={book.id}
              className="flex items-center justify-between gap-4 rounded-lg border border-zinc-200 p-4 dark:border-zinc-800"
            >
              <div>
                <h2 className="font-medium">{book.title}</h2>
                {book.description && (
                  <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
                    {book.description}
                  </p>
                )}
                <p className="mt-2 text-sm text-zinc-500">
                  {book.positionCount === 0
                    ? "No positions yet"
                    : `${book.positionCount} position${book.positionCount === 1 ? "" : "s"}`}
                </p>
              </div>
              {book.positionCount > 0 && (
                <Link
                  href={`/train/${book.id}`}
                  className="shrink-0 rounded-md bg-zinc-900 px-5 py-2 font-medium text-white hover:bg-zinc-700 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-300"
                >
                  Start
                </Link>
              )}
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
