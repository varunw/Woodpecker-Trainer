import { Suspense } from "react";
import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { getTrainingOverview, type TrainingOverview } from "@/lib/cycles";
import { daysSince, timeAgo } from "@/lib/format";
import { getAccounts } from "@/lib/students";
import ConfirmButton from "../ConfirmButton";
import { DANGER } from "../styles";
import { deleteStudent } from "./actions";
import { AddStudentForm, SetPasswordForm } from "./StudentForms";

export default function StudentsPage() {
  return (
    <main className="mx-auto w-full max-w-2xl flex-1 p-6">
      <Suspense fallback={<p className="text-zinc-500">Loading…</p>}>
        <Students />
      </Suspense>
    </main>
  );
}

const DATE = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium" });

async function Students() {
  await requireAdmin("/admin/students");
  const accounts = await getAccounts();
  const overviews = await Promise.all(accounts.map((a) => getTrainingOverview(a.id)));

  return (
    <>
      <h1 className="text-2xl font-semibold">Students</h1>

      <ul className="mt-6 flex flex-col gap-2">
        {accounts.map((a, i) => (
          <li
            key={a.id}
            className="flex flex-col gap-3 rounded-lg border border-zinc-200 px-4 py-3 dark:border-zinc-800"
          >
            <div className="flex items-center justify-between gap-4">
              <div>
                <Link
                  href={`/admin/students/${a.id}`}
                  className="font-medium hover:underline"
                  title="See progress"
                >
                  {a.email}
                </Link>
                <p className="text-sm text-zinc-500">
                  {a.role === "admin" ? "Admin · " : ""}Added {DATE.format(new Date(a.createdAt))}
                </p>
                <TrainingLine overview={overviews[i]} />
              </div>
              {a.role === "student" && (
                <form action={deleteStudent.bind(null, a.id)}>
                  <ConfirmButton
                    message={`Delete ${a.email}? This removes the login and all their progress.`}
                    className={DANGER}
                  >
                    Delete
                  </ConfirmButton>
                </form>
              )}
            </div>
            {a.role === "student" && <SetPasswordForm studentId={a.id} />}
          </li>
        ))}
      </ul>

      <h2 className="mt-10 text-lg font-semibold">Add student</h2>
      <AddStudentForm />
    </>
  );
}

const STALE_DAYS = 7; // highlight students who haven't trained for this long

// "Last trained 3 days ago · 2 cycles open"
function TrainingLine({ overview }: { overview: TrainingOverview }) {
  const { lastTrained, openCycles } = overview;
  const open =
    openCycles > 0 ? ` · ${openCycles} cycle${openCycles === 1 ? "" : "s"} open` : "";
  if (!lastTrained) {
    return <p className="text-sm text-zinc-500">Not trained yet{open}</p>;
  }
  const stale = daysSince(lastTrained) >= STALE_DAYS;
  return (
    <p className={`text-sm ${stale ? "text-amber-600 dark:text-amber-400" : "text-zinc-500"}`}>
      Last trained {timeAgo(lastTrained)}
      {open}
    </p>
  );
}
