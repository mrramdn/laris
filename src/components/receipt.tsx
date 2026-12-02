import { ORDER_TYPE_LABEL, PAYMENT_LABEL, formatDateTime, formatNumber } from "@/lib/format";
import type { Receipt as ReceiptData } from "@/lib/sales";
import { STORE } from "@/lib/store";
import { cn } from "@/lib/cn";

const Rule = () => <div className="my-3 border-t border-dashed border-line-strong" />;

function Row({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className={cn("flex justify-between gap-4", strong && "text-[15px] font-semibold")}>
      <span>{label}</span>
      <span>{value}</span>
    </div>
  );
}

/** Struk satu transaksi. Elemen ini yang keluar saat window.print() dipanggil (lihat data-print di globals.css). */
export function Receipt({ data, className }: { data: ReceiptData; className?: string }) {
  return (
    <div data-print className={cn("num rounded-card border border-line bg-surface p-5 text-[13px] leading-5 text-ink", className)}>
      <div className="text-center">
        <p className="text-lg font-bold">{STORE.name}</p>
        <p className="text-xs text-ink-3">{STORE.address}</p>
        <p className="text-xs text-ink-3">{STORE.phone}</p>
      </div>
      <Rule />
      <Row label="No." value={data.invoiceNo} />
      <Row label="Waktu" value={formatDateTime(data.createdAt)} />
      <Row label="Kasir" value={data.cashier} />
      {data.customerName ? <Row label="Pelanggan" value={data.customerName} /> : null}
      <Row label="Pesanan" value={ORDER_TYPE_LABEL[data.orderType]} />
      <Rule />
      <ul className="space-y-2">
        {data.items.map((item, i) => (
          <li key={i}>
            <p className="font-sans font-medium">{item.name}</p>
            <div className="flex justify-between gap-4 text-ink-2">
              <span>
                {item.qty} × {formatNumber(item.price)}
              </span>
              <span>{formatNumber(item.subtotal)}</span>
            </div>
            {item.note ? <p className="font-sans text-xs text-ink-3">Catatan: {item.note}</p> : null}
          </li>
        ))}
      </ul>
      <Rule />
      <Row label="Subtotal" value={formatNumber(data.subtotal)} />
      {data.discount > 0 ? <Row label="Diskon" value={`−${formatNumber(data.discount)}`} /> : null}
      <Row label="Total" value={`Rp ${formatNumber(data.total)}`} strong />
      <Rule />
      <Row label={PAYMENT_LABEL[data.paymentMethod]} value={formatNumber(data.paid)} />
      {data.paymentMethod === "tunai" ? <Row label="Kembali" value={formatNumber(data.changeDue)} /> : null}
      {data.status === "batal" ? (
        <p className="mt-3 rounded-lg bg-danger-soft px-3 py-2 text-center font-sans text-xs font-medium text-danger">
          DIBATALKAN{data.voidReason ? ` · ${data.voidReason}` : ""}
        </p>
      ) : null}
      <Rule />
      <p className="text-center font-sans text-xs text-ink-3">{STORE.receiptFooter}</p>
    </div>
  );
}
