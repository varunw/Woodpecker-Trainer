import { Suspense } from "react";
import { requireUser } from "@/lib/auth";
import { CARD, PAGE, SUBTITLE, TITLE } from "../ui";
import ChangePasswordForm from "./ChangePasswordForm";

export default function AccountPage() {
  return (
    <main className={PAGE}>
      <Suspense fallback={<p className="text-muted">Loading…</p>}>
        <Account />
      </Suspense>
    </main>
  );
}

async function Account() {
  const user = await requireUser("/account");

  return (
    <>
      <h1 className={TITLE}>Your account</h1>
      <p className={SUBTITLE}>Signed in as {user.email}</p>

      <section className={`${CARD} mt-6`}>
        <h2 className="font-serif text-xl font-semibold">Change password</h2>
        <ChangePasswordForm email={user.email} />
      </section>
    </>
  );
}
