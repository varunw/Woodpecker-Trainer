import "server-only";
import { cache } from "react";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { supabaseSession } from "./supabase/session";

export type Role = "admin" | "student";

export type CurrentUser = { id: string; email: string; role: Role };

// The verified logged-in user with their role, or null.
// cache() makes this run at most once per request.
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  // Wait for a real request. With partial prefetching, Next can prerender
  // with cookies available, but Supabase's token check reads the current
  // time, which isn't allowed during a prerender.
  await connection();

  const db = await supabaseSession();

  // getClaims() verifies the login token; never trust getSession() alone.
  const { data, error } = await db.auth.getClaims();
  if (error || !data) return null;
  const id = data.claims.sub;

  // Read through Row Level Security: users can only see their own profile.
  const { data: profile } = await db
    .from("profiles")
    .select("email, role")
    .eq("id", id)
    .maybeSingle();
  if (!profile) return null;

  return { id, email: profile.email, role: profile.role as Role };
});

// Use in pages: sends visitors who aren't logged in to /login.
export async function requireUser(next: string): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(next)}`);
  return user;
}

// Use in admin server actions: they're public endpoints, so check again.
export async function assertAdmin(): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin") throw new Error("Not allowed");
  return user;
}

// Use in admin pages: students get a not-found page.
export async function requireAdmin(next: string): Promise<CurrentUser> {
  const user = await requireUser(next);
  if (user.role !== "admin") notFound();
  return user;
}
