"use server";

import { redirect } from "next/navigation";
import { safeNext } from "@/lib/safe-next";
import { supabaseSession } from "@/lib/supabase/session";

export type SignInState = { error: string | null };

export async function signIn(
  _prev: SignInState,
  formData: FormData,
): Promise<SignInState> {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const next = safeNext(formData.get("next"));

  if (!email || !password) {
    return { error: "Enter your email and password." };
  }

  const db = await supabaseSession();
  const { error } = await db.auth.signInWithPassword({ email, password });
  if (error) return { error: "Invalid email or password." };

  redirect(next);
}

export async function signOut() {
  const db = await supabaseSession();
  await db.auth.signOut();
  redirect("/login");
}
