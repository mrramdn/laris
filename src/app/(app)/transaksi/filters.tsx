"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { LoaderCircle, Search, X } from "lucide-react";
import { SegmentedNav } from "@/components/segmented";
import { Select, controlClass } from "@/components/ui/field";
import { cn } from "@/lib/cn";
import { PAYMENT_LABEL } from "@/lib/format";
import { METHODS, PRESETS, activePreset, filtersHref, isDateKey, type Method, type Status, type TxFilters } from "./params";

export function TransactionFilters({ filters, todayKey }: { filters: TxFilters; todayKey: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [q, setQ] = useState(filters.q);
  const searching = filters.q !== "";
  const preset = searching ? null : activePreset(filters, todayKey);

  // Setiap perubahan filter kembali ke halaman 1.
  function go(next: Partial<TxFilters>) {
    startTransition(() => router.push(filtersHref({ ...filters, page: 1, ...next }, todayKey), { scroll: false }));
  }

  function setDate(which: "from" | "to", value: string) {
    if (!isDateKey(value)) return;
    const from = which === "from" ? value : filters.from;
    const to = which === "to" ? value : filters.to;
    // Mengubah tanggal berarti keluar dari mode cari nomor invoice.
    go({ from: from <= to ? from : to, to: from <= to ? to : from, q: "" });
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-3">
        <SegmentedNav
          label="Rentang tanggal"
          className="no-scrollbar max-w-full overflow-x-auto"
          items={PRESETS.map((p) => {
            const [from, to] = p.range(todayKey);
            return { href: filtersHref({ ...filters, from, to, q: "", page: 1 }, todayKey), label: p.label, active: preset === p.id };
          })}
        />
        <div className={cn("grid grid-cols-2 gap-2 max-sm:w-full", searching && "opacity-60")}>
          <label className="block">
            <span className="sr-only">Dari tanggal</span>
            <input
              key={`from-${filters.from}`}
              type="date"
              defaultValue={filters.from}
              max={todayKey}
              onChange={(e) => setDate("from", e.target.value)}
              className={cn(controlClass, "num sm:w-40")}
            />
          </label>
          <label className="block">
            <span className="sr-only">Sampai tanggal</span>
            <input
              key={`to-${filters.to}`}
              type="date"
              defaultValue={filters.to}
              max={todayKey}
              onChange={(e) => setDate("to", e.target.value)}
              className={cn(controlClass, "num sm:w-40")}
            />
          </label>
        </div>
        {pending ? <LoaderCircle className="size-4 animate-spin text-ink-3" aria-label="Memuat" /> : null}
      </div>

      <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_10rem_10rem]">
        <form
          role="search"
          onSubmit={(e) => {
            e.preventDefault();
            go({ q: q.trim() });
          }}
          className="relative"
        >
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-3" strokeWidth={1.9} />
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            maxLength={40}
            placeholder="Cari nomor invoice, lalu Enter"
            aria-label="Cari nomor invoice"
            className={cn(controlClass, "num pr-10 pl-9")}
          />
          {q ? (
            <button
              type="button"
              onClick={() => {
                setQ("");
                if (searching) go({ q: "" });
              }}
              aria-label="Hapus pencarian"
              className="absolute top-1/2 right-1.5 flex size-7 -translate-y-1/2 items-center justify-center rounded-full text-ink-3 hover:bg-sunken hover:text-ink"
            >
              <X className="size-4" />
            </button>
          ) : null}
        </form>
        <div className="grid grid-cols-2 gap-2 sm:contents">
          <Select
            aria-label="Status"
            defaultValue={filters.status ?? ""}
            onChange={(e) => go({ status: (e.target.value || null) as Status | null })}
          >
            <option value="">Semua status</option>
            <option value="lunas">Lunas</option>
            <option value="batal">Batal</option>
          </Select>
          <Select
            aria-label="Metode bayar"
            defaultValue={filters.method ?? ""}
            onChange={(e) => go({ method: (e.target.value || null) as Method | null })}
          >
            <option value="">Semua metode</option>
            {METHODS.map((m) => (
              <option key={m} value={m}>
                {PAYMENT_LABEL[m]}
              </option>
            ))}
          </Select>
        </div>
      </div>

      {searching ? <p className="text-[13px] text-ink-3">Pencarian nomor invoice mencakup semua tanggal.</p> : null}
    </div>
  );
}
