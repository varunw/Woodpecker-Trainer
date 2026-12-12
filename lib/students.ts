import "server-only";
import { supabaseAdmin } from "./supabase/admin";
import { isUuid } from "./positions";
import type { Role } from "./auth";

// Login management for the admin pages. Callers must check the admin role
// first (requireAdmin in pages, assertAdmin in actions).

export type Account = { id: string; email: string; role: Role; createdAt: string };

export async function getAccounts(): Promise<Account[]> {
  const { data, error } = await supabaseAdmin()
    .from("profiles")
    .select("id, email, role, created_at")
    .order("created_at", { ascending: false });
  if (error) throw error;
  return data.map((a) => ({
    id: a.id,
    email: a.email,
    role: a.role as Role,
    createdAt: a.created_at,
  }));
}

export async function getAccount(id: string): Promise<Account | null> {
  if (!isUuid(id)) return null;
  const { data, error } = await supabaseAdmin()
    .from("profiles")
    .select("id, email, role, created_at")
    .eq("id", id)
    .maybeSingle();
  if (error) throw error;
  if (!data) return null;
  return { id: data.id, email: data.email, role: data.role as Role, createdAt: data.created_at };
}

// Returns an error message, or null on success. The new login gets a
// student profile from the on_auth_user_created trigger.
export async function createStudent(
  email: string,
  password: string,
): Promise<string | null> {
  const { error } = await supabaseAdmin().auth.admin.createUser({
    email,
    password,
    email_confirm: true, // no confirmation email; they can log in right away
  });
  if (!error) return null;
  if (error.code === "email_exists") return "A login with that email already exists.";
  if (error.code === "weak_password") return "That password is too weak.";
  return error.message;
}

export async function setPassword(id: string, password: string): Promise<string | null> {
  const { error } = await supabaseAdmin().auth.admin.updateUserById(id, { password });
  if (!error) return null;
  if (error.code === "weak_password") return "That password is too weak.";
  return error.message;
}

// Their profile and attempts go too (on delete cascade).
export async function deleteStudent(id: string): Promise<void> {
  const { error } = await supabaseAdmin().auth.admin.deleteUser(id);
  if (error) throw error;
}
