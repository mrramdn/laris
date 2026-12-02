"use server";

import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users } from "@/db/schema";
import { createSession, destroySession } from "@/lib/auth";
import { verifyPassword } from "@/lib/password";

export type LoginState = { error?: string; username?: string };

export async function login(_prev: LoginState, form: FormData): Promise<LoginState> {
  const username = String(form.get("username") ?? "").trim().toLowerCase();
  const password = String(form.get("password") ?? "");
  if (!username || !password) return { error: "Isi username dan password.", username };

  const [user] = await db.select().from(users).where(eq(users.username, username)).limit(1);
  // Pesan yang sama untuk akun yang tidak ada dan sandi yang salah.
  const ok = user?.active ? await verifyPassword(password, user.passwordHash) : false;
  if (!user || !ok) return { error: "Username atau password salah.", username };

  await createSession(user.id);
  redirect(user.role === "admin" ? "/dashboard" : "/kasir");
}

export async function logout() {
  await destroySession();
  redirect("/login");
}
