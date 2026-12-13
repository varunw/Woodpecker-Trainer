import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { getCycleSummaries, type CycleSummary } from "@/lib/cycles";
import { formatDuration, timeAgo } from "@/lib/format";
import { getBooks } from "@/lib/positions";
import { getAccount } from "@/lib/students";
import CycleTable from "../../../CycleTable";

// One student's progress, read-only, for the admin.
export default function StudentProgressPage({
  params,
}: PageProps<"/admin/students/[studentId]">) {
  return (
    <main className="mx-auto w-full max-w-2xl flex-1 p-6">
      <Suspense fallback={<p className="text-muted">Loading…</p>}>
        <Progress params={params} />
      </Suspense>
    </main>
  );
}

const DATE = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium" });

async function Progress({
  params,
}: {
  params: PageProps<"/admin/students/[studentId]">["params"];
}) {
  const { studentId } = await params;
  await requireAdmin(`/admin/students/${studentId}`);
  const account = await getAccount(studentId);
  if (!account) notFound();

  const [books, cycles] = await Promise.all([getBooks(), getCycleSummaries(account.id)]);
  const started = books.filter((b) => cycles.has(b.id));
  const notStarted = books.filter((b) => !cycles.has(b.id) && b.positionCount > 0);

  return (
    <>
      <Link href="/admin/students" className="text-sm text-muted hover:underline">
        ← Students
      </Link>
      <h1 className="mt-2 text-2xl font-semibold">{account.email}</h1>
      <p className="mt-1 text-sm text-muted">
        {account.role === "admin" ? "Admin · " : ""}Added {DATE.format(new Date(account.createdAt))}
      </p>

      {started.length === 0 ? (
        <p className="mt-8 text-muted">Hasn&apos;t started a cycle yet.</p>
      ) : (
        <ul className="mt-6 flex flex-col gap-4">
          {started.map((book) => {
            const list = cycles.get(book.id)!;
            const last = list.at(-1)!;
            const open = last.finishedAt ? null : last;
            const finished = list.filter((c) => c.finishedAt);
            return (
              <li
                key={book.id}
                className="rounded-2xl border border-line bg-card p-5"
              >
                <h2 className="font-medium">{book.title}</h2>
                <p className="mt-1 text-sm text-muted">
                  {open
                    ? `Cycle ${open.number} · ${open.solved} / ${book.positionCount} solved · ${formatDuration(open.solvingMs)} solving`
                    : `${finished.length} cycle${finished.length === 1 ? "" : "s"} finished, none open`}
                  {lastTrained(list) && ` · last trained ${timeAgo(lastTrained(list)!)}`}
                </p>
                {finished.length > 0 && <CycleTable cycles={finished} />}
              </li>
            );
          })}
        </ul>
      )}

      {notStarted.length > 0 && (
        <p className="mt-6 text-sm text-muted">
          Not started: {notStarted.map((b) => b.title).join(", ")}
        </p>
      )}
    </>
  );
}

// The latest finished attempt across a book's cycles.
function lastTrained(cycles: CycleSummary[]): Date | null {
  return cycles.reduce<Date | null>(
    (latest, c) => (c.lastTrained && (!latest || c.lastTrained > latest) ? c.lastTrained : latest),
    null,
  );
}
