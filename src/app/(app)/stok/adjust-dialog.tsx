"use client";

import { useState, useTransition } from "react";
import { ArrowDownToLine, ArrowRight, ArrowUpFromLine, ClipboardCheck, LoaderCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Field, Input } from "@/components/ui/field";
import { DialogFooter, FormError, digitsOnly } from "@/components/form-parts";
import { cn } from "@/lib/cn";
import { formatNumber } from "@/lib/format";
import { adjustStock } from "./actions";
import type { StockRow } from "./stock-list";

type Mode = "masuk" | "keluar" | "opname";

const MODES: Array<{ id: Mode; label: string; icon: typeof ArrowDownToLine; qtyLabel: string; hint: string; notes: string[] }> = [
  { id: "masuk", label: "Barang masuk", icon: ArrowDownToLine, qtyLabel: "Jumlah masuk", hint: "Kiriman supplier atau produksi.", notes: ["Kiriman supplier", "Produksi dapur", "Retur pelanggan"] },
  { id: "keluar", label: "Barang keluar", icon: ArrowUpFromLine, qtyLabel: "Jumlah keluar", hint: "Bukan penjualan: rusak, sampel, dipakai sendiri.", notes: ["Rusak", "Sampel", "Kedaluwarsa", "Dipakai sendiri"] },
  { id: "opname", label: "Stok opname", icon: ClipboardCheck, qtyLabel: "Jumlah terhitung", hint: "Isi hasil hitung fisik. Selisihnya dicatat otomatis.", notes: ["Opname rutin", "Opname akhir bulan"] },
];

function signed(n: number) {
  if (n > 0) return `+${formatNumber(n)}`;
  if (n < 0) return `−${formatNumber(-n)}`;
  return "0";
}

export function AdjustDialog({ product, onClose }: { product: StockRow | null; onClose: () => void }) {
  const [mode, setMode] = useState<Mode>("masuk");
  const [qty, setQty] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [fieldError, setFieldError] = useState<{ field?: "qty" | "note"; message: string } | null>(null);
  const [pending, startTransition] = useTransition();

  const current = product?.stock ?? 0;
  const n = qty === "" ? null : Number(qty);
  const delta = n === null ? 0 : mode === "masuk" ? n : mode === "keluar" ? -n : n - current;
  const after = current + delta;
  const config = MODES.find((m) => m.id === mode)!;
  const tooMuch = after < 0;
  const ready = n !== null && (mode === "opname" || n > 0) && !tooMuch && (mode !== "keluar" || note.trim() !== "");

  function close() {
    if (!pending) onClose();
  }

  function submit() {
    if (!product) return;
    setError(null);
    setFieldError(null);
    startTransition(async () => {
      const result = await adjustStock({ productId: product.id, mode, qty: n ?? 0, note });
      if (result.ok) onClose();
      else {
        setError(result.field ? null : result.error);
        if (result.field) setFieldError({ field: result.field, message: result.error });
      }
    });
  }

  return (
    <Dialog open={product !== null} onClose={close} title="Sesuaikan stok" description={product ? `${product.name} · ${product.sku}` : undefined}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (ready && !pending) submit();
        }}
        noValidate
      >
        <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="Jenis penyesuaian">
          {MODES.map(({ id, label, icon: Icon }) => {
            const on = mode === id;
            return (
              <button
                key={id}
                type="button"
                role="radio"
                aria-checked={on}
                onClick={() => {
                  setMode(id);
                  setError(null);
                  setFieldError(null);
                  // Catatan cepat dari jenis lain tidak terbawa.
                  if (MODES.some((m) => m.notes.includes(note))) setNote("");
                }}
                className={cn(
                  "flex h-[68px] flex-col items-center justify-center gap-1.5 rounded-control border px-1 text-[13px] font-medium transition-colors",
                  on ? "border-accent bg-accent-soft text-accent-ink" : "border-line-strong text-ink-2 hover:border-ink-3",
                )}
              >
                <Icon className="size-[18px]" strokeWidth={1.9} />
                {label}
              </button>
            );
          })}
        </div>

        <div className="mt-4 grid grid-cols-[1fr_auto_1fr] items-center gap-3 rounded-card bg-sunken px-4 py-3.5">
          <div>
            <p className="eyebrow">Sekarang</p>
            <p className="num mt-0.5 text-2xl leading-8 font-semibold">{formatNumber(current)}</p>
          </div>
          <ArrowRight className="size-4 text-ink-4" strokeWidth={1.9} />
          <div className="text-right">
            <p className="eyebrow">
              Sesudah
              {n !== null ? <span className={cn("num ml-1.5", delta > 0 ? "text-ok" : delta < 0 ? "text-danger" : "")}>{signed(delta)}</span> : null}
            </p>
            <p className={cn("num mt-0.5 text-2xl leading-8 font-semibold", tooMuch ? "text-danger" : n === null && "text-ink-4")}>
              {formatNumber(n === null ? current : after)}
            </p>
          </div>
        </div>

        <Field
          label={config.qtyLabel}
          hint={tooMuch ? undefined : config.hint}
          error={tooMuch ? `Stok hanya ${formatNumber(current)}.` : fieldError?.field === "qty" ? fieldError.message : undefined}
          className="mt-4"
        >
          <Input
            inputMode="numeric"
            autoFocus
            value={qty}
            onChange={(e) => {
              setQty(digitsOnly(e.target.value, 99_999));
              setFieldError(null);
            }}
            placeholder={mode === "opname" ? formatNumber(current) : "0"}
            className="num !h-12 text-right !text-lg font-semibold"
            aria-invalid={tooMuch || fieldError?.field === "qty"}
          />
        </Field>

        <Field
          label={mode === "keluar" ? "Alasan" : "Catatan"}
          hint={mode === "keluar" ? undefined : "Opsional."}
          error={fieldError?.field === "note" ? fieldError.message : undefined}
          className="mt-4"
        >
          <Input
            value={note}
            onChange={(e) => {
              setNote(e.target.value);
              setFieldError(null);
            }}
            maxLength={160}
            placeholder={mode === "keluar" ? "Mis. kemasan rusak" : "Mis. kiriman dari roastery"}
            aria-invalid={fieldError?.field === "note"}
          />
        </Field>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {config.notes.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setNote(s)}
              className={cn(
                "h-8 rounded-full border px-3 text-xs font-medium transition-colors",
                note === s ? "border-accent bg-accent-soft text-accent-ink" : "border-line-strong text-ink-2 hover:border-ink-3",
              )}
            >
              {s}
            </button>
          ))}
        </div>

        <FormError message={error} />

        <DialogFooter>
          <Button variant="secondary" onClick={close} disabled={pending}>
            Batal
          </Button>
          <Button type="submit" disabled={!ready || pending} className="min-w-28">
            {pending ? <LoaderCircle className="size-4 animate-spin" /> : null}
            {pending ? "Menyimpan…" : "Simpan"}
          </Button>
        </DialogFooter>
      </form>
    </Dialog>
  );
}
