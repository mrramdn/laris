import type { Metadata } from "next";
import Link from "next/link";
import { and, asc, desc, eq, inArray, type SQL } from "drizzle-orm";
import { ArrowUpRight, History } from "lucide-react";
import { db } from "@/db";
import { categories, products, sales, stockMovements, users, type StockMovement } from "@/db/schema";
import { requireAdmin } from "@/lib/auth";
import { formatDate, formatNumber, formatRupiah, formatTime, MOVEMENT_LABEL } from "@/lib/format";
import { cn } from "@/lib/cn";
import { Page } from "@/components/page";
import { Badge } from "@/components/ui/badge";
import { buttonClass } from "@/components/ui/button";
import { Card, CardHeader, EmptyState, PageHeader } from "@/components/ui/card";
import { Table, Td, Th, Tr } from "@/components/ui/table";
import { StatTile } from "@/components/stat-tile";
import { stockState } from "@/components/stock-level";
import { HistoryFilters } from "./history-filters";
import { StockList, type StockRow } from "./stock-list";

export const metadata: Metadata = { title: "Stok" };

const STEP = 30;
const MOVEMENT_TYPES = Object.keys(MOVEMENT_LABEL) as Array<StockMovement["type"]>;
const MOVEMENT_TONE = {
  masuk: "ok",
  keluar: "danger",
  opname: "info",
  penjualan: "neutral",
  roasting: "accent",
  batal: "warn",
} as const;

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

/** +5, −3, 0: tanda minus tipografis supaya sejajar dengan tanda plus. */
function signed(n: number) {
  if (n > 0) return `+${formatNumber(n)}`;
  if (n < 0) return `−${formatNumber(-n)}`;
  return "0";
}

