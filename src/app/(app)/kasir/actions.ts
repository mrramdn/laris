"use server";

import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { createSale, getReceipt, SaleError, StockError, type CheckoutInput, type Receipt } from "@/lib/sales";

export type CheckoutResult = { ok: true; receipt: Receipt } | { ok: false; error: string };

export async function checkout(input: CheckoutInput): Promise<CheckoutResult> {
  const user = await requireUser();
  try {
    const saleId = await createSale(input, user.id);
    const receipt = await getReceipt(saleId);
    if (!receipt) return { ok: false, error: "Transaksi tersimpan, tetapi struknya gagal dimuat. Lihat di menu Transaksi." };
    return { ok: true, receipt };
  } catch (err) {
    if (err instanceof SaleError || err instanceof StockError) return { ok: false, error: err.message };
    if (err instanceof z.ZodError) return { ok: false, error: err.issues[0]?.message ?? "Data pesanan tidak valid." };
    console.error("checkout gagal", err);
    return { ok: false, error: "Transaksi gagal disimpan. Coba lagi." };
  }
}
