"use client";

import { useEffect, useState, useTransition, type ReactNode } from "react";
import Link from "next/link";
import { Eye, EyeOff, LoaderCircle, Package, Pencil, Plus, Search, X } from "lucide-react";
import type { RoastLevel } from "@/db/schema";
import { Badge } from "@/components/ui/badge";
import { Button, buttonClass } from "@/components/ui/button";
import { Card, EmptyState, PageHeader } from "@/components/ui/card";
import { Select, controlClass } from "@/components/ui/field";
import { Table, Td, Th, Tr } from "@/components/ui/table";
import { CategoryIcon } from "@/components/category-icon";
import { RoastMeter } from "@/components/roast-meter";
import { StockBadge } from "@/components/stock-level";
import { useUrlParams } from "@/components/use-url-params";
import { cn } from "@/lib/cn";
import { formatNumber } from "@/lib/format";
import { setProductActive } from "./actions";
import type { CategoryKind } from "./kinds";
import { ProductDialog } from "./product-dialog";
import type { CategoryRow } from "./categories-view";

export type ProductRow = {
  id: number;
  sku: string;
  name: string;
  categoryId: number;
  categoryName: string;
  categoryKind: CategoryKind;
  price: number;
  trackStock: boolean;
  stock: number;
  lowStockAt: number;
  description: string | null;
  origin: string | null;
  process: string | null;
  roastLevel: RoastLevel | null;
  tastingNotes: string | null;
  weightGram: number | null;
  active: boolean;
};

type Filters = { q: string; categoryId: number | null; status: "" | "aktif" | "nonaktif" };

export function ProductsView({
  products,
  categories,
  total,
  filters,
  tabs,
}: {
  products: ProductRow[];
  categories: CategoryRow[];
  total: number;
  filters: Filters;
  tabs: ReactNode;
}) {
  // null: dialog tertutup, "new": produk baru, selain itu produk yang sedang diubah.
  const [editing, setEditing] = useState<ProductRow | "new" | null>(null);
  const [rowError, setRowError] = useState<string | null>(null);
  const filtered = Boolean(filters.q || filters.categoryId || filters.status);
  const noCategories = categories.length === 0;

  return (
    <>
      <PageHeader
        title="Produk"
        description="Katalog yang tampil di layar kasir. Produk yang pernah terjual tidak dihapus, cukup dinonaktifkan."
        action={
          <Button onClick={() => setEditing("new")} disabled={noCategories}>
            <Plus className="size-4" strokeWidth={2.2} />
            Tambah produk
          </Button>
        }
      />
      {tabs}

      <Card>
        <ProductFilters filters={filters} categories={categories} shown={products.length} total={total} />

        {rowError ? (
          <div role="alert" className="mx-4 mb-3 flex items-center justify-between gap-3 rounded-control bg-danger-soft px-4 py-2.5 text-sm text-danger sm:mx-5">
            {rowError}
            <button type="button" onClick={() => setRowError(null)} aria-label="Tutup pesan" className="rounded-full p-1 hover:bg-danger/10">
              <X className="size-4" />
            </button>
          </div>
        ) : null}

        {products.length === 0 ? (
          noCategories ? (
            <EmptyState
              icon={<Package className="size-5" strokeWidth={1.9} />}
              title="Belum ada kategori"
              description="Setiap produk masuk ke satu kategori. Buat kategorinya dulu, misalnya Espresso atau Biji Kopi."
              action={
                <Link href="/produk?tab=kategori" className={buttonClass("secondary")}>
                  Buat kategori
                </Link>
              }
            />
          ) : filtered ? (
            <EmptyState
              icon={<Search className="size-5" strokeWidth={1.9} />}
              title="Tidak ada produk yang cocok"
              description="Coba kata lain, atau hapus filter kategori dan status."
              action={
                <Link href="/produk" scroll={false} className={buttonClass("secondary")}>
                  Hapus filter
                </Link>
              }
            />
          ) : (
            <EmptyState
              icon={<Package className="size-5" strokeWidth={1.9} />}
              title="Belum ada produk"
              description="Tambahkan menu minuman, biji kopi atau barang lain yang dijual."
              action={
                <Button onClick={() => setEditing("new")}>
                  <Plus className="size-4" strokeWidth={2.2} />
                  Tambah produk
                </Button>
              }
            />
          )
        ) : (
          <Table className="!min-w-[920px]">
            <thead>
              <tr>
                <Th>Produk</Th>
                <Th>Kategori</Th>
                <Th>Biji</Th>
                <Th className="text-right">Harga</Th>
                <Th className="text-right">Stok</Th>
                <Th>Status</Th>
                <Th className="w-0">
                  <span className="sr-only">Aksi</span>
                </Th>
              </tr>
            </thead>
            <tbody>
              {products.map((p) => (
                <ProductTableRow key={p.id} product={p} onEdit={() => setEditing(p)} onError={setRowError} />
              ))}
            </tbody>
          </Table>
        )}
      </Card>

      <ProductDialog
        key={editing === null ? "closed" : editing === "new" ? "new" : editing.id}
        open={editing !== null}
        product={editing === "new" ? null : editing}
        categories={categories}
        defaultCategoryId={filters.categoryId}
        onClose={() => setEditing(null)}
      />
    </>
  );
}

