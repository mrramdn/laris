import type { Metadata } from "next";
import Link from "next/link";
import { ChevronLeft, ChevronRight, ReceiptText, SearchX } from "lucide-react";
import { buttonClass } from "@/components/ui/button";
import { Card, EmptyState, PageHeader } from "@/components/ui/card";
import { Table, Td, Th, Tr } from "@/components/ui/table";
import { Page } from "@/components/page";
import { PaymentMethodLabel, SaleStatusBadge } from "@/components/sale-meta";
import { requireUser } from "@/lib/auth";
import { cn } from "@/lib/cn";
import { ORDER_TYPE_LABEL, formatDate, formatNumber, formatRupiah, formatTime, jakartaDateKey } from "@/lib/format";
import { loadTransactions } from "./data";
import { TransactionFilters } from "./filters";
import { PAGE_SIZE, filtersHref, parseFilters, type TxFilters } from "./params";

export const metadata: Metadata = { title: "Transaksi" };

const noonWib = (key: string) => new Date(`${key}T12:00:00+07:00`);

function rangeLabel(f: TxFilters, todayKey: string): string {
  if (f.q) return `Hasil pencarian "${f.q}" di semua tanggal`;
  if (f.from === f.to) return f.from === todayKey ? `Hari ini, ${formatDate(noonWib(f.from))}` : formatDate(noonWib(f.from));
  return `${formatDate(noonWib(f.from))} – ${formatDate(noonWib(f.to))}`;
}

export default async function TransaksiPage({ searchParams }: PageProps<"/transaksi">) {
  await requireUser();
  const todayKey = jakartaDateKey();
  const filters = parseFilters(await searchParams, todayKey);
  const { summary, rows, page, pageCount } = await loadTransactions(filters);
  const multiDay = filters.q !== "" || filters.from !== filters.to;
  const narrowed = filters.q !== "" || filters.status !== null || filters.method !== null;
  const first = (page - 1) * PAGE_SIZE + 1;

  return (
    <Page>
      <PageHeader title="Transaksi" description={rangeLabel(filters, todayKey)} />

      <TransactionFilters key={filtersHref(filters, todayKey)} filters={filters} todayKey={todayKey} />

      <div className="mt-5 mb-3 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 text-sm text-ink-2" aria-live="polite">
        <p>
          <span className="num font-semibold text-ink">{formatNumber(summary.count)}</span> transaksi
          <span className="mx-2 text-ink-4">·</span>
          pendapatan <span className="num font-semibold text-ink">{formatRupiah(summary.revenue)}</span>
          <span className="mx-2 text-ink-4">·</span>
          <span className={cn("num", summary.voided > 0 && "font-semibold text-danger")}>{formatNumber(summary.voided)}</span> dibatalkan
        </p>
        {summary.count > 0 ? (
          <p className="num text-[13px] text-ink-3">
            {formatNumber(first)}–{formatNumber(first + rows.length - 1)} dari {formatNumber(summary.count)}
          </p>
        ) : null}
      </div>

      <Card>
        {rows.length === 0 ? (
          narrowed ? (
            <EmptyState
              icon={<SearchX className="size-5" strokeWidth={1.9} />}
              title="Tidak ada transaksi yang cocok"
              description="Coba ubah status, metode bayar atau kata pencarian."
              action={
                <Link href={filtersHref({ ...filters, q: "", status: null, method: null, page: 1 }, todayKey)} className={buttonClass("secondary", "sm")}>
                  Hapus filter
                </Link>
              }
            />
          ) : (
            <EmptyState
              icon={<ReceiptText className="size-5" strokeWidth={1.9} />}
              title={filters.from === todayKey && filters.to === todayKey ? "Belum ada transaksi hari ini" : "Tidak ada transaksi di rentang ini"}
              description="Penjualan dari layar kasir muncul di sini."
              action={
                <Link href="/kasir" className={buttonClass("secondary", "sm")}>
                  Buka kasir
                </Link>
              }
            />
          )
        ) : (
          <Table className="min-w-[880px]">
            <thead>
              <tr>
                <Th>No. invoice</Th>
                <Th>Waktu</Th>
                <Th>Kasir</Th>
                <Th>Pelanggan</Th>
                <Th className="text-right">Item</Th>
                <Th>Metode</Th>
                <Th className="text-right">Total</Th>
                <Th>Status</Th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => {
                const voided = r.status === "batal";
                return (
                  // Seluruh baris bisa diklik lewat tautan yang direntangkan di kolom pertama.
                  <Tr key={r.id} className={cn("relative", voided && "bg-canvas/60 text-ink-3")}>
                    <Td>
                      <Link
                        href={`/transaksi/${r.id}`}
                        className={cn("num font-medium after:absolute after:inset-0 hover:underline", voided ? "text-ink-3" : "text-ink")}
                      >
                        {r.invoiceNo ?? `#${r.id}`}
                      </Link>
                    </Td>
                    <Td className="whitespace-nowrap">
                      <span className={cn("num", !voided && "text-ink")}>{formatTime(r.createdAt)}</span>
                      {multiDay ? <span className="num block text-xs text-ink-3">{formatDate(r.createdAt)}</span> : null}
                    </Td>
                    <Td className="whitespace-nowrap">{r.cashier}</Td>
                    <Td>
                      <span className={cn("block max-w-40 truncate", !r.customerName && "text-ink-4")}>{r.customerName ?? "Tanpa nama"}</span>
                      <span className="block text-xs text-ink-3">{ORDER_TYPE_LABEL[r.orderType]}</span>
                    </Td>
                    <Td className="num text-right">{formatNumber(r.items)}</Td>
                    <Td>
                      <PaymentMethodLabel method={r.paymentMethod} className={cn(voided && "text-ink-3")} />
                    </Td>
                    <Td className={cn("num text-right font-semibold whitespace-nowrap", voided ? "text-ink-3 line-through" : "text-ink")}>
                      {formatRupiah(r.total)}
                    </Td>
                    <Td>
                      <SaleStatusBadge status={r.status} />
                    </Td>
                  </Tr>
                );
              })}
            </tbody>
          </Table>
        )}
      </Card>

      {pageCount > 1 ? (
        <nav aria-label="Halaman" className="mt-4 flex items-center justify-between gap-3">
          <PageLink href={page > 1 ? filtersHref({ ...filters, page: page - 1 }, todayKey) : null} dir="prev" />
          <p className="num text-sm text-ink-3">
            Halaman {page} dari {pageCount}
          </p>
          <PageLink href={page < pageCount ? filtersHref({ ...filters, page: page + 1 }, todayKey) : null} dir="next" />
        </nav>
      ) : null}
    </Page>
  );
}

function PageLink({ href, dir }: { href: string | null; dir: "prev" | "next" }) {
  const content =
    dir === "prev" ? (
      <>
        <ChevronLeft className="size-4" strokeWidth={1.9} />
        Sebelumnya
      </>
    ) : (
      <>
        Berikutnya
        <ChevronRight className="size-4" strokeWidth={1.9} />
      </>
    );
  if (!href) {
    return (
      <span aria-disabled className={buttonClass("secondary", "sm", "pointer-events-none opacity-45")}>
        {content}
      </span>
    );
  }
  return (
    <Link href={href} className={buttonClass("secondary", "sm")} rel={dir}>
      {content}
    </Link>
  );
}
