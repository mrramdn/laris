"use server";

import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { products } from "@/db/schema";
import { requireAdmin } from "@/lib/auth";
import { moveStock, StockError } from "@/lib/inventory";

const adjustSchema = z
  .object({
    productId: z.number().int().positive(),
    mode: z.enum(["masuk", "keluar", "opname"]),
    /** Masuk/keluar: jumlah yang berpindah. Opname: jumlah hasil hitung. */
    qty: z.number({ error: "Isi jumlahnya." }).int("Jumlah harus bilangan bulat.").min(0, "Jumlah tidak boleh minus.").max(99_999, "Jumlah terlalu besar."),
    note: z.string().trim().max(160, "Catatan paling panjang 160 karakter."),
  })
  .refine((d) => d.mode === "opname" || d.qty > 0, { message: "Jumlah minimal 1.", path: ["qty"] })
  .refine((d) => d.mode !== "keluar" || d.note.length > 0, { message: "Tulis alasannya, mis. rusak atau sampel.", path: ["note"] });
export type AdjustInput = z.input<typeof adjustSchema>;

export type AdjustResult = { ok: true; stock: number } | { ok: false; error: string; field?: "qty" | "note" };

export async function adjustStock(input: AdjustInput): Promise<AdjustResult> {
  const user = await requireAdmin();
  const parsed = adjustSchema.safeParse(input);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    const field = issue?.path[0];
    return { ok: false, error: issue?.message ?? "Data tidak valid.", field: field === "qty" || field === "note" ? field : undefined };
  }
  const { productId, mode, qty, note } = parsed.data;

  try {
    const stock = await db.transaction(async (tx) => {
      // Dikunci dulu supaya selisih opname dihitung dari stok yang tidak sedang diubah transaksi lain.
      const [product] = await tx
        .select({ stock: products.stock, trackStock: products.trackStock })
        .from(products)
        .where(eq(products.id, productId))
        .for("update");
      if (!product) throw new StockError("Produk tidak ditemukan. Muat ulang halaman.");
      if (!product.trackStock) throw new StockError("Stok produk ini tidak dilacak. Aktifkan lacak stok di halaman Produk.");

      const delta = mode === "masuk" ? qty : mode === "keluar" ? -qty : qty - product.stock;
      return moveStock(tx, { productId, qty: delta, type: mode, userId: user.id, note: note || null });
    });
    revalidatePath("/stok");
    return { ok: true, stock };
  } catch (err) {
    if (err instanceof StockError) return { ok: false, error: err.message };
    console.error("penyesuaian stok gagal", err);
    return { ok: false, error: "Stok gagal disimpan. Coba lagi." };
  }
}
