import { Suspense } from "react";
import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { getBooks } from "@/lib/positions";
import { getBookProgress, type BookProgress } from "@/lib/attempts";

// "4 positions · 2 clean · 1 with mistakes"
function progressText(count: number, progress?: BookProgress): string {
  const parts = [`${count} position${count === 1 ? "" : "s"}`];
  if (progress) {
    parts.push(`${progress.clean} clean`);
    parts.push(`${progress.withMistakes} with mistakes`);
  }
  return parts.join(" · ");
}

function formatDate(date: Date): string {
  return date.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
}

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
  const [books, progress] = await Promise.all([
    getBooks(),
    getBookProgress(user.id),
  ]);
  const rows = books.map((book) => ({
    ...book,
    progress: progress.get(book.id),
  }));

  return (
    <>
      <h1 className="text-2xl font-semibold">Your books</h1>
      <p className="mt-1 text-sm text-zinc-500">Signed in as {user.email}</p>

      {rows.length === 0 ? (
        <p className="mt-8 text-zinc-600 dark:text-zinc-400">No books yet.</p>
      ) : (
        <ul className="mt-6 flex flex-col gap-4">
          {rows.map((book) => (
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
                    : progressText(book.positionCount, book.progress)}
                </p>
                {book.progress && (
                  <p className="mt-1 text-xs text-zinc-400">
                    Last trained {formatDate(book.progress.lastTrained)}
                  </p>
                )}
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
