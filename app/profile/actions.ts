"use server";

import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { firstUnsolved, startCycle as start } from "@/lib/cycles";
import { getFirstSortOrder } from "@/lib/positions";

// Starts the next cycle of a book (or keeps the open one) and goes straight to
// its first unsolved position.
export async function startCycle(bookId: string) {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/profile");
  if (typeof bookId !== "string" || (await getFirstSortOrder(bookId)) === null) {
    redirect("/profile"); // unknown book, or one with no positions
  }
  const cycle = await start(user.id, bookId);
  const next = cycle && (await firstUnsolved(cycle));
  redirect(next ? `/train/${bookId}/${next}` : "/profile");
}
