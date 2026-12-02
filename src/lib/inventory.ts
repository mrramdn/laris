import "server-only";
import { eq } from "drizzle-orm";
import type { Tx } from "@/db";
import { products, stockMovements } from "@/db/schema";

export class StockError extends Error {}

type Movement = {
  productId: number;
  /** Bertanda: positif menambah, negatif mengurangi. */
  qty: number;
  type: (typeof stockMovements.$inferInsert)["type"];
  userId: number;
  note?: string | null;
  saleId?: number | null;
  roastBatchId?: number | null;
};

/**
 * Satu-satunya jalan mengubah stok: mengunci baris produk, menolak hasil minus, lalu menulis stok baru
 * dan catatan mutasinya dalam transaksi yang sama. Mengembalikan stok setelah mutasi.
 */
export async function moveStock(tx: Tx, m: Movement): Promise<number> {
  const [product] = await tx
    .select({ name: products.name, stock: products.stock })
    .from(products)
    .where(eq(products.id, m.productId))
    .for("update");
  if (!product) throw new StockError("Produk tidak ditemukan.");

  const after = product.stock + m.qty;
  if (after < 0) throw new StockError(`Stok ${product.name} tidak cukup (sisa ${product.stock}).`);

  await tx.update(products).set({ stock: after }).where(eq(products.id, m.productId));
  await tx.insert(stockMovements).values({
    productId: m.productId,
    type: m.type,
    qty: m.qty,
    stockAfter: after,
    note: m.note ?? null,
    saleId: m.saleId ?? null,
    roastBatchId: m.roastBatchId ?? null,
    userId: m.userId,
  });
  return after;
}