function ProductFilters({ filters, categories, shown, total }: { filters: Filters; categories: CategoryRow[]; shown: number; total: number }) {
  const { set, pending } = useUrlParams();
  const [query, setQuery] = useState(filters.q);
  // Nilai terakhir yang dikirim ke URL, untuk membedakan gema ketikan sendiri dari perubahan luar (tombol kembali, hapus filter).
  const [pushed, setPushed] = useState(filters.q);
  const [seenQ, setSeenQ] = useState(filters.q);
  const filtered = Boolean(filters.q || filters.categoryId || filters.status);

  if (filters.q !== seenQ) {
    setSeenQ(filters.q);
    if (filters.q !== pushed) {
      setPushed(filters.q);
      setQuery(filters.q);
    }
  }

  // Pencarian ditulis ke URL setelah jeda mengetik, supaya tidak memuat ulang halaman di tiap huruf.
  useEffect(() => {
    const t = setTimeout(() => {
      const value = query.trim();
      if (value === pushed) return;
      setPushed(value);
      set({ q: value });
    }, 300);
    return () => clearTimeout(t);
  }, [query, pushed, set]);

  return (
    <div className="flex flex-wrap items-center gap-2 px-4 pt-4 pb-3 sm:px-5">
      <label className="relative min-w-0 flex-1 basis-60">
        <span className="sr-only">Cari produk</span>
        <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-3" strokeWidth={1.9} />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Escape") setQuery("");
          }}
          placeholder="Cari nama atau SKU"
          className={cn(controlClass, "pr-9 pl-9 [&::-webkit-search-cancel-button]:hidden")}
        />
        {pending ? (
          <LoaderCircle className="absolute top-1/2 right-3 size-4 -translate-y-1/2 animate-spin text-ink-3" />
        ) : query ? (
          <button
            type="button"
            onClick={() => setQuery("")}
            aria-label="Hapus pencarian"
            className="absolute top-1/2 right-1.5 flex size-7 -translate-y-1/2 items-center justify-center rounded-full text-ink-3 hover:bg-sunken hover:text-ink"
          >
            <X className="size-4" />
          </button>
        ) : null}
      </label>
      <Select
        aria-label="Kategori"
        value={filters.categoryId ?? ""}
        onChange={(e) => set({ kategori: e.target.value })}
        className="!w-[calc(50%-0.25rem)] sm:!w-44"
      >
        <option value="">Semua kategori</option>
        {categories.map((c) => (
          <option key={c.id} value={c.id}>
            {c.name}
          </option>
        ))}
      </Select>
      <Select aria-label="Status" value={filters.status} onChange={(e) => set({ status: e.target.value })} className="!w-[calc(50%-0.25rem)] sm:!w-36">
        <option value="">Semua status</option>
        <option value="aktif">Aktif</option>
        <option value="nonaktif">Nonaktif</option>
      </Select>
      <p className="num w-full text-xs text-ink-3 sm:ml-auto sm:w-auto sm:pl-2" aria-live="polite">
        {filtered ? `${shown} dari ${total} produk` : `${total} produk`}
      </p>
    </div>
  );
}

