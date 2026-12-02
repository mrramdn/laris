import type { ReactNode } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowDownRight, ArrowRight, ArrowUpRight, Minus, PackageCheck, ReceiptText } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { buttonClass } from "@/components/ui/button";
import { Card, CardHeader, EmptyState, PageHeader } from "@/components/ui/card";
import { Page } from "@/components/page";
import { PaymentMethodLabel, SaleStatusBadge } from "@/components/sale-meta";
import { requireAdmin } from "@/lib/auth";
import { cn } from "@/lib/cn";
import { PAYMENT_LABEL, formatLongDate, formatNumber, formatRupiah, formatTime } from "@/lib/format";
import { loadDashboard, type HourPoint, type Totals } from "./data";
import { RevenueChart } from "./revenue-chart";

export const metadata: Metadata = { title: "Dashboard" };

const pctFmt = new Intl.NumberFormat("id-ID", { maximumFractionDigits: 1 });
const shareFmt = new Intl.NumberFormat("id-ID", { style: "percent", maximumFractionDigits: 0 });

export default async function DashboardPage() {
  await requireAdmin();
  const data = await loadDashboard();
  const time = formatTime(data.now);

  return (
    <Page>
      <PageHeader
        title="Dashboard"
        description={`${formatLongDate(data.now)}. Angka hari ini sampai pukul ${time}, dibanding kemarin sampai jam yang sama.`}
        action={
          <Link href="/transaksi" className={buttonClass("secondary")}>
            <ReceiptText className="size-4" strokeWidth={1.9} />
            Transaksi hari ini
          </Link>
        }
      />

      <Today today={data.today} yesterday={data.yesterday} time={time} />

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader
            title="Pendapatan 14 hari"
            hint="Transaksi lunas per hari, WIB. Sorot batang untuk angka pastinya."
            action={
              <div className="text-right">
                <p className="eyebrow">Total</p>
                <p className="num text-sm font-semibold">{formatRupiah(data.days.reduce((s, d) => s + d.revenue, 0))}</p>
              </div>
            }
          />
          <div className="mb-3 flex gap-4 px-5 text-xs text-ink-3">
            <span className="flex items-center gap-1.5">
              <span className="size-2.5 rounded-sm bg-line-strong" aria-hidden />
              Hari sebelumnya
            </span>
            <span className="flex items-center gap-1.5">
              <span className="size-2.5 rounded-sm bg-accent" aria-hidden />
              Hari ini, masih berjalan
            </span>
          </div>
          <RevenueChart days={data.days} todayKey={data.todayKey} />
        </Card>

        <div className="grid min-w-0 grid-cols-1 content-start gap-4">
          <PaymentMix methods={data.methods} />
          <BusyHours hours={data.hours} />
        </div>
      </div>

      <div className="mt-4 grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        <TopProducts rows={data.topProducts} />
        <Latest rows={data.latest} />
        <LowStock rows={data.lowStock} />
      </div>
    </Page>
  );
}

/* Ringkasan hari ini */

function Today({ today, yesterday, time }: { today: Totals; yesterday: Totals; time: string }) {
  const avg = (t: Totals) => (t.count > 0 ? Math.round(t.revenue / t.count) : null);
  return (
    <section aria-label="Ringkasan hari ini" className="grid gap-4 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
      {/* Satu-satunya angka yang diberi latar aksen: ini yang pertama dicari pemilik di pagi hari. */}
      <div className="rounded-card bg-accent-soft p-5 sm:p-6">
        <p className="eyebrow !text-accent-ink">Pendapatan hari ini</p>
        <p className="num mt-2 text-[34px] leading-10 font-semibold text-ink sm:text-4xl">
          <span className="mr-1.5 text-xl font-medium text-accent-ink">Rp</span>
          {formatNumber(today.revenue)}
        </p>
        <div className="mt-4 flex flex-wrap items-center gap-x-2.5 gap-y-1.5 text-[13px]">
          <Delta today={today.revenue} yesterday={yesterday.revenue} />
          <span className="text-accent-ink">
            Kemarin s.d. {time}: <span className="num font-medium">{formatRupiah(yesterday.revenue)}</span>
          </span>
        </div>
      </div>

      <Card className="grid divide-y divide-line sm:grid-cols-3 sm:divide-x sm:divide-y-0">
        <Stat label="Transaksi" value={today.count > 0 ? formatNumber(today.count) : "0"}>
          <Delta today={today.count} yesterday={yesterday.count} />
          <Was>{formatNumber(yesterday.count)}</Was>
        </Stat>
        <Stat label="Rata-rata per transaksi" value={avg(today) === null ? "–" : formatNumber(avg(today)!)} prefix={avg(today) === null ? undefined : "Rp"}>
          <Delta today={avg(today)} yesterday={avg(yesterday)} />
          <Was>{avg(yesterday) === null ? "–" : formatRupiah(avg(yesterday)!)}</Was>
        </Stat>
        <Stat label="Item terjual" value={formatNumber(today.items)}>
          <Delta today={today.items} yesterday={yesterday.items} />
          <Was>{formatNumber(yesterday.items)}</Was>
        </Stat>
      </Card>
    </section>
  );
}

