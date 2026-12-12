"use server";

import { refresh } from "next/cache";
import { assertAdmin } from "@/lib/auth";
import * as students from "@/lib/students";

// Every action checks the admin role first: server actions are public
// endpoints. Only student logins can be changed here, never admins.

export type FormState = {
  error: string | null;
  message: string | null;
  n: number;
  email?: string; // what was typed, kept after an error
};

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PASSWORD = 8;

function passwordProblem(password: string): string | null {
  return password.length < MIN_PASSWORD
    ? `Password must be at least ${MIN_PASSWORD} characters.`
    : null;
}

// `n` changes on success so the form remounts empty; on error the email
// typed is sent back so the form can show it again.
export async function createStudent(
  prev: FormState,
  formData: FormData,
): Promise<FormState> {
  await assertAdmin();
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");

  const problem =
    (!EMAIL.test(email) ? "Enter a valid email address." : null) ??
    passwordProblem(password) ??
    (await students.createStudent(email, password));
  if (problem) return { ...prev, error: problem, message: null, email };

  refresh();
  return { error: null, message: `Created ${email}.`, n: prev.n + 1 };
}

export async function setPassword(
  studentId: string,
  prev: FormState,
  formData: FormData,
): Promise<FormState> {
  await assertAdmin();
  const password = String(formData.get("password") ?? "");

  const account = await students.getAccount(studentId);
  const problem =
    (account?.role !== "student" ? "Student not found." : null) ??
    passwordProblem(password) ??
    (await students.setPassword(studentId, password));
  if (problem) return { ...prev, error: problem, message: null };

  return { error: null, message: "Password changed.", n: prev.n + 1 };
}

export async function deleteStudent(studentId: string) {
  await assertAdmin();
  const account = await students.getAccount(studentId);
  if (account?.role !== "student") throw new Error("Student not found.");
  await students.deleteStudent(studentId);
  refresh();
}
