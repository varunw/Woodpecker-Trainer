import "server-only";
import { supabaseServer } from "./supabase/server";

// What a student may see. Never includes the solution.
export type StudentPosition = {
  id: string;
  fen: string;
  nextSortOrder: number | null;
};

const UUID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isUuid(value: string): boolean {
  return UUID.test(value);
}

export async function getPositionForStudent(
  bookId: string,
  sortOrder: number,
): Promise<StudentPosition | null> {
  if (!isUuid(bookId) || !Number.isInteger(sortOrder) || sortOrder < 1) {
    return null;
  }
  const db = supabaseServer();

  const { data: position, error } = await db
    .from("positions")
    .select("id, fen")
    .eq("book_id", bookId)
    .eq("sort_order", sortOrder)
    .maybeSingle();
  if (error) throw error;
  if (!position) return null;

  const { data: next, error: nextError } = await db
    .from("positions")
    .select("sort_order")
    .eq("book_id", bookId)
    .gt("sort_order", sortOrder)
    .order("sort_order")
    .limit(1)
    .maybeSingle();
  if (nextError) throw nextError;

  return {
    id: position.id,
    fen: position.fen,
    nextSortOrder: next?.sort_order ?? null,
  };
}

// For server-side move checking only.
export async function getSolution(
  positionId: string,
): Promise<{ fen: string; solution: string[] } | null> {
  if (!isUuid(positionId)) return null;

  const { data, error } = await supabaseServer()
    .from("positions")
    .select("fen, solution")
    .eq("id", positionId)
    .maybeSingle();
  if (error) throw error;
  return data;
}

// Temporary entry point until the profile page lists books.
export async function getFirstPosition(): Promise<{
  bookId: string;
  sortOrder: number;
} | null> {
  const db = supabaseServer();

  const { data: book, error } = await db
    .from("books")
    .select("id")
    .order("created_at")
    .limit(1)
    .maybeSingle();
  if (error) throw error;
  if (!book) return null;

  const { data: first, error: firstError } = await db
    .from("positions")
    .select("sort_order")
    .eq("book_id", book.id)
    .order("sort_order")
    .limit(1)
    .maybeSingle();
  if (firstError) throw firstError;
  return first && { bookId: book.id, sortOrder: first.sort_order };
}