function Stat({ label, value, prefix, children }: { label: string; value: string; prefix?: string; children: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4 px-5 py-4 sm:block sm:py-5">
      <div className="min-w-0">
        <p className="eyebrow">{label}</p>
        <p className="num mt-1 text-2xl leading-8 font-semibold">
          {prefix ? <span className="mr-1 text-sm font-medium text-ink-3">{prefix}</span> : null}
          {value}
        </p>
      </div>
      <div className="flex shrink-0 flex-col items-end gap-1 text-xs sm:mt-3 sm:items-start">{children}</div>
    </div>
  );
}

const Was = ({ children }: { children: ReactNode }) => (
  <span className="text-ink-3">
    Kemarin <span className="num text-ink-2">{children}</span>
  </span>
);

/** Arah perubahan dibanding kemarin. Kemarin nol tidak punya persentase, jadi ditulis apa adanya. */
function Delta({ today, yesterday }: { today: number | null; yesterday: number | null }) {
  if (today === null) return <Badge tone="neutral">Belum ada transaksi</Badge>;
  if (yesterday === null || yesterday === 0) {
    return today === 0 ? <Badge tone="neutral">Sama, belum ada</Badge> : <Badge tone="neutral">Kemarin belum ada</Badge>;
  }
  const diff = today - yesterday;
  if (diff === 0) {
    return (
      <Badge tone="neutral">
        <Minus className="size-3.5" strokeWidth={2.2} aria-hidden />
        Sama dengan kemarin
      </Badge>
    );
  }
  const pct = Math.abs(diff / yesterday) * 100;
  const shown = pct < 0.1 ? "<0,1" : pctFmt.format(pct);
  const up = diff > 0;
  const Icon = up ? ArrowUpRight : ArrowDownRight;
  return (
    <Badge tone={up ? "ok" : "danger"}>
      <Icon className="size-3.5" strokeWidth={2.2} aria-hidden />
      <span className="num">
        {up ? "+" : "−"}
        {shown}%
      </span>
      <span className="sr-only">{up ? "naik" : "turun"} dibanding kemarin</span>
    </Badge>
  );
}

/* Metode bayar */

const METHOD_FILL = { qris: "bg-accent", tunai: "bg-ink-4", debit: "bg-line-strong" } as const;

