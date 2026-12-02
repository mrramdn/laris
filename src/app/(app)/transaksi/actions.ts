"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth";
import { SaleError, StockError, voidSale } from "@/lib/sales";

export type ActionResult = { ok: true } | { ok: false; error: string };

const voidSchema = z.object({
  saleId: z.number().int().positive(),
  reason: z.string().trim().min(3, "Tulis alasan pembatalan, minimal 3 huruf.").max(160, "Alasan paling panjang 160 huruf."),
});

/** Hanya admin. Kasir yang memanggil action ini langsung tetap ditolak oleh requireAdmin. */
export async function voidSaleAction(input: z.input<typeof voidSchema>): Promise<ActionResult> {
  const user = await requireAdmin();
  const parsed = voidSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Data pembatalan tidak valid." };

  try {
    await voidSale(parsed.data.saleId, parsed.data.reason, user.id);
  } catch (err) {
    if (err instanceof SaleError || err instanceof StockError) return { ok: false, error: err.message };
    console.error("pembatalan gagal", err);
    return { ok: false, error: "Transaksi gagal dibatalkan. Coba lagi." };
  }
  revalidatePath("/transaksi", "layout");
  revalidatePath("/dashboard");
  return { ok: true };
}
