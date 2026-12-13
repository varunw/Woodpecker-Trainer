import "server-only";
import { supabaseAdmin } from "./supabase/admin";
import { allRows } from "./supabase/all-rows";
import { isUuid } from "./positions";

// Data functions for the admin pages. Callers must check the admin role
// first (requireAdmin in pages, assertAdmin in actions).

export type Book = { id: string; title: string; description: string };

export type AdminPosition = {
  id: string;
  sortOrder: number;
  fen: string;
  solution: string[];
};

export async function getBook(bookId: string): Promise<Book | null> {
  if (!isUuid(bookId)) return null;
  const { data, error } = await supabaseAdmin()
    .from("books")
    .select("id, title, description")
    .eq("id", bookId)
    .maybeSingle();
  if (error) throw error;
  return data;
}

export async function createBook(
  title: string,
  description: string,
): Promise<string> {
  const { data, error } = await supabaseAdmin()
    .from("books")
    .insert({ title, description })
    .select("id")
    .single();
  if (error) throw error;
  return data.id;
}

export async function updateBook(
  bookId: string,
  title: string,
  description: string,
): Promise<void> {
  const { error } = await supabaseAdmin()
    .from("books")
    .update({ title, description })
    .eq("id", bookId);
  if (error) throw error;
}

// Also deletes the book's positions and all attempts at them (cascade).
export async function deleteBook(bookId: string): Promise<void> {
  const { error } = await supabaseAdmin().from("books").delete().eq("id", bookId);
  if (error) throw error;
}

export async function getPositions(bookId: string): Promise<AdminPosition[]> {
  if (!isUuid(bookId)) return [];
  // Books can have over 1000 positions, so fetch every page.
  const data = await allRows<{ id: string; sort_order: number; fen: string; solution: string[] }>(
    (from, to) =>
      supabaseAdmin()
        .from("positions")
        .select("id, sort_order, fen, solution")
        .eq("book_id", bookId)
        .order("sort_order")
        .range(from, to),
  );
  return data.map((p) => ({
    id: p.id,
    sortOrder: p.sort_order,
    fen: p.fen,
    solution: p.solution,
  }));
}

export async function getPosition(
  positionId: string,
): Promise<(AdminPosition & { bookId: string }) | null> {
  if (!isUuid(positionId)) return null;
  const { data, error } = await supabaseAdmin()
    .from("positions")
    .select("id, book_id, sort_order, fen, solution")
    .eq("id", positionId)
    .maybeSingle();
  if (error) throw error;
  return (
    data && {
      id: data.id,
      bookId: data.book_id,
      sortOrder: data.sort_order,
      fen: data.fen,
      solution: data.solution,
    }
  );
}

// Adds the position at the end of the book.
export async function addPosition(
  bookId: string,
  fen: string,
  solution: string[],
): Promise<void> {
  const db = supabaseAdmin();
  const { data: last, error: lastError } = await db
    .from("positions")
    .select("sort_order")
    .eq("book_id", bookId)
    .order("sort_order", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (lastError) throw lastError;

  const { error } = await db.from("positions").insert({
    book_id: bookId,
    sort_order: (last?.sort_order ?? 0) + 1,
    fen,
    solution,
  });
  if (error) throw error;
}

export async function updatePosition(
  positionId: string,
  fen: string,
  solution: string[],
): Promise<void> {
  const { error } = await supabaseAdmin()
    .from("positions")
    .update({ fen, solution })
    .eq("id", positionId);
  if (error) throw error;
}

// Also deletes all attempts at it (cascade). Leaves a gap in the numbers,
// which is fine: "Next" goes to the next higher number.
export async function deletePosition(positionId: string): Promise<void> {
  const { error } = await supabaseAdmin()
    .from("positions")
    .delete()
    .eq("id", positionId);
  if (error) throw error;
}

// Swap with the neighbour above or below in the same book, if there is one.
export async function movePosition(
  positionId: string,
  direction: "up" | "down",
): Promise<void> {
  const position = await getPosition(positionId);
  if (!position) return;

  let query = supabaseAdmin()
    .from("positions")
    .select("id")
    .eq("book_id", position.bookId);
  query =
    direction === "up"
      ? query.lt("sort_order", position.sortOrder).order("sort_order", { ascending: false })
      : query.gt("sort_order", position.sortOrder).order("sort_order");
  const { data: neighbour, error } = await query.limit(1).maybeSingle();
  if (error) throw error;
  if (!neighbour) return;

  const { error: swapError } = await supabaseAdmin().rpc("swap_position_order", {
    a: position.id,
    b: neighbour.id,
  });
  if (swapError) throw swapError;
}
