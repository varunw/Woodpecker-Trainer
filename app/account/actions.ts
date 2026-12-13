"use server";

import { createClient } from "@supabase/supabase-js";
import { getCurrentUser } from "@/lib/auth";
import { passwordProblem } from "@/lib/password";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { publicSupabaseEnv } from "@/lib/supabase/env";

// `n` changes on success so the form remounts empty.
export type PasswordState = { error: string | null; message: string | null; n: number };

// True if this email + password can log in. Uses a throwaway client with no
// cookies, so the user's real session isn't touched.
async function passwordWorks(email: string, password: string): Promise<boolean> {
  const { url, key } = publicSupabaseEnv();
  const db = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { error } = await db.auth.signInWithPassword({ email, password });
  if (error) return false;
  await db.auth.signOut({ scope: "local" }); // drop the throwaway session
  return true;
}

export async function changePassword(
  prev: PasswordState,
  formData: FormData,
): Promise<PasswordState> {
  const user = await getCurrentUser();
  if (!user) return { ...prev, error: "Please sign in again.", message: null };

  const current = String(formData.get("current") ?? "");
  const next = String(formData.get("next") ?? "");
  const repeat = String(formData.get("repeat") ?? "");

  const problem =
    (!current ? "Enter your current password." : null) ??
    (next !== repeat ? "The new passwords don't match." : null) ??
    passwordProblem(next) ??
    (next === current ? "The new password must be different." : null) ??
    ((await passwordWorks(user.email, current)) ? null : "Your current password is wrong.");
  if (problem) return { ...prev, error: problem, message: null };

  // Only the logged-in user's own login, after their current password checked out.
  const { error } = await supabaseAdmin().auth.admin.updateUserById(user.id, {
    password: next,
  });
  if (error) {
    const message =
      error.code === "weak_password" ? "That password is too weak." : "Couldn't change the password. Try again.";
    return { ...prev, error: message, message: null };
  }
  return { error: null, message: "Password changed.", n: prev.n + 1 };
}
