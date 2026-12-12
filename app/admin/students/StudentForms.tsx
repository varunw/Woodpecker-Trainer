"use client";

import { useActionState } from "react";
import { createStudent, setPassword, type FormState } from "./actions";
import { INPUT, PRIMARY, SECONDARY } from "../styles";

const START: FormState = { error: null, message: null, n: 0 };

function Feedback({ state }: { state: FormState }) {
  if (state.error) return <p className="text-sm text-red-600">{state.error}</p>;
  if (state.message) return <p className="text-sm text-green-700 dark:text-green-400">{state.message}</p>;
  return null;
}

export function AddStudentForm() {
  const [state, action, pending] = useActionState(createStudent, START);

  // key: a new form after each success, so the fields clear.
  return (
    <form key={state.n} action={action} className="mt-3 flex flex-col gap-3">
      <input
        name="email"
        type="email"
        required
        placeholder="Email"
        defaultValue={state.email}
        autoComplete="off"
        className={INPUT}
      />
      {/* Shown as plain text so you can copy it to send to the student. */}
      <input
        name="password"
        type="text"
        required
        placeholder="Starting password (8+ characters)"
        autoComplete="off"
        className={INPUT}
      />
      <Feedback state={state} />
      <div>
        <button type="submit" disabled={pending} className={PRIMARY}>
          {pending ? "Creating…" : "Create student"}
        </button>
      </div>
    </form>
  );
}

export function SetPasswordForm({ studentId }: { studentId: string }) {
  const [state, action, pending] = useActionState(
    setPassword.bind(null, studentId),
    START,
  );

  return (
    <form key={state.n} action={action} className="flex flex-col gap-1">
      <div className="flex gap-2">
        <input
          name="password"
          type="text"
          required
          placeholder="New password"
          autoComplete="off"
          className={`${INPUT} py-1.5 text-sm`}
        />
        <button type="submit" disabled={pending} className={`${SECONDARY} shrink-0`}>
          Set password
        </button>
      </div>
      <Feedback state={state} />
    </form>
  );
}