export default async function StokPage(props: PageProps<"/stok">) {
  await requireAdmin();
  const sp = await props.searchParams;
  const productId = Number.parseInt(one(sp.produk), 10) || null;
  const typeParam = one(sp.jenis);
  const type = MOVEMENT_TYPES.find((t) => t === typeParam) ?? null;
  const limit = Math.min(Math.max(Number.parseInt(one(sp.n), 10) || STEP, STEP), 600);

  const where: SQL[] = [];
  if (productId) where.push(eq(stockMovements.productId, productId));
  if (type) where.push(eq(stockMovements.type, type));

  const [tracked, moved, history] = await Promise.all([
    db
      .select({
        id: products.id,
        sku: products.sku,
        name: products.name,
        stock: products.stock,
        lowStockAt: products.lowStockAt,
        price: products.price,
        active: products.active,
        categoryId: categories.id,
        categoryName: categories.name,
        categoryKind: categories.kind,
      })
      .from(products)
      .innerJoin(categories, eq(categories.id, products.categoryId))
      .where(eq(products.trackStock, true)),
    // Pilihan filter: semua produk yang pernah punya mutasi, termasuk yang kini tidak dilacak.
    db
      .selectDistinct({ id: products.id, name: products.name, sku: products.sku })
      .from(products)
      .where(inArray(products.id, db.selectDistinct({ id: stockMovements.productId }).from(stockMovements)))
      .orderBy(asc(products.name)),
    db
      .select({
        id: stockMovements.id,
        createdAt: stockMovements.createdAt,
        type: stockMovements.type,
        qty: stockMovements.qty,
        stockAfter: stockMovements.stockAfter,
        note: stockMovements.note,
        saleId: stockMovements.saleId,
        invoiceNo: sales.invoiceNo,
        productName: products.name,
        sku: products.sku,
        userName: users.name,
      })
      .from(stockMovements)
      .innerJoin(products, eq(products.id, stockMovements.productId))
      .innerJoin(users, eq(users.id, stockMovements.userId))
      .leftJoin(sales, eq(sales.id, stockMovements.saleId))
      .where(where.length ? and(...where) : undefined)
      .orderBy(desc(stockMovements.createdAt), desc(stockMovements.id))
      .limit(limit + 1),
  ]);

  // Yang habis di atas, lalu yang menipis (paling dekat ke nol dulu), lalu sisanya; produk nonaktif di akhir.
  const rank = (r: (typeof tracked)[number]) => (!r.active ? 3 : { habis: 0, menipis: 1, aman: 2 }[stockState(r.stock, r.lowStockAt)]);
  const rows: StockRow[] = [...tracked].sort(
    (a, b) =>
      rank(a) - rank(b) ||
      a.stock / Math.max(a.lowStockAt, 1) - b.stock / Math.max(b.lowStockAt, 1) ||
      a.name.localeCompare(b.name, "id"),
  );

  const active = rows.filter((r) => r.active);
  const empty = active.filter((r) => stockState(r.stock, r.lowStockAt) === "habis").length;
  const low = active.filter((r) => stockState(r.stock, r.lowStockAt) === "menipis").length;
  const value = active.reduce((s, r) => s + r.price * r.stock, 0);

  const hasMore = history.length > limit;
  const visible = history.slice(0, limit);
  const filtered = Boolean(productId || type);
  const moreHref = `/stok?${new URLSearchParams({
    ...(productId ? { produk: String(productId) } : {}),
    ...(type ? { jenis: type } : {}),
    n: String(limit + STEP),
  })}`;

  return (
    <Page>
      <PageHeader title="Stok" description="Stok barang yang dilacak. Setiap perubahan tercatat di riwayat, lengkap dengan siapa yang mengubahnya." />

      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile label="Produk dilacak" value={formatNumber(active.length)} hint={rows.length > active.length ? `${rows.length - active.length} nonaktif tidak dihitung` : "Semua aktif"} />
        <StatTile label="Menipis" value={formatNumber(low)} tone={low > 0 ? "warn" : "default"} hint={low > 0 ? "Sampai batas atau di bawahnya" : "Tidak ada"} />
        <StatTile label="Habis" value={formatNumber(empty)} tone={empty > 0 ? "danger" : "default"} hint={empty > 0 ? "Tidak bisa dijual di kasir" : "Tidak ada"} />
        <StatTile label="Nilai stok" value={formatRupiah(value)} hint="Dihitung dari harga jual" />
      </div>

      <StockList rows={rows} />

      <Card className="mt-6" id="riwayat">
        <CardHeader title="Riwayat mutasi" hint="Terbaru di atas." />
        <HistoryFilters products={moved} productId={productId} type={type} />
        {visible.length === 0 ? (
          <EmptyState
            icon={<History className="size-5" strokeWidth={1.9} />}
            title={filtered ? "Tidak ada mutasi yang cocok" : "Belum ada mutasi"}
            description={filtered ? "Coba produk atau jenis lain." : "Penjualan, barang masuk, opname dan hasil roasting akan tercatat di sini."}
            action={
              filtered ? (
                <Link href="/stok#riwayat" scroll={false} className={buttonClass("secondary")}>
                  Hapus filter
                </Link>
              ) : undefined
            }
          />
        ) : (
          <>
            <Table className="!min-w-[860px]">
              <thead>
                <tr>
                  <Th>Waktu</Th>
                  <Th>Produk</Th>
                  <Th>Jenis</Th>
                  <Th className="text-right">Jumlah</Th>
                  <Th className="text-right">Stok akhir</Th>
                  <Th>Catatan</Th>
                  <Th>Oleh</Th>
                </tr>
              </thead>
              <tbody>
                {visible.map((m) => (
                  <Tr key={m.id}>
                    <Td className="whitespace-nowrap">
                      <span className="block text-[13px]">{formatDate(m.createdAt)}</span>
                      <span className="num block text-xs text-ink-3">{formatTime(m.createdAt)}</span>
                    </Td>
                    <Td className="max-w-56">
                      <span className="block truncate font-medium">{m.productName}</span>
                      <span className="num block text-xs text-ink-3">{m.sku}</span>
                    </Td>
                    <Td>
                      <Badge tone={MOVEMENT_TONE[m.type]}>{MOVEMENT_LABEL[m.type]}</Badge>
                    </Td>
                    <Td className={cn("num text-right font-medium whitespace-nowrap", m.qty > 0 ? "text-ok" : m.qty < 0 ? "text-danger" : "text-ink-3")}>
                      {signed(m.qty)}
                    </Td>
                    <Td className="num text-right whitespace-nowrap text-ink-2">{formatNumber(m.stockAfter)}</Td>
                    <Td className="max-w-64 text-[13px] text-ink-2">
                      {m.saleId && (m.type === "penjualan" || m.type === "batal") ? (
                        <Link href={`/transaksi/${m.saleId}`} className="inline-flex items-center gap-0.5 font-medium text-ink hover:underline">
                          <span className="num">{m.invoiceNo ?? `Transaksi #${m.saleId}`}</span>
                          <ArrowUpRight className="size-3.5 text-ink-3" strokeWidth={1.9} />
                        </Link>
                      ) : m.note ? (
                        <span className="line-clamp-2" title={m.note}>
                          {m.note}
                        </span>
                      ) : (
                        <span className="text-ink-4">—</span>
                      )}
                    </Td>
                    <Td className="whitespace-nowrap text-[13px] text-ink-3">{m.userName}</Td>
                  </Tr>
                ))}
              </tbody>
            </Table>
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line px-4 py-3 sm:px-5">
              <p className="text-xs text-ink-3">
                Menampilkan <span className="num">{formatNumber(visible.length)}</span> mutasi{hasMore ? " terbaru" : ""}
              </p>
              {hasMore ? (
                <Link href={`${moreHref}#riwayat`} scroll={false} className={buttonClass("secondary", "sm")}>
                  Muat lebih banyak
                </Link>
              ) : null}
            </div>
          </>
        )}
      </Card>
    </Page>
  );
}
