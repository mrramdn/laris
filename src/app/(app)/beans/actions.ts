"use server";

import { randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { categories, products, roastBatches, ROAST_LEVELS } from "@/db/schema";
import { requireAdmin } from "@/lib/auth";
import { moveStock, StockError } from "@/lib/inventory";
import { addDays, jakartaDateKey } from "@/lib/format";

const batchSchema = z
  .object({
    productId: z.number({ error: "Pilih beans." }).int().positive("Pilih beans."),
    greenBean: z.string().trim().min(2, "Isi Nama green beans.").max(100, "Nama green beans paling panjang 100 karakter."),
    roastDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Tanggal tidak valid."),
    roastLevel: z.enum(ROAST_LEVELS, { error: "Pilih roast level." }),
    greenWeightGram: z.number({ error: "Isi berat green beans." }).int().min(1, "Isi berat green beans.").max(1_000_000, "Berat green beans terlalu besar."),
    roastedWeightGram: z.number({ error: "Isi berat roasted beans." }).int().min(1, "Isi berat roasted beans.").max(1_000_000, "Berat roasted beans terlalu besar."),
    bagsProduced: z.number().int().min(0, "Jumlah kantong tidak boleh minus.").max(10_000, "Jumlah kantong terlalu besar."),
    notes: z.string().trim().max(255, "Catatan paling panjang 255 karakter."),
  })
  .refine((d) => d.roastedWeightGram < d.greenWeightGram, {
    message: "Berat roasted beans harus lebih kecil dari berat green beans.",
    path: ["roastedWeightGram"],
  });
export type BatchInput = z.input<typeof batchSchema>;

export type BatchResult =
  | { ok: true; code: string; bags: number; stock: number | null }
  | { ok: false; error: string; fields?: Record<string, string> };

class BatchError extends Error {}

export async function createBatch(input: BatchInput): Promise<BatchResult> {
  const user = await requireAdmin();
  const parsed = batchSchema.safeParse(input);
  if (!parsed.success) {
    const fields: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const key = String(issue.path[0] ?? "");
      if (key && !fields[key]) fields[key] = issue.message;
    }
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Data batch belum lengkap.", fields };
  }
  const data = parsed.data;

  const today = jakartaDateKey();
  if (data.roastDate > today) return { ok: false, error: "Tanggal roasting tidak boleh di masa depan.", fields: { roastDate: "Tidak boleh setelah hari ini." } };
  if (data.roastDate < addDays(today, -366)) return { ok: false, error: "Tanggal roasting terlalu lama.", fields: { roastDate: "Paling lama setahun ke belakang." } };

  try {
    const result = await db.transaction(async (tx) => {
      const [product] = await tx
        .select({ name: products.name, weightGram: products.weightGram, trackStock: products.trackStock, kind: categories.kind })
        .from(products)
        .innerJoin(categories, eq(categories.id, products.categoryId))
        .where(eq(products.id, data.productId));
      if (!product) throw new BatchError("Produk tidak ditemukan. Muat ulang halaman.");
      if (product.kind !== "biji") throw new BatchError(`${product.name} bukan produk beans.`);
      if (data.bagsProduced > 0 && !product.trackStock) {
        throw new BatchError(`Stok ${product.name} tidak dilacak, jadi kantongnya tidak bisa ditambahkan. Nyalakan Lacak stok di halaman Produk.`);
      }
      if (product.weightGram && data.bagsProduced * product.weightGram > data.roastedWeightGram) {
        throw new BatchError(
          `${data.bagsProduced} kantong × ${product.weightGram} g melebihi berat roasted beans ${data.roastedWeightGram.toLocaleString("id-ID")} g.`,
        );
      }

      // Kode memakai id baris, jadi baris disimpan dulu dengan kode sementara yang unik, seperti nomor struk.
      const [{ id }] = await tx
        .insert(roastBatches)
        .values({
          code: `tmp-${randomBytes(9).toString("hex")}`,
          productId: data.productId,
          greenBean: data.greenBean,
          roastDate: data.roastDate,
          roastLevel: data.roastLevel,
          greenWeightGram: data.greenWeightGram,
          roastedWeightGram: data.roastedWeightGram,
          bagsProduced: data.bagsProduced,
          notes: data.notes || null,
          userId: user.id,
        })
        .$returningId();
      const code = `RB-${data.roastDate.slice(2).replaceAll("-", "")}-${String(id).padStart(2, "0")}`;
      await tx.update(roastBatches).set({ code }).where(eq(roastBatches.id, id));

      const stock =
        data.bagsProduced > 0
          ? await moveStock(tx, { productId: data.productId, qty: data.bagsProduced, type: "roasting", userId: user.id, roastBatchId: id, note: `Batch ${code}` })
          : null;
      return { code, stock };
    });

    revalidatePath("/beans");
    return { ok: true, code: result.code, bags: data.bagsProduced, stock: result.stock };
  } catch (err) {
    if (err instanceof BatchError || err instanceof StockError) return { ok: false, error: err.message };
    console.error("simpan batch roasting gagal", err);
    return { ok: false, error: "Batch gagal disimpan. Coba lagi." };
  }
}
