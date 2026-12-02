"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Ban, LoaderCircle, Printer } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Field, Textarea } from "@/components/ui/field";
import { cn } from "@/lib/cn";
import { formatRupiah } from "@/lib/format";
import { voidSaleAction } from "../actions";

export function PrintButton() {
  return (
    <Button variant="secondary" onClick={() => window.print()}>
      <Printer className="size-4" strokeWidth={1.9} />
      Cetak struk
    </Button>
  );
}

const QUICK_REASONS = ["Salah input pesanan", "Pelanggan batal", "Pembayaran gagal", "Transaksi ganda"];

export function VoidSaleButton({ saleId, invoiceNo, total }: { saleId: number; invoiceNo: string; total: number }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function close() {
    if (pending) return;
    setOpen(false);
    setReason("");
    setError(null);
  }

  function submit() {
    setError(null);
    startTransition(async () => {
      const result = await voidSaleAction({ saleId, reason });
      if (result.ok) {
        setOpen(false);
        setReason("");
        router.refresh();
      } else {
        setError(result.error);
      }
    });
  }

  return (
    <>
      <Button variant="danger" onClick={() => setOpen(true)}>
        <Ban className="size-4" strokeWidth={1.9} />
        Batalkan transaksi
      </Button>

      <Dialog open={open} onClose={close} title="Batalkan transaksi?" description={`${invoiceNo} · ${formatRupiah(total)}`}>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            submit();
          }}
          className="space-y-4"
        >
          <p className="rounded-control bg-warn-soft px-4 py-3 text-sm leading-relaxed text-warn">
            Transaksi ini tidak lagi dihitung sebagai pendapatan, dan stok produk yang dilacak dikembalikan. Pembatalan tidak bisa diurungkan.
          </p>

          <Field label="Alasan" hint="Tercatat bersama nama Anda dan waktunya.">
            <Textarea
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              maxLength={160}
              rows={3}
              required
              autoFocus
              placeholder="Mis. salah input pesanan"
            />
          </Field>
          <div className="-mt-2 flex flex-wrap gap-1.5">
            {QUICK_REASONS.map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setReason(r)}
                className={cn(
                  "h-8 rounded-full border px-3 text-[13px] transition-colors",
                  reason === r ? "border-transparent bg-accent-soft text-accent-ink" : "border-line-strong text-ink-2 hover:bg-sunken",
                )}
              >
                {r}
              </button>
            ))}
          </div>

          {error ? (
            <p role="alert" className="rounded-control bg-danger-soft px-4 py-3 text-sm text-danger">
              {error}
            </p>
          ) : null}

          <div className="grid grid-cols-2 gap-2 pt-1">
            <Button variant="secondary" size="lg" onClick={close} disabled={pending}>
              Kembali
            </Button>
            <Button type="submit" variant="danger" size="lg" disabled={pending || reason.trim().length < 3}>
              {pending ? <LoaderCircle className="size-4 animate-spin" /> : <Ban className="size-4" strokeWidth={1.9} />}
              {pending ? "Membatalkan…" : "Batalkan"}
            </Button>
          </div>
        </form>
      </Dialog>
    </>
  );
}
