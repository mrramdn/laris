"use server";

import { revalidatePath } from "next/cache";
import { count, eq, max } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { categories, products, ROAST_LEVELS } from "@/db/schema";
import { requireAdmin } from "@/lib/auth";
import { moveStock, StockError } from "@/lib/inventory";
import type { ActionResult } from "./kinds";

const text = (maxLen: number, label: string) => z.string().trim().max(maxLen, `${label} paling panjang ${maxLen} karakter.`);

const productSchema = z.object({
  id: z.number().int().positive().optional(),
  sku: text(24, "SKU")
    .toUpperCase()
    .min(1, "Isi SKU.")
    .regex(/^[A-Z0-9][A-Z0-9._-]*$/, "SKU hanya boleh huruf, angka, titik dan tanda hubung, tanpa spasi."),
  name: text(100, "Nama").min(2, "Isi nama produk."),
  categoryId: z.number({ error: "Pilih kategori." }).int().positive("Pilih kategori."),
  price: z.number({ error: "Isi harga." }).int().min(1, "Harga harus lebih dari 0.").max(99_999_999, "Harga terlalu besar."),
  description: text(255, "Deskripsi"),
  trackStock: z.boolean(),
  lowStockAt: z.number().int().min(0, "Batas tidak boleh minus.").max(99_999, "Batas terlalu besar."),
  active: z.boolean(),
  initialStock: z.number().int().min(0, "Stok awal tidak boleh minus.").max(99_999, "Stok awal terlalu besar."),
  origin: text(80, "Asal"),
  process: text(40, "Proses"),
  roastLevel: z.enum(ROAST_LEVELS).nullable(),
  tastingNotes: text(120, "Catatan rasa"),
  weightGram: z.number().int().min(1, "Berat minimal 1 g.").max(100_000, "Berat terlalu besar.").nullable(),
});
export type ProductInput = z.input<typeof productSchema>;

const categorySchema = z.object({
  id: z.number().int().positive().optional(),
  name: text(60, "Nama").min(2, "Isi nama kategori."),
  kind: z.enum(["minuman", "biji", "lainnya"]),
});
export type CategoryInput = z.input<typeof categorySchema>;

function invalid(err: z.ZodError): ActionResult {
  const fields: Record<string, string> = {};
  for (const issue of err.issues) {
    const key = String(issue.path[0] ?? "");
    if (key && !fields[key]) fields[key] = issue.message;
  }
  return { ok: false, error: err.issues[0]?.message ?? "Data belum lengkap.", fields };
}

/** Pelanggaran kunci unik MySQL; drizzle membungkus galat asli di `cause`. */
function isDuplicate(err: unknown): boolean {
  for (let e = err; e && typeof e === "object"; e = (e as { cause?: unknown }).cause) {
    if ((e as { code?: string }).code === "ER_DUP_ENTRY") return true;
  }
  return false;
}

const nullIfEmpty = (s: string) => (s === "" ? null : s);

