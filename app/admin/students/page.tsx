import { Suspense } from "react";
import { requireAdmin } from "@/lib/auth";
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

  return (
    <>
      <h1 className="text-2xl font-semibold">Students</h1>

      <ul className="mt-6 flex flex-col gap-2">
        {accounts.map((a) => (
          <li
            key={a.id}
            className="flex flex-col gap-3 rounded-lg border border-zinc-200 px-4 py-3 dark:border-zinc-800"
          >
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="font-medium">{a.email}</p>
                <p className="text-sm text-zinc-500">
                  {a.role === "admin" ? "Admin · " : ""}Added {DATE.format(new Date(a.createdAt))}
                </p>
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
