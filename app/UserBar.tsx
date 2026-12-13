import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";
import { signOut } from "./login/actions";

// Top bar for logged-in users. Renders nothing when logged out.
export default async function UserBar() {
  const user = await getCurrentUser();
  if (!user) return null;

  return (
    <header className="flex items-center justify-end gap-4 border-b border-zinc-200 px-6 py-3 text-sm dark:border-zinc-800">
      <Link href="/profile" className="hover:underline">
        Books
      </Link>
      {user.role === "admin" && (
        <>
          <Link href="/admin" className="hover:underline">
            Admin
          </Link>
          <Link href="/admin/students" className="hover:underline">
            Students
          </Link>
        </>
      )}
      <Link href="/account" className="text-zinc-500 hover:underline" title="Your account">
        {user.email}
      </Link>
      <form action={signOut}>
        <button
          type="submit"
          className="rounded-md border border-zinc-300 px-3 py-1 hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-800"
        >
          Sign out
        </button>
      </form>
    </header>
  );
}
