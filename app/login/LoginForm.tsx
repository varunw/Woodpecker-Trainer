"use client";

import { useActionState } from "react";
import { KnightBadge } from "../Logo";
import { CARD, ERROR_TEXT, INPUT, PRIMARY } from "../ui";
import { signIn, type SignInState } from "./actions";

export default function LoginForm({ next }: { next: string }) {
  const [state, formAction, pending] = useActionState<SignInState, FormData>(
    signIn,
    { error: null },
  );

  return (
    <div className="w-full max-w-sm">
      <div className="mb-6 flex flex-col items-center text-center">
        <KnightBadge className="size-14" />
        <h1 className="mt-4 font-serif text-3xl font-semibold tracking-tight">Welcome back</h1>
        <p className="mt-1 text-sm text-muted">Solve. Repeat. Get faster.</p>
      </div>

      <form action={formAction} className={`${CARD} flex flex-col gap-4`}>
        <input type="hidden" name="next" value={next} />

        <label className="flex flex-col gap-1.5 text-sm font-medium">
          Email
          <input
            name="email"
            type="email"
            autoComplete="email"
            required
            className={INPUT}
          />
        </label>

        <label className="flex flex-col gap-1.5 text-sm font-medium">
          Password
          <input
            name="password"
            type="password"
            autoComplete="current-password"
            required
            className={INPUT}
          />
        </label>

        {state.error && (
          <p role="alert" className={ERROR_TEXT}>
            {state.error}
          </p>
        )}

        <button type="submit" disabled={pending} className={`${PRIMARY} mt-1 w-full py-2.5`}>
          {pending ? "Signing in…" : "Sign in"}
        </button>
      </form>

      <p className="mt-6 text-center text-xs text-muted">
        Woodpecker Trainer · for invited students
      </p>
    </div>
  );
}
