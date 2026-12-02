import type { Category } from "@/db/schema";

export type CategoryKind = Category["kind"];

export const KIND_LABEL: Record<CategoryKind, string> = {
  minuman: "Minuman",
  biji: "Biji kopi",
  lainnya: "Lainnya",
};

export const KIND_HINT: Record<CategoryKind, string> = {
  minuman: "Dibuat per pesanan. Stok biasanya tidak dilacak.",
  biji: "Punya asal, proses, tingkat sangrai dan berat per kantong. Stoknya bertambah dari sangrai.",
  lainnya: "Makanan, alat seduh dan merchandise.",
};

export const KIND_TONE = { minuman: "info", biji: "accent", lainnya: "neutral" } as const;

export type ActionResult = { ok: true } | { ok: false; error: string; fields?: Record<string, string> };
