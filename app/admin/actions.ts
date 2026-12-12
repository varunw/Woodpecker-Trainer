"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { assertAdmin } from "@/lib/auth";
import * as admin from "@/lib/admin";
import { checkSolution } from "@/lib/solution";

// Every action checks the admin role first: server actions are public
// endpoints, so hiding the admin pages isn't enough.

function text(formData: FormData, name: string): string {
  return String(formData.get(name) ?? "").trim();
}

export async function createBook(formData: FormData) {
  await assertAdmin();
  const title = text(formData, "title");
  if (!title) throw new Error("A book needs a title.");
  const id = await admin.createBook(title, text(formData, "description"));
  redirect(`/admin/books/${id}`);
}

export async function updateBook(bookId: string, formData: FormData) {
  await assertAdmin();
  const title = text(formData, "title");
  if (!title) throw new Error("A book needs a title.");
  await admin.updateBook(bookId, title, text(formData, "description"));
  refresh();
}

export async function deleteBook(bookId: string) {
  await assertAdmin();
  await admin.deleteBook(bookId);
  redirect("/admin");
}

export type SavePositionResult = { error: string } | undefined;

// positionId is null for a new position.
export async function savePosition(
  bookId: string,
  positionId: string | null,
  fen: string,
  moves: string[],
): Promise<SavePositionResult> {
  await assertAdmin();
  if (typeof fen !== "string" || !Array.isArray(moves)) {
    return { error: "Invalid data." };
  }

  const problem = checkSolution(fen.trim(), moves);
  if (problem) return { error: problem };

  if (!(await admin.getBook(bookId))) return { error: "Book not found." };

  if (positionId === null) {
    await admin.addPosition(bookId, fen.trim(), moves);
  } else {
    const existing = await admin.getPosition(positionId);
    if (!existing || existing.bookId !== bookId) {
      return { error: "Position not found." };
    }
    await admin.updatePosition(positionId, fen.trim(), moves);
  }
  redirect(`/admin/books/${bookId}`);
}

export async function deletePosition(positionId: string) {
  await assertAdmin();
  await admin.deletePosition(positionId);
  refresh();
}

export async function movePosition(positionId: string, direction: "up" | "down") {
  await assertAdmin();
  if (direction !== "up" && direction !== "down") return;
  await admin.movePosition(positionId, direction);
  refresh();
}
