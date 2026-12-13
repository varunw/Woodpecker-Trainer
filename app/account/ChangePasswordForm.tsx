"use client";

import { useActionState } from "react";
import { MIN_PASSWORD } from "@/lib/password";
import { ERROR_TEXT, INPUT, PRIMARY, SUCCESS_TEXT } from "../ui";
import { changePassword, type PasswordState } from "./actions";

const START: PasswordState = { error: null, message: null, n: 0 };

export default function ChangePasswordForm({ email }: { email: string }) {
  const [state, action, pending] = useActionState(changePassword, START);

  // key: a new, empty form after each success.
  return (
    <form key={state.n} action={action} className="mt-4 flex max-w-sm flex-col gap-4">
      {/* Lets password managers know which login this is for. */}
      <input type="hidden" name="username" autoComplete="username" value={email} />

      <label className="flex flex-col gap-1.5 text-sm font-medium">
        Current password
        <input
          name="current"
          type="password"
          required
          autoComplete="current-password"
          className={INPUT}
        />
      </label>
      <label className="flex flex-col gap-1.5 text-sm font-medium">
        New password ({MIN_PASSWORD}+ characters)
        <input
          name="next"
          type="password"
          required
          autoComplete="new-password"
          className={INPUT}
        />
      </label>
      <label className="flex flex-col gap-1.5 text-sm font-medium">
        Repeat new password
        <input
          name="repeat"
          type="password"
          required
          autoComplete="new-password"
          className={INPUT}
        />
      </label>

      {state.error && <p role="alert" className={ERROR_TEXT}>{state.error}</p>}
      {state.message && (
        <p className={SUCCESS_TEXT}>{state.message}</p>
      )}

      <div>
        <button type="submit" disabled={pending} className={PRIMARY}>
          {pending ? "Changing…" : "Change password"}
        </button>
      </div>
    </form>
  );
}
