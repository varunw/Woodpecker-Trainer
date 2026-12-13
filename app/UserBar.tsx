import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";
import { signOut } from "./login/actions";
import Logo from "./Logo";

const NAV_LINK =
  "rounded-md px-2 py-1 text-ink/80 transition-colors hover:bg-bg hover:text-ink";

// Top bar for logged-in users. Renders nothing when logged out.
export default async function UserBar() {
  const user = await getCurrentUser();
  if (!user) return null;

  return (
    <header className="sticky top-0 z-10 border-b border-line bg-card/90 backdrop-blur">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-2.5 sm:px-6">
        <Link href="/profile" aria-label="Your books">
          <Logo />
        </Link>

        <nav className="flex items-center gap-1 text-sm">
          <Link href="/profile" className={NAV_LINK}>
            Books
          </Link>
          {user.role === "admin" && (
            <>
              <Link href="/admin" className={NAV_LINK}>
                Admin
              </Link>
              <Link href="/admin/students" className={NAV_LINK}>
                Students
              </Link>
            </>
          )}
          <Link
            href="/account"
            title="Your account"
            className={`${NAV_LINK} hidden max-w-48 truncate text-muted md:block`}
          >
            {user.email}
          </Link>
          <Link href="/account" title="Your account" className={`${NAV_LINK} md:hidden`}>
            Account
          </Link>
          <form action={signOut}>
            <button
              type="submit"
              className="ml-1 rounded-md px-2 py-1 text-muted transition-colors hover:bg-danger-soft hover:text-danger"
            >
              Sign out
            </button>
          </form>
        </nav>
      </div>
    </header>
  );
}
