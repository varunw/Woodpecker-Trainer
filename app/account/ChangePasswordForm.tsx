"use client";

import { useActionState } from "react";
import { MIN_PASSWORD } from "@/lib/password";
import { INPUT, PRIMARY } from "../admin/styles";
import { changePassword, type PasswordState } from "./actions";

const START: PasswordState = { error: null, message: null, n: 0 };

export default function ChangePasswordForm({ email }: { email: string }) {
  const [state, action, pending] = useActionState(changePassword, START);

  // key: a new, empty form after each success.
  return (
    <form key={state.n} action={action} className="mt-3 flex max-w-sm flex-col gap-3">
      {/* Lets password managers know which login this is for. */}
      <input type="hidden" name="username" autoComplete="username" value={email} />

      <label className="flex flex-col gap-1 text-sm">
        Current password
        <input
          name="current"
          type="password"
          required
          autoComplete="current-password"
          className={INPUT}
        />
      </label>
      <label className="flex flex-col gap-1 text-sm">
        New password ({MIN_PASSWORD}+ characters)
        <input
          name="next"
          type="password"
          required
          autoComplete="new-password"
          className={INPUT}
        />
      </label>
      <label className="flex flex-col gap-1 text-sm">
        Repeat new password
        <input
          name="repeat"
          type="password"
          required
          autoComplete="new-password"
          className={INPUT}
        />
      </label>

      {state.error && <p role="alert" className="text-sm text-red-600">{state.error}</p>}
      {state.message && (
        <p className="text-sm text-green-700 dark:text-green-400">{state.message}</p>
      )}

      <div>
        <button type="submit" disabled={pending} className={PRIMARY}>
          {pending ? "Changing…" : "Change password"}
        </button>
      </div>
    </form>
  );
}
