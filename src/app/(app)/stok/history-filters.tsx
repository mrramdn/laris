"use client";

import { LoaderCircle, X } from "lucide-react";
import type { StockMovement } from "@/db/schema";
import { Select } from "@/components/ui/field";
import { useUrlParams } from "@/components/use-url-params";
import { MOVEMENT_LABEL } from "@/lib/format";

export function HistoryFilters({
  products,
  productId,
  type,
}: {
  products: Array<{ id: number; name: string; sku: string }>;
  productId: number | null;
  type: StockMovement["type"] | null;
}) {
  const { set, pending } = useUrlParams();
  const filtered = Boolean(productId || type);

  return (
    <div className="flex flex-wrap items-center gap-2 px-4 pb-3 sm:px-5">
      <Select aria-label="Produk" value={productId ?? ""} onChange={(e) => set({ produk: e.target.value, n: null })} className="w-full sm:w-64">
        <option value="">Semua produk</option>
        {products.map((p) => (
          <option key={p.id} value={p.id}>
            {p.name} ({p.sku})
          </option>
        ))}
      </Select>
      <Select aria-label="Jenis mutasi" value={type ?? ""} onChange={(e) => set({ jenis: e.target.value, n: null })} className="w-full sm:w-48">
        <option value="">Semua jenis</option>
        {Object.entries(MOVEMENT_LABEL).map(([value, label]) => (
          <option key={value} value={value}>
            {label}
          </option>
        ))}
      </Select>
      {filtered ? (
        <button
          type="button"
          onClick={() => set({ produk: null, jenis: null, n: null })}
          className="flex h-10 items-center gap-1.5 rounded-control px-3 text-[13px] font-medium text-ink-3 hover:bg-sunken hover:text-ink"
        >
          <X className="size-4" />
          Hapus filter
        </button>
      ) : null}
      {pending ? <LoaderCircle className="size-4 animate-spin text-ink-3" aria-label="Memuat" /> : null}
    </div>
  );
}
