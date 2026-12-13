import { Suspense } from "react";
import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { firstUnsolved, getCycleSummaries } from "@/lib/cycles";
import { formatDuration } from "@/lib/format";
import { getBooks } from "@/lib/positions";
import CycleTable from "../CycleTable";
import ProgressBar from "../ProgressBar";
import { CARD, PAGE, PRIMARY, SUBTITLE, TITLE } from "../ui";
import { startCycle } from "./actions";

export default function ProfilePage() {
  return (
    <main className={PAGE}>
      <Suspense fallback={<p className="text-muted">Loading…</p>}>
        <Profile />
      </Suspense>
    </main>
  );
}

function Chip({ children }: { children: React.ReactNode }) {
  return (
    <span className="rounded-full bg-bg px-2.5 py-0.5 text-xs font-medium text-muted ring-1 ring-line">
      {children}
    </span>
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
      <h1 className={TITLE}>Your books</h1>
      <p className={SUBTITLE}>Work through a book, then do it again, faster.</p>

      {books.length === 0 ? (
        <p className={`${CARD} mt-8 text-muted`}>No books yet. Your coach will add some soon.</p>
      ) : (
        <ul className="mt-6 flex flex-col gap-5">
          {books.map((book) => {
            const bookCycles = cycles.get(book.id) ?? [];
            const last = bookCycles.at(-1);
            const open = last && !last.finishedAt ? last : null;
            const finished = bookCycles.filter((c) => c.finishedAt);

            return (
              <li key={book.id} className={CARD}>
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0">
                    <h2 className="font-serif text-xl font-semibold">{book.title}</h2>
                    {book.description && (
                      <p className="mt-1 text-sm text-muted">{book.description}</p>
                    )}
                    <div className="mt-3 flex flex-wrap gap-2">
                      <Chip>
                        {book.positionCount} position{book.positionCount === 1 ? "" : "s"}
                      </Chip>
                      {finished.length > 0 && (
                        <Chip>
                          {finished.length} cycle{finished.length === 1 ? "" : "s"} done
                        </Chip>
                      )}
                    </div>
                  </div>

                  {book.positionCount > 0 &&
                    (open ? (
                      <Link
                        href={`/train/${book.id}/${continueAt.get(book.id) ?? ""}`}
                        prefetch={false}
                        className={`${PRIMARY} shrink-0`}
                      >
                        Continue
                      </Link>
                    ) : (
                      <form action={startCycle.bind(null, book.id)} className="shrink-0">
                        <button type="submit" className={PRIMARY}>
                          Start cycle {(last?.number ?? 0) + 1}
                        </button>
                      </form>
                    ))}
                </div>

                {open && (
                  <div className="mt-5 rounded-xl bg-bg p-3 ring-1 ring-line">
                    <div className="mb-2 flex items-baseline justify-between text-sm">
                      <span className="font-medium">Cycle {open.number}</span>
                      <span className="text-muted">
                        {open.solved} / {book.positionCount} solved ·{" "}
                        {formatDuration(open.solvingMs)}
                      </span>
                    </div>
                    <ProgressBar
                      value={open.solved}
                      max={book.positionCount}
                      label={`Cycle ${open.number} progress`}
                    />
                  </div>
                )}

                {finished.length > 0 && <CycleTable cycles={finished} />}
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
