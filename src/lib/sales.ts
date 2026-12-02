import "server-only";
import { asc, eq, inArray } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { products, saleItems, sales, users } from "@/db/schema";
import { moveStock, StockError } from "@/lib/inventory";
import { jakartaDateKey } from "@/lib/format";

export const checkoutSchema = z.object({
  items: z
    .array(
      z.object({
        productId: z.number().int().positive(),
        qty: z.number().int().min(1).max(999),
        note: z.string().trim().max(120).optional(),
      }),
    )
    .min(1, "Keranjang masih kosong.")
    .max(100),
  discount: z.number().int().min(0).default(0),
  paymentMethod: z.enum(["tunai", "qris", "debit"]),
  /** Uang yang diterima; hanya dipakai untuk tunai. */
  paid: z.number().int().min(0).default(0),
  customerName: z.string().trim().max(60).optional(),
  orderType: z.enum(["dine_in", "takeaway"]).default("dine_in"),
});
export type CheckoutInput = z.input<typeof checkoutSchema>;

export class SaleError extends Error {}

/** Data satu transaksi, cukup untuk mencetak struk. */
export type Receipt = {
  id: number;
  invoiceNo: string;
  createdAt: Date;
  cashier: string;
  customerName: string | null;
  orderType: "dine_in" | "takeaway";
  items: Array<{ name: string; qty: number; price: number; subtotal: number; note: string | null }>;
  subtotal: number;
  discount: number;
  total: number;
  paymentMethod: "tunai" | "qris" | "debit";
  paid: number;
  changeDue: number;
  status: "lunas" | "batal";
  voidReason: string | null;
  voidedAt: Date | null;
};

/**
 * Menyimpan penjualan. Harga dan nama diambil dari database, bukan dari browser; stok produk yang dilacak
 * berkurang dalam transaksi yang sama, jadi dua kasir tidak bisa menjual barang terakhir bersamaan.
 */
export async function createSale(input: CheckoutInput, userId: number): Promise<number> {
  const data = checkoutSchema.parse(input);

  // Baris yang sama digabung, lalu diurutkan supaya kunci diambil dengan urutan yang sama di semua transaksi.
  const lines = new Map<number, { qty: number; note?: string }>();
  for (const item of data.items) {
    const prev = lines.get(item.productId);
    lines.set(item.productId, { qty: (prev?.qty ?? 0) + item.qty, note: item.note || prev?.note });
  }
  const ids = [...lines.keys()].sort((a, b) => a - b);

  return db.transaction(async (tx) => {
    const rows = await tx.select().from(products).where(inArray(products.id, ids)).orderBy(asc(products.id)).for("update");
    const byId = new Map(rows.map((p) => [p.id, p]));

    let subtotal = 0;
    for (const id of ids) {
      const product = byId.get(id);
      const line = lines.get(id)!;
      if (!product || !product.active) throw new SaleError("Ada produk yang sudah tidak dijual. Muat ulang halaman kasir.");
      if (product.trackStock && product.stock < line.qty) {
        throw new SaleError(`Stok ${product.name} tinggal ${product.stock}.`);
      }
      subtotal += product.price * line.qty;
    }

    if (data.discount > subtotal) throw new SaleError("Diskon melebihi subtotal.");
    const total = subtotal - data.discount;
    const paid = data.paymentMethod === "tunai" ? data.paid : total;
    if (paid < total) throw new SaleError("Uang yang diterima kurang dari total.");

    const [{ id: saleId }] = await tx
      .insert(sales)
      .values({
        userId,
        customerName: data.customerName || null,
        orderType: data.orderType,
        subtotal,
        discount: data.discount,
        total,
        paymentMethod: data.paymentMethod,
        paid,
        changeDue: paid - total,
      })
      .$returningId();

    const stamp = jakartaDateKey().slice(2).replaceAll("-", "");
    await tx
      .update(sales)
      .set({ invoiceNo: `LRS-${stamp}-${String(saleId).padStart(4, "0")}` })
      .where(eq(sales.id, saleId));

    await tx.insert(saleItems).values(
      ids.map((id) => {
        const product = byId.get(id)!;
        const line = lines.get(id)!;
        return {
          saleId,
          productId: id,
          name: product.name,
          price: product.price,
          qty: line.qty,
          note: line.note || null,
          subtotal: product.price * line.qty,
        };
      }),
    );

    for (const id of ids) {
      if (!byId.get(id)!.trackStock) continue;
      await moveStock(tx, { productId: id, qty: -lines.get(id)!.qty, type: "penjualan", userId, saleId });
    }
    return saleId;
  });
}

/** Membatalkan transaksi lunas: statusnya menjadi batal dan stok yang dilacak dikembalikan. */
export async function voidSale(saleId: number, reason: string, userId: number): Promise<void> {
  const why = reason.trim();
  if (why.length < 3) throw new SaleError("Tulis alasan pembatalan.");

  await db.transaction(async (tx) => {
    const [sale] = await tx.select().from(sales).where(eq(sales.id, saleId)).for("update");
    if (!sale) throw new SaleError("Transaksi tidak ditemukan.");
    if (sale.status === "batal") throw new SaleError("Transaksi ini sudah dibatalkan.");

    await tx
      .update(sales)
      .set({ status: "batal", voidReason: why.slice(0, 160), voidedBy: userId, voidedAt: new Date() })
      .where(eq(sales.id, saleId));

    const items = await tx
      .select({ productId: saleItems.productId, qty: saleItems.qty, trackStock: products.trackStock })
      .from(saleItems)
      .innerJoin(products, eq(products.id, saleItems.productId))
      .where(eq(saleItems.saleId, saleId))
      .orderBy(asc(saleItems.productId));
    for (const item of items) {
      if (!item.trackStock) continue;
      await moveStock(tx, {
        productId: item.productId,
        qty: item.qty,
        type: "batal",
        userId,
        saleId,
        note: `Batal ${sale.invoiceNo}`,
      });
    }
  });
}

export async function getReceipt(saleId: number): Promise<Receipt | null> {
  const [sale] = await db
    .select({ sale: sales, cashier: users.name })
    .from(sales)
    .innerJoin(users, eq(users.id, sales.userId))
    .where(eq(sales.id, saleId))
    .limit(1);
  if (!sale) return null;
  const items = await db
    .select({ name: saleItems.name, qty: saleItems.qty, price: saleItems.price, subtotal: saleItems.subtotal, note: saleItems.note })
    .from(saleItems)
    .where(eq(saleItems.saleId, saleId))
    .orderBy(asc(saleItems.id));
  const s = sale.sale;
  return {
    id: s.id,
    invoiceNo: s.invoiceNo ?? `#${s.id}`,
    createdAt: s.createdAt,
    cashier: sale.cashier,
    customerName: s.customerName,
    orderType: s.orderType,
    items,
    subtotal: s.subtotal,
    discount: s.discount,
    total: s.total,
    paymentMethod: s.paymentMethod,
    paid: s.paid,
    changeDue: s.changeDue,
    status: s.status,
    voidReason: s.voidReason,
    voidedAt: s.voidedAt,
  };
}

export { StockError };