export async function saveProduct(input: ProductInput): Promise<ActionResult> {
  const user = await requireAdmin();
  const parsed = productSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  const data = parsed.data;

  const [category] = await db.select({ kind: categories.kind }).from(categories).where(eq(categories.id, data.categoryId));
  if (!category) return { ok: false, error: "Kategori tidak ditemukan. Muat ulang halaman.", fields: { categoryId: "Pilih kategori." } };

  const isBean = category.kind === "biji";
  if (isBean) {
    const fields: Record<string, string> = {};
    if (!data.roastLevel) fields.roastLevel = "Pilih tingkat sangrai.";
    if (!data.weightGram) fields.weightGram = "Isi berat per kantong.";
    if (Object.keys(fields).length) return { ok: false, error: "Lengkapi atribut biji kopi.", fields };
  }

  const base = {
    sku: data.sku,
    name: data.name,
    categoryId: data.categoryId,
    price: data.price,
    description: nullIfEmpty(data.description),
    trackStock: data.trackStock,
    lowStockAt: data.lowStockAt,
    active: data.active,
  };
  const bean = {
    origin: nullIfEmpty(data.origin),
    process: nullIfEmpty(data.process),
    roastLevel: data.roastLevel,
    tastingNotes: nullIfEmpty(data.tastingNotes),
    weightGram: data.weightGram,
  };

  try {
    if (data.id) {
      const id = data.id;
      const [found] = await db.select({ id: products.id }).from(products).where(eq(products.id, id));
      if (!found) return { ok: false, error: "Produk tidak ditemukan. Muat ulang halaman." };
      // Atribut biji di luar kategori biji dibiarkan apa adanya: menu manual brew memakai asal dan catatan rasa
      // walau formulirnya tidak menampilkan kolom itu.
      await db
        .update(products)
        .set(isBean ? { ...base, ...bean } : base)
        .where(eq(products.id, id));
    } else {
      await db.transaction(async (tx) => {
        const [{ id }] = await tx
          .insert(products)
          .values({ ...base, ...(isBean ? bean : {}) })
          .$returningId();
        if (data.trackStock && data.initialStock > 0) {
          await moveStock(tx, { productId: id, qty: data.initialStock, type: "masuk", userId: user.id, note: "Stok awal" });
        }
      });
    }
  } catch (err) {
    if (isDuplicate(err)) {
      return { ok: false, error: `SKU ${data.sku} sudah dipakai produk lain.`, fields: { sku: "SKU ini sudah dipakai." } };
    }
    if (err instanceof StockError) return { ok: false, error: err.message };
    console.error("simpan produk gagal", err);
    return { ok: false, error: "Produk gagal disimpan. Coba lagi." };
  }

  revalidatePath("/produk");
  return { ok: true };
}

export async function setProductActive(id: number, active: boolean): Promise<ActionResult> {
  await requireAdmin();
  const parsed = z.object({ id: z.number().int().positive(), active: z.boolean() }).safeParse({ id, active });
  if (!parsed.success) return { ok: false, error: "Produk tidak valid." };

  const [found] = await db.select({ id: products.id }).from(products).where(eq(products.id, parsed.data.id));
  if (!found) return { ok: false, error: "Produk tidak ditemukan. Muat ulang halaman." };
  await db.update(products).set({ active: parsed.data.active }).where(eq(products.id, parsed.data.id));

  revalidatePath("/produk");
  return { ok: true };
}

export async function saveCategory(input: CategoryInput): Promise<ActionResult> {
  await requireAdmin();
  const parsed = categorySchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  const data = parsed.data;

  try {
    if (data.id) {
      const [found] = await db.select({ id: categories.id }).from(categories).where(eq(categories.id, data.id));
      if (!found) return { ok: false, error: "Kategori tidak ditemukan. Muat ulang halaman." };
      await db.update(categories).set({ name: data.name, kind: data.kind }).where(eq(categories.id, data.id));
    } else {
      // Kategori baru diletakkan paling akhir di layar kasir.
      const [last] = await db.select({ sort: max(categories.sort) }).from(categories);
      await db.insert(categories).values({ name: data.name, kind: data.kind, sort: (last?.sort ?? 0) + 1 });
    }
  } catch (err) {
    if (isDuplicate(err)) return { ok: false, error: `Kategori ${data.name} sudah ada.`, fields: { name: "Nama ini sudah dipakai." } };
    console.error("simpan kategori gagal", err);
    return { ok: false, error: "Kategori gagal disimpan. Coba lagi." };
  }

  revalidatePath("/produk");
  return { ok: true };
}

export async function deleteCategory(id: number): Promise<ActionResult> {
  await requireAdmin();
  const parsed = z.number().int().positive().safeParse(id);
  if (!parsed.success) return { ok: false, error: "Kategori tidak valid." };

  try {
    const error = await db.transaction(async (tx) => {
      const [found] = await tx.select({ id: categories.id }).from(categories).where(eq(categories.id, parsed.data)).for("update");
      if (!found) return "Kategori sudah tidak ada.";
      const [used] = await tx.select({ n: count() }).from(products).where(eq(products.categoryId, parsed.data));
      if (used.n > 0) return `Kategori ini masih dipakai ${used.n} produk. Pindahkan produknya dulu.`;
      await tx.delete(categories).where(eq(categories.id, parsed.data));
      return null;
    });
    if (error) return { ok: false, error };
  } catch (err) {
    console.error("hapus kategori gagal", err);
    return { ok: false, error: "Kategori gagal dihapus. Coba lagi." };
  }

  revalidatePath("/produk");
  return { ok: true };
}