function ProductTableRow({ product: p, onEdit, onError }: { product: ProductRow; onEdit: () => void; onError: (msg: string | null) => void }) {
  const [pending, startTransition] = useTransition();
  const hasBean = Boolean(p.origin || p.process || p.roastLevel || p.weightGram);
  const detail = [p.process, p.weightGram ? `${formatNumber(p.weightGram)} g` : null].filter(Boolean).join(" · ");

  function toggle() {
    onError(null);
    startTransition(async () => {
      const result = await setProductActive(p.id, !p.active);
      if (!result.ok) onError(result.error);
    });
  }

  return (
    <Tr className={cn(pending && "opacity-60")}>
      <Td className="max-w-72">
        <button type="button" onClick={onEdit} className="group flex max-w-full items-center gap-3 text-left">
          <CategoryIcon category={{ id: p.categoryId, name: p.categoryName, kind: p.categoryKind }} size="sm" className={cn(!p.active && "opacity-50")} />
          <span className="min-w-0">
            <span className={cn("block truncate font-medium group-hover:text-accent-ink", !p.active && "text-ink-3")}>{p.name}</span>
            <span className="num block text-xs text-ink-3">{p.sku}</span>
          </span>
        </button>
      </Td>
      <Td className="text-ink-2">{p.categoryName}</Td>
      <Td className="max-w-64">
        {hasBean ? (
          <div className="min-w-0">
            {p.origin ? <p className="truncate text-[13px] text-ink-2">{p.origin}</p> : null}
            <p className="flex items-center gap-2 text-xs text-ink-3">
              {detail ? <span className="truncate">{detail}</span> : null}
              {p.roastLevel ? <RoastMeter level={p.roastLevel} /> : null}
            </p>
          </div>
        ) : (
          <span className="text-ink-4">—</span>
        )}
      </Td>
      <Td className="num text-right whitespace-nowrap">{formatNumber(p.price)}</Td>
      <Td className="text-right whitespace-nowrap">
        {p.trackStock ? (
          <span className="inline-flex items-center gap-2">
            <StockBadge stock={p.stock} lowStockAt={p.lowStockAt} />
            <span className="num font-medium">{formatNumber(p.stock)}</span>
          </span>
        ) : (
          <span className="text-xs text-ink-4">Tidak dilacak</span>
        )}
      </Td>
      <Td>{p.active ? <Badge tone="ok">Aktif</Badge> : <Badge>Nonaktif</Badge>}</Td>
      <Td className="!py-2 pr-3">
        <div className="flex items-center justify-end gap-0.5">
          <IconButton label={`Ubah ${p.name}`} onClick={onEdit}>
            <Pencil className="size-4" strokeWidth={1.9} />
          </IconButton>
          <IconButton label={p.active ? `Nonaktifkan ${p.name}` : `Aktifkan ${p.name}`} onClick={toggle} disabled={pending}>
            {pending ? (
              <LoaderCircle className="size-4 animate-spin" />
            ) : p.active ? (
              <EyeOff className="size-4" strokeWidth={1.9} />
            ) : (
              <Eye className="size-4" strokeWidth={1.9} />
            )}
          </IconButton>
        </div>
      </Td>
    </Tr>
  );
}

function IconButton({ label, onClick, disabled, children }: { label: string; onClick: () => void; disabled?: boolean; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      title={label}
      className="flex size-9 items-center justify-center rounded-full text-ink-3 transition-colors hover:bg-sunken hover:text-ink disabled:opacity-45"
    >
      {children}
    </button>
  );
}
