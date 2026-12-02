"use server";

import { revalidatePath } from "next/cache";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db, type Tx } from "@/db";
import { sessions, users } from "@/db/schema";
import { requireAdmin } from "@/lib/auth";
import { hashPassword } from "@/lib/password";

type Field = "name" | "username" | "password" | "role";
export type UserActionResult = { ok: true } | { ok: false; error: string; field?: Field };

const name = z.string().trim().min(2, "Nama minimal 2 huruf.").max(80, "Nama paling panjang 80 huruf.");
const role = z.enum(["admin", "kasir"], { error: "Pilih peran." });
const password = z.string().min(8, "Kata sandi minimal 8 karakter.").max(128, "Kata sandi paling panjang 128 karakter.");
const id = z.number().int().positive();

const createSchema = z.object({
  name,
  username: z
    .string()
    .trim()
    .toLowerCase()
    .min(3, "Nama pengguna minimal 3 karakter.")
    .max(40, "Nama pengguna paling panjang 40 karakter.")
    .regex(/^[a-z0-9._-]+$/, "Hanya huruf kecil, angka, titik, garis bawah dan tanda hubung."),
  role,
  password,
});
const updateSchema = z.object({ id, name, role });
const passwordSchema = z.object({ id, password });
const activeSchema = z.object({ id, active: z.boolean() });

function invalid(error: z.ZodError): UserActionResult {
  const issue = error.issues[0];
  const field = issue?.path[0];
  return {
    ok: false,
    error: issue?.message ?? "Data tidak valid.",
    field: field === "name" || field === "username" || field === "password" || field === "role" ? field : undefined,
  };
}

/** mysql2 menandai pelanggaran kunci unik dengan ER_DUP_ENTRY; drizzle membungkusnya di `cause`. */
function isDuplicate(err: unknown): boolean {
  for (let e: unknown = err; e && typeof e === "object"; e = (e as { cause?: unknown }).cause) {
    if ((e as { code?: string }).code === "ER_DUP_ENTRY") return true;
  }
  return false;
}

class GuardError extends Error {}

/** Mengunci semua admin aktif, supaya dua admin tidak saling menonaktifkan bersamaan sampai admin habis. */
async function lockActiveAdmins(tx: Tx): Promise<number> {
  const rows = await tx
    .select({ id: users.id })
    .from(users)
    .where(and(eq(users.role, "admin"), eq(users.active, true)))
    .for("update");
  return rows.length;
}

async function lockUser(tx: Tx, userId: number) {
  const [target] = await tx
    .select({ id: users.id, role: users.role, active: users.active })
    .from(users)
    .where(eq(users.id, userId))
    .for("update");
  if (!target) throw new GuardError("Pengguna tidak ditemukan.");
  return target;
}

function fail(err: unknown, label: string): UserActionResult {
  if (err instanceof GuardError) return { ok: false, error: err.message };
  console.error(label, err);
  return { ok: false, error: "Perubahan gagal disimpan. Coba lagi." };
}

export async function createUser(input: z.input<typeof createSchema>): Promise<UserActionResult> {
  await requireAdmin();
  const parsed = createSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  const data = parsed.data;

  try {
    await db.insert(users).values({
      name: data.name,
      username: data.username,
      passwordHash: await hashPassword(data.password),
      role: data.role,
    });
  } catch (err) {
    if (isDuplicate(err)) return { ok: false, error: `Nama pengguna "${data.username}" sudah dipakai.`, field: "username" };
    return fail(err, "tambah pengguna gagal");
  }
  revalidatePath("/pengguna");
  return { ok: true };
}

export async function updateUser(input: z.input<typeof updateSchema>): Promise<UserActionResult> {
  const me = await requireAdmin();
  const parsed = updateSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  const data = parsed.data;

  try {
    await db.transaction(async (tx) => {
      // Kunci admin aktif lebih dulu, baru target: urutan yang sama di semua transaksi mencegah deadlock.
      const activeAdmins = await lockActiveAdmins(tx);
      const target = await lockUser(tx, data.id);
      if (target.role === "admin" && data.role !== "admin") {
        if (target.id === me.id) throw new GuardError("Anda tidak bisa menurunkan peran akun sendiri.");
        if (target.active && activeAdmins <= 1) {
          throw new GuardError("Ini admin aktif terakhir. Jadikan pengguna lain admin lebih dulu.");
        }
      }
      await tx.update(users).set({ name: data.name, role: data.role }).where(eq(users.id, data.id));
    });
  } catch (err) {
    return fail(err, "ubah pengguna gagal");
  }
  revalidatePath("/pengguna");
  return { ok: true };
}

export async function resetPassword(input: z.input<typeof passwordSchema>): Promise<UserActionResult> {
  await requireAdmin();
  const parsed = passwordSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  const data = parsed.data;

  try {
    const passwordHash = await hashPassword(data.password);
    await db.transaction(async (tx) => {
      await lockUser(tx, data.id);
      await tx.update(users).set({ passwordHash }).where(eq(users.id, data.id));
      // Semua sesi pengguna itu dihapus: sandi lama tidak boleh tetap membuka perangkat yang sudah masuk.
      await tx.delete(sessions).where(eq(sessions.userId, data.id));
    });
  } catch (err) {
    return fail(err, "reset sandi gagal");
  }
  revalidatePath("/pengguna");
  return { ok: true };
}

export async function setUserActive(input: z.input<typeof activeSchema>): Promise<UserActionResult> {
  const me = await requireAdmin();
  const parsed = activeSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  const data = parsed.data;

  try {
    await db.transaction(async (tx) => {
      const activeAdmins = await lockActiveAdmins(tx);
      const target = await lockUser(tx, data.id);
      if (!data.active) {
        if (target.id === me.id) throw new GuardError("Anda tidak bisa menonaktifkan akun sendiri.");
        if (target.role === "admin" && target.active && activeAdmins <= 1) {
          throw new GuardError("Ini admin aktif terakhir dan tidak bisa dinonaktifkan.");
        }
      }
      await tx.update(users).set({ active: data.active }).where(eq(users.id, data.id));
      if (!data.active) await tx.delete(sessions).where(eq(sessions.userId, data.id));
    });
  } catch (err) {
    return fail(err, "ubah status pengguna gagal");
  }
  revalidatePath("/pengguna");
  return { ok: true };
}
