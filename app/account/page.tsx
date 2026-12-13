import { Suspense } from "react";
import { requireUser } from "@/lib/auth";
import ChangePasswordForm from "./ChangePasswordForm";

export default function AccountPage() {
  return (
    <main className="mx-auto w-full max-w-2xl flex-1 p-6">
      <Suspense fallback={<p className="text-zinc-500">Loading…</p>}>
        <Account />
      </Suspense>
    </main>
  );
}

async function Account() {
  const user = await requireUser("/account");

  return (
    <>
      <h1 className="text-2xl font-semibold">Your account</h1>
      <p className="mt-1 text-sm text-zinc-500">Signed in as {user.email}</p>

      <h2 className="mt-8 text-lg font-semibold">Change password</h2>
      <ChangePasswordForm email={user.email} />
    </>
  );
}
