import { Banknote, CreditCard, QrCode } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { PAYMENT_LABEL } from "@/lib/format";
import { cn } from "@/lib/cn";

export type PaymentMethod = keyof typeof PAYMENT_LABEL;
export type SaleStatus = "lunas" | "batal";

export const PAYMENT_ICON = { tunai: Banknote, qris: QrCode, debit: CreditCard } as const;

/** Lencana status transaksi: lunas hijau, batal merah. */
export function SaleStatusBadge({ status, className }: { status: SaleStatus; className?: string }) {
  return status === "lunas" ? (
    <Badge tone="ok" className={className}>
      Lunas
    </Badge>
  ) : (
    <Badge tone="danger" className={className}>
      Batal
    </Badge>
  );
}

/** Ikon kecil dan nama metode bayar, untuk tabel dan daftar. */
export function PaymentMethodLabel({ method, className }: { method: PaymentMethod; className?: string }) {
  const Icon = PAYMENT_ICON[method];
  return (
    <span className={cn("inline-flex items-center gap-1.5 whitespace-nowrap text-ink-2", className)}>
      <Icon className="size-4 text-ink-3" strokeWidth={1.9} aria-hidden />
      {PAYMENT_LABEL[method]}
    </span>
  );
}
