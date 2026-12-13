import "server-only";
import { supabaseAdmin } from "./supabase/admin";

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
  const db = supabaseAdmin();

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
): Promise<{ fen: string; solution: string[]; bookId: string } | null> {
  if (!isUuid(positionId)) return null;

  const { data, error } = await supabaseAdmin()
    .from("positions")
    .select("fen, solution, book_id")
    .eq("id", positionId)
    .maybeSingle();
  if (error) throw error;
  return data && { fen: data.fen, solution: data.solution, bookId: data.book_id };
}

export type BookSummary = {
  id: string;
  title: string;
  description: string;
  positionCount: number;
};

// All books, oldest first, with how many positions each has.
export async function getBooks(): Promise<BookSummary[]> {
  const { data, error } = await supabaseAdmin()
    .from("books")
    .select("id, title, description, positions(count)")
    .order("created_at");
  if (error) throw error;

  return data.map((book) => ({
    id: book.id,
    title: book.title,
    description: book.description,
    positionCount: book.positions[0]?.count ?? 0,
  }));
}

// The first position number in a book, or null if it has none.
export async function getFirstSortOrder(
  bookId: string,
): Promise<number | null> {
  if (!isUuid(bookId)) return null;

  const { data, error } = await supabaseAdmin()
    .from("positions")
    .select("sort_order")
    .eq("book_id", bookId)
    .order("sort_order")
    .limit(1)
    .maybeSingle();
  if (error) throw error;
  return data?.sort_order ?? null;
}
