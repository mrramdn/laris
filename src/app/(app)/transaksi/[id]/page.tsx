import type { ReactNode } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Ban, PackageOpen } from "lucide-react";
import { buttonClass } from "@/components/ui/button";
import { Card, CardHeader } from "@/components/ui/card";
import { Page } from "@/components/page";
import { Receipt } from "@/components/receipt";
import { PaymentMethodLabel, SaleStatusBadge } from "@/components/sale-meta";
import { requireUser } from "@/lib/auth";
import { cn } from "@/lib/cn";
import { ORDER_TYPE_LABEL, formatDateTime, formatLongDate, formatNumber, formatRupiah, formatTime } from "@/lib/format";
import { getReceipt } from "@/lib/sales";
import { loadVoidDetails } from "../data";
import { PrintButton, VoidSaleButton } from "./sale-actions";

async function load(rawId: string) {
  const id = Number(rawId);
  if (!Number.isSafeInteger(id) || id <= 0) notFound();
  const receipt = await getReceipt(id);
  if (!receipt) notFound();
  return receipt;
}

export async function generateMetadata({ params }: PageProps<"/transaksi/[id]">): Promise<Metadata> {
  const id = Number((await params).id);
  const receipt = Number.isSafeInteger(id) && id > 0 ? await getReceipt(id) : null;
  return { title: receipt?.invoiceNo ?? "Transaksi" };
}

export default async function TransaksiDetailPage({ params }: PageProps<"/transaksi/[id]">) {
  const user = await requireUser();
  const sale = await load((await params).id);
  const voided = sale.status === "batal";
  const voidInfo = voided ? await loadVoidDetails(sale.id) : null;
  const itemCount = sale.items.reduce((s, i) => s + i.qty, 0);

  const facts: Array<[string, ReactNode]> = [
    ["Waktu", <span key="t" className="num">{formatDateTime(sale.createdAt)}</span>],
    ["Kasir", sale.cashier],
    ["Pelanggan", sale.customerName ?? <span key="c" className="text-ink-3">Tanpa nama</span>],
    ["Pesanan", ORDER_TYPE_LABEL[sale.orderType]],
    ["Metode bayar", <PaymentMethodLabel key="m" method={sale.paymentMethod} className="text-ink" />],
    ["Item", <span key="i" className="num">{formatNumber(itemCount)}</span>],
  ];

  return (
    <Page>
      <Link href="/transaksi" className={buttonClass("ghost", "sm", "-ml-3 mb-3")}>
        <ArrowLeft className="size-4" strokeWidth={1.9} />
        Transaksi
      </Link>

      <header className="mb-6 flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="num text-[28px] leading-8 font-semibold">{sale.invoiceNo}</h1>
            <SaleStatusBadge status={sale.status} />
          </div>
          <p className="mt-1.5 text-sm text-ink-3">
            {formatLongDate(sale.createdAt)}, pukul <span className="num">{formatTime(sale.createdAt)}</span>
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <PrintButton />
          {user.role === "admin" && !voided ? <VoidSaleButton saleId={sale.id} invoiceNo={sale.invoiceNo} total={sale.total} /> : null}
        </div>
      </header>

      {voided ? (
        <section className="mb-4 flex gap-3 rounded-card bg-danger-soft p-4 text-sm text-danger sm:p-5" aria-label="Pembatalan">
          <Ban className="mt-0.5 size-[18px] shrink-0" strokeWidth={1.9} aria-hidden />
          <div className="min-w-0 space-y-1">
            <p className="font-semibold">
              Dibatalkan{voidInfo?.voidedBy ? ` oleh ${voidInfo.voidedBy}` : ""}
              {sale.voidedAt ? (
                <>
                  , <span className="num">{formatDateTime(sale.voidedAt)}</span>
                </>
              ) : null}
            </p>
            <p>Alasan: {sale.voidReason ?? "tidak dicatat"}</p>
            {voidInfo && voidInfo.returned.length > 0 ? (
              <p>
                Stok dikembalikan:{" "}
                {voidInfo.returned.map((r, i) => (
                  <span key={i}>
                    {i > 0 ? ", " : ""}
                    {r.name} <span className="num">+{formatNumber(r.qty)}</span>
                  </span>
                ))}
              </p>
            ) : null}
            <p className="text-danger/80">Transaksi ini tidak dihitung sebagai pendapatan.</p>
          </div>
        </section>
      ) : null}

      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="grid gap-4">
          <Card>
            <CardHeader title="Rincian" />
            <dl className="grid grid-cols-2 gap-x-6 gap-y-4 px-5 pb-5 sm:grid-cols-3">
              {facts.map(([label, value]) => (
                <div key={label} className="min-w-0">
                  <dt className="eyebrow">{label}</dt>
                  <dd className="mt-0.5 truncate text-sm font-medium">{value}</dd>
                </div>
              ))}
            </dl>
          </Card>

          <Card>
            <CardHeader title="Item" hint={`${formatNumber(itemCount)} item dalam ${formatNumber(sale.items.length)} baris`} />
            {sale.items.length === 0 ? (
              <div className="flex items-center gap-3 px-5 pb-5 text-sm text-ink-3">
                <PackageOpen className="size-[18px]" strokeWidth={1.9} />
                Tidak ada item tercatat.
              </div>
            ) : (
              <ul className="px-5">
                {sale.items.map((item, i) => (
                  <li key={i} className="flex items-start justify-between gap-4 border-b border-line py-3">
                    <div className="min-w-0">
                      <p className="text-sm font-medium">{item.name}</p>
                      <p className="num mt-0.5 text-xs text-ink-3">
                        {formatNumber(item.qty)} × {formatRupiah(item.price)}
                      </p>
                      {item.note ? <p className="mt-1 text-xs text-ink-2">Catatan: {item.note}</p> : null}
                    </div>
                    <p className={cn("num shrink-0 text-sm font-semibold", voided && "text-ink-3")}>{formatRupiah(item.subtotal)}</p>
                  </li>
                ))}
              </ul>
            )}
            <dl className="space-y-2 px-5 pt-3 pb-5 text-sm">
              <Line label="Subtotal" value={formatRupiah(sale.subtotal)} />
              {sale.discount > 0 ? <Line label="Diskon" value={`−${formatRupiah(sale.discount)}`} /> : null}
              <div className="flex items-baseline justify-between gap-4 border-t border-dashed border-line-strong pt-3">
                <dt className="font-medium">Total</dt>
                <dd className={cn("num text-xl font-semibold", voided && "text-ink-3 line-through")}>{formatRupiah(sale.total)}</dd>
              </div>
              <Line label={sale.paymentMethod === "tunai" ? "Uang diterima" : "Dibayar"} value={formatRupiah(sale.paid)} />
              {sale.paymentMethod === "tunai" ? <Line label="Kembalian" value={formatRupiah(sale.changeDue)} /> : null}
            </dl>
          </Card>
        </div>

        <aside className="lg:sticky lg:top-6">
          <p className="eyebrow mb-2">Struk</p>
          <Receipt data={sale} />
        </aside>
      </div>
    </Page>
  );
}

function Line({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between gap-4">
      <dt className="text-ink-3">{label}</dt>
      <dd className="num">{value}</dd>
    </div>
  );
}
