import { Suspense } from "react";
import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { firstUnsolved, getCycleSummaries, type CycleSummary } from "@/lib/cycles";
import { formatDuration, speedChange } from "@/lib/format";
import { getBooks } from "@/lib/positions";
import { startCycle } from "./actions";

const BUTTON =
  "shrink-0 rounded-md bg-zinc-900 px-5 py-2 font-medium text-white hover:bg-zinc-700 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-300";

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
  const [books, cycles] = await Promise.all([getBooks(), getCycleSummaries(user.id)]);

  // Where Continue goes, worked out now so the link is always current.
  const continueAt = new Map<string, number | null>();
  await Promise.all(
    [...cycles.values()].map(async (list) => {
      const open = list.at(-1);
      if (open && !open.finishedAt) continueAt.set(open.bookId, await firstUnsolved(open));
    }),
  );

  return (
    <>
      <h1 className="text-2xl font-semibold">Your books</h1>
      <p className="mt-1 text-sm text-zinc-500">Signed in as {user.email}</p>

      {books.length === 0 ? (
        <p className="mt-8 text-zinc-600 dark:text-zinc-400">No books yet.</p>
      ) : (
        <ul className="mt-6 flex flex-col gap-4">
          {books.map((book) => {
            const bookCycles = cycles.get(book.id) ?? [];
            const last = bookCycles.at(-1);
            const open = last && !last.finishedAt ? last : null;
            const finished = bookCycles.filter((c) => c.finishedAt);

            return (
              <li
                key={book.id}
                className="rounded-lg border border-zinc-200 p-4 dark:border-zinc-800"
              >
                <div className="flex items-center justify-between gap-4">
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
                        : open
                          ? `Cycle ${open.number} · ${open.solved} / ${book.positionCount} solved · ${formatDuration(open.solvingMs)} solving`
                          : `${book.positionCount} position${book.positionCount === 1 ? "" : "s"}`}
                    </p>
                  </div>

                  {book.positionCount > 0 &&
                    (open ? (
                      <Link
                        href={`/train/${book.id}/${continueAt.get(book.id) ?? ""}`}
                        prefetch={false}
                        className={BUTTON}
                      >
                        Continue
                      </Link>
                    ) : (
                      <form action={startCycle.bind(null, book.id)}>
                        <button type="submit" className={BUTTON}>
                          Start cycle {(last?.number ?? 0) + 1}
                        </button>
                      </form>
                    ))}
                </div>

                {finished.length > 0 && <CycleTable cycles={finished} />}
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}

function CycleTable({ cycles }: { cycles: CycleSummary[] }) {
  return (
    <table className="mt-4 w-full text-left text-sm">
      <thead className="text-xs text-zinc-500">
        <tr>
          <th className="py-1 font-normal">Cycle</th>
          <th className="py-1 font-normal">Clean</th>
          <th className="py-1 font-normal">Solving time</th>
          <th className="py-1 font-normal">Took</th>
          <th className="py-1 font-normal" />
        </tr>
      </thead>
      <tbody>
        {cycles.map((c, i) => (
          <tr key={c.id} className="border-t border-zinc-100 dark:border-zinc-800">
            <td className="py-1">{c.number}</td>
            <td className="py-1">
              {c.clean} / {c.solved}
            </td>
            <td className="py-1">{formatDuration(c.solvingMs)}</td>
            <td className="py-1">
              {formatDuration(c.finishedAt!.getTime() - c.startedAt.getTime())}
            </td>
            <td className="py-1 text-zinc-500">
              {i > 0 ? speedChange(cycles[i - 1].solvingMs, c.solvingMs) : ""}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
