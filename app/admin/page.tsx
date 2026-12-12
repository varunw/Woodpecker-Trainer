import { Suspense } from "react";
import { requireAdmin } from "@/lib/auth";

// Placeholder: proves the admin role works. Book and position management
// comes in the admin slice.
export default function AdminPage() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center p-6">
      <Suspense fallback={null}>
        <Admin />
      </Suspense>
    </main>
  );
}

async function Admin() {
  const user = await requireAdmin("/admin");
  return (
    <div className="text-center">
      <h1 className="text-2xl font-semibold">Admin area</h1>
      <p className="mt-2 text-zinc-600 dark:text-zinc-400">
        Signed in as {user.email}. Managing books and positions comes next.
      </p>
    </div>
  );
}