function PaymentMix({ methods }: { methods: Array<{ method: keyof typeof PAYMENT_LABEL; revenue: number; count: number }> }) {
  const total = methods.reduce((s, m) => s + m.revenue, 0);
  const rows = (["qris", "tunai", "debit"] as const)
    .map((method) => methods.find((m) => m.method === method) ?? { method, revenue: 0, count: 0 })
    .sort((a, b) => b.revenue - a.revenue);

  return (
    <Card>
      <CardHeader title="Metode bayar" hint="Bagian dari pendapatan, 7 hari terakhir" />
      <div className="px-5 pb-5">
        {total === 0 ? (
          <p className="rounded-control bg-sunken px-4 py-3 text-sm text-ink-3">Belum ada penjualan dalam 7 hari terakhir.</p>
        ) : (
          <>
            <div className="flex h-3 gap-0.5 overflow-hidden rounded-full" aria-hidden>
              {rows
                .filter((r) => r.revenue > 0)
                .map((r) => (
                  <div key={r.method} className={METHOD_FILL[r.method]} style={{ width: `${(r.revenue / total) * 100}%` }} />
                ))}
            </div>
            <ul className="mt-4 space-y-2.5">
              {rows.map((r) => (
                <li key={r.method} className="flex items-center gap-3 text-sm">
                  <span className={cn("size-2.5 shrink-0 rounded-sm", METHOD_FILL[r.method])} aria-hidden />
                  <span className="flex-1">
                    {PAYMENT_LABEL[r.method]}
                    <span className="num ml-1.5 text-xs text-ink-3">{formatNumber(r.count)}×</span>
                  </span>
                  <span className="num text-ink-3">{formatRupiah(r.revenue)}</span>
                  <span className="num w-10 text-right font-semibold">{shareFmt.format(r.revenue / total)}</span>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    </Card>
  );
}

/* Jam ramai */

const hourLabel = (h: number) => `${String(h).padStart(2, "0")}.00`;

function BusyHours({ hours }: { hours: HourPoint[] }) {
  const max = Math.max(...hours.map((h) => h.count));
  const peak = max > 0 ? hours.find((h) => h.count === max)! : null;

  return (
    <Card>
      <CardHeader title="Jam ramai" hint="Jumlah transaksi per jam, 7 hari terakhir" />
      <div className="px-5 pb-5">
        <ol className="flex h-14 items-end gap-[3px]" aria-label="Transaksi per jam">
          {hours.map((h) => {
            const text = `${hourLabel(h.hour)}–${hourLabel(h.hour + 1)}: ${h.count} transaksi`;
            return (
              <li key={h.hour} title={text} className="flex h-full flex-1 items-end">
                <span className="sr-only">{text}</span>
                <span
                  aria-hidden
                  className={cn("w-full rounded-sm", h === peak ? "bg-accent" : h.count > 0 ? "bg-line-strong" : "bg-line")}
                  style={{ height: h.count > 0 ? `${Math.max((h.count / max) * 100, 6)}%` : "2px" }}
                />
              </li>
            );
          })}
        </ol>
        <div className="mt-1.5 flex gap-[3px]" aria-hidden>
          {hours.map((h) => (
            <span key={h.hour} className="num flex-1 text-center text-[10px] text-ink-3">
              {h.hour % 3 === 0 ? String(h.hour).padStart(2, "0") : ""}
            </span>
          ))}
        </div>
        <p className="mt-3 text-[13px] text-ink-2">
          {peak ? (
            <>
              Paling ramai pukul{" "}
              <span className="num font-medium text-ink">
                {hourLabel(peak.hour)}–{hourLabel(peak.hour + 1)}
              </span>
              , rata-rata <span className="num font-medium text-ink">{pctFmt.format(peak.count / 7)}</span> transaksi per hari.
            </>
          ) : (
            "Belum ada transaksi dalam 7 hari terakhir."
          )}
        </p>
      </div>
    </Card>
  );
}

/* Produk terlaris */

function TopProducts({ rows }: { rows: Array<{ id: number; name: string; qty: number; revenue: number }> }) {
  const max = Math.max(1, ...rows.map((r) => r.qty));
  return (
    <Card>
      <CardHeader title="Produk terlaris" hint="7 hari terakhir, sebelum diskon" />
      {rows.length === 0 ? (
        <EmptyState title="Belum ada yang terjual" description="Produk terlaris muncul setelah ada transaksi." />
      ) : (
        <ol className="px-5 pb-4">
          {rows.map((r, i) => (
            <li key={r.id} className="flex items-center gap-3 border-b border-line py-2.5 last:border-b-0">
              <span className="num w-5 shrink-0 text-xs text-ink-3">{String(i + 1).padStart(2, "0")}</span>
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline justify-between gap-3">
                  <p className="truncate text-sm font-medium">{r.name}</p>
                  <p className="num shrink-0 text-sm font-semibold">{formatNumber(r.qty)}</p>
                </div>
                <div className="mt-1.5 flex items-center gap-3">
                  <span className="h-1 flex-1 overflow-hidden rounded-full bg-sunken" aria-hidden>
                    <span className={cn("block h-full rounded-full", i === 0 ? "bg-accent" : "bg-ink-4")} style={{ width: `${(r.qty / max) * 100}%` }} />
                  </span>
                  <span className="num shrink-0 text-xs text-ink-3">{formatRupiah(r.revenue)}</span>
                </div>
              </div>
            </li>
          ))}
        </ol>
      )}
    </Card>
  );
}

/* Transaksi terakhir */

type LatestRow = {
  id: number;
  invoiceNo: string | null;
  createdAt: Date;
  total: number;
  paymentMethod: "tunai" | "qris" | "debit";
  status: "lunas" | "batal";
  customerName: string | null;
  cashier: string;
};

function Latest({ rows }: { rows: LatestRow[] }) {
  return (
    <Card>
      <CardHeader
        title="Transaksi terakhir"
        action={
          <Link href="/transaksi" className={buttonClass("ghost", "sm", "-mt-1 -mr-2")}>
            Lihat semua
            <ArrowRight className="size-4" strokeWidth={1.9} />
          </Link>
        }
      />
      {rows.length === 0 ? (
        <EmptyState icon={<ReceiptText className="size-5" />} title="Belum ada transaksi" />
      ) : (
        <ul className="px-2 pb-3">
          {rows.map((r) => {
            const voided = r.status === "batal";
            return (
              <li key={r.id}>
                <Link href={`/transaksi/${r.id}`} className="flex items-center justify-between gap-3 rounded-control px-3 py-2.5 transition-colors hover:bg-canvas">
                  <div className="min-w-0">
                    <p className={cn("num truncate text-[13px] font-medium", voided && "text-ink-3")}>{r.invoiceNo ?? `#${r.id}`}</p>
                    <p className="mt-0.5 flex items-center gap-1.5 truncate text-xs text-ink-3">
                      <span className="num">{formatTime(r.createdAt)}</span>
                      <span aria-hidden>·</span>
                      <PaymentMethodLabel method={r.paymentMethod} className="text-ink-3 [&>svg]:size-3.5" />
                      {r.customerName ? (
                        <>
                          <span aria-hidden>·</span>
                          <span className="truncate">{r.customerName}</span>
                        </>
                      ) : null}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    {voided ? <SaleStatusBadge status="batal" /> : null}
                    <span className={cn("num text-sm font-semibold", voided && "text-ink-3 line-through")}>{formatNumber(r.total)}</span>
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}

/* Stok menipis */

function LowStock({ rows }: { rows: Array<{ id: number; sku: string; name: string; stock: number; lowStockAt: number }> }) {
  const shown = rows.slice(0, 6);
  return (
    <Card className="md:col-span-2 lg:col-span-1">
      <CardHeader
        title="Stok menipis"
        hint={rows.length > 0 ? `${rows.length} produk di batas minimum atau di bawahnya` : undefined}
        action={
          <Link href="/stok" className={buttonClass("ghost", "sm", "-mt-1 -mr-2")}>
            Kelola stok
            <ArrowRight className="size-4" strokeWidth={1.9} />
          </Link>
        }
      />
      {rows.length === 0 ? (
        <EmptyState icon={<PackageCheck className="size-5" />} title="Semua stok aman" description="Tidak ada produk di bawah batas minimum." />
      ) : (
        <ul className="px-5 pb-4">
          {shown.map((p) => (
            <li key={p.id} className="flex items-center justify-between gap-3 border-b border-line py-2.5 last:border-b-0">
              <div className="min-w-0">
                <p className="truncate text-sm font-medium">{p.name}</p>
                <p className="num text-xs text-ink-3">
                  {p.sku} · batas {formatNumber(p.lowStockAt)}
                </p>
              </div>
              {p.stock <= 0 ? <Badge tone="danger">Habis</Badge> : <Badge tone="warn">Sisa {formatNumber(p.stock)}</Badge>}
            </li>
          ))}
          {rows.length > shown.length ? (
            <li className="pt-2.5 text-xs text-ink-3">
              <Link href="/stok" className="hover:text-ink">
                dan {rows.length - shown.length} produk lain
              </Link>
            </li>
          ) : null}
        </ul>
      )}
    </Card>
  );
}
