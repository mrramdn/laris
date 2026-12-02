import type { Metadata } from "next";
import Link from "next/link";
import { and, asc, desc, eq, gte } from "drizzle-orm";
import { Flame } from "lucide-react";
import { db } from "@/db";
import { categories, products, roastBatches, users } from "@/db/schema";
import { requireAdmin } from "@/lib/auth";
import { addDays, formatDate, formatNumber, jakartaDateKey } from "@/lib/format";
import { Page } from "@/components/page";
import { buttonClass } from "@/components/ui/button";
import { Card, CardHeader, EmptyState } from "@/components/ui/card";
import { Table, Td, Th, Tr } from "@/components/ui/table";
import { CategoryIcon } from "@/components/category-icon";
import { RoastMeter } from "@/components/roast-meter";
import { StatTile } from "@/components/stat-tile";
import { BatchHeader, type BeanOption } from "./batch-form";
import { formatPercent, formatWeight, lossPercent } from "./loss";

export const metadata: Metadata = { title: "Beans" };

const STEP = 20;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

export default async function BeansPage(props: PageProps<"/beans">) {
  await requireAdmin();
  const sp = await props.searchParams;
  const limit = Math.min(Math.max(Number.parseInt(one(sp.n), 10) || STEP, STEP), 500);
  const today = jakartaDateKey();
  const since = addDays(today, -29);

  const [batches, recent, beans, lastGreen] = await Promise.all([
    db
      .select({
        id: roastBatches.id,
        code: roastBatches.code,
        roastDate: roastBatches.roastDate,
        greenBean: roastBatches.greenBean,
        roastLevel: roastBatches.roastLevel,
        greenWeightGram: roastBatches.greenWeightGram,
        roastedWeightGram: roastBatches.roastedWeightGram,
        bagsProduced: roastBatches.bagsProduced,
        notes: roastBatches.notes,
        productName: products.name,
        weightGram: products.weightGram,
        categoryId: categories.id,
        categoryName: categories.name,
        categoryKind: categories.kind,
        userName: users.name,
      })
      .from(roastBatches)
      .innerJoin(products, eq(products.id, roastBatches.productId))
      .innerJoin(categories, eq(categories.id, products.categoryId))
      .innerJoin(users, eq(users.id, roastBatches.userId))
      .orderBy(desc(roastBatches.roastDate), desc(roastBatches.id))
      .limit(limit + 1),
    db
      .select({ green: roastBatches.greenWeightGram, roasted: roastBatches.roastedWeightGram, bags: roastBatches.bagsProduced })
      .from(roastBatches)
      .where(gte(roastBatches.roastDate, since)),
    db
      .select({
        id: products.id,
        name: products.name,
        sku: products.sku,
        roastLevel: products.roastLevel,
        weightGram: products.weightGram,
        trackStock: products.trackStock,
        stock: products.stock,
      })
      .from(products)
      .innerJoin(categories, eq(categories.id, products.categoryId))
      .where(and(eq(categories.kind, "biji"), eq(products.active, true)))
      .orderBy(asc(products.name)),
    // Nama green beans terakhir per produk, untuk mengisi formulir lebih cepat.
    db
      .select({ productId: roastBatches.productId, greenBean: roastBatches.greenBean })
      .from(roastBatches)
      .orderBy(desc(roastBatches.id))
      .limit(200),
  ]);

  const lastGreenByProduct = new Map<number, string>();
  for (const r of lastGreen) if (!lastGreenByProduct.has(r.productId)) lastGreenByProduct.set(r.productId, r.greenBean);
  const options: BeanOption[] = beans.map((b) => ({ ...b, lastGreenBean: lastGreenByProduct.get(b.id) ?? null }));

  const green = recent.reduce((s, r) => s + r.green, 0);
  const roasted = recent.reduce((s, r) => s + r.roasted, 0);
  const bags = recent.reduce((s, r) => s + r.bags, 0);
  const avgLoss = lossPercent(green, roasted);

  const hasMore = batches.length > limit;
  const visible = batches.slice(0, limit);

  return (
    <Page>
      <BatchHeader beans={options} today={today} />

      <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile label="Batch, 30 hari" value={formatNumber(recent.length)} hint={recent.length ? `Sejak ${formatDate(since)}` : "Belum ada batch"} />
        <StatTile label="Green beans di-roasting" value={formatWeight(green)} hint={`Jadi ${formatWeight(roasted)} roasted beans`} />
        <StatTile label="Kantong dihasilkan" value={formatNumber(bags)} hint="Masuk ke stok" />
        <StatTile label="Rata-rata weight loss" value={avgLoss === null ? "—" : formatPercent(avgLoss)} hint="Ditimbang dari total berat" />
      </div>

      <Card>
        <CardHeader title="Batch roasting" hint="Terbaru di atas. Kantong dari tiap batch langsung menambah stok beans." />
        {visible.length === 0 ? (
          <EmptyState
            icon={<Flame className="size-5" strokeWidth={1.9} />}
            title="Belum ada batch"
            description={
              options.length
                ? "Catat batch pertama dengan tombol Catat batch. Kantongnya otomatis masuk ke stok."
                : "Tambahkan produk berkategori beans dulu, lalu catat batch roasting-nya di sini."
            }
            action={
              options.length ? undefined : (
                <Link href="/produk" className={buttonClass("secondary")}>
                  Buka produk
                </Link>
              )
            }
          />
        ) : (
          <>
            <Table className="!min-w-[980px]">
              <thead>
                <tr>
                  <Th>Batch</Th>
                  <Th>Beans</Th>
                  <Th>Roast</Th>
                  <Th className="text-right">Green beans</Th>
                  <Th className="text-right">Roasted beans</Th>
                  <Th className="text-right">Weight loss</Th>
                  <Th className="text-right">Kantong</Th>
                  <Th>Oleh</Th>
                </tr>
              </thead>
              <tbody>
                {visible.map((b) => {
                  const loss = lossPercent(b.greenWeightGram, b.roastedWeightGram);
                  return (
                    <Tr key={b.id}>
                      <Td className="whitespace-nowrap">
                        <span className="num block font-medium">{b.code}</span>
                        <span className="block text-xs text-ink-3">{formatDate(`${b.roastDate}T00:00:00+07:00`)}</span>
                      </Td>
                      <Td className="max-w-72">
                        <div className="flex items-center gap-3">
                          <CategoryIcon category={{ id: b.categoryId, name: b.categoryName, kind: b.categoryKind }} size="sm" />
                          <div className="min-w-0">
                            <p className="truncate font-medium">{b.productName}</p>
                            <p className="truncate text-xs text-ink-3" title={b.notes ? `${b.greenBean}. ${b.notes}` : b.greenBean}>
                              {b.greenBean}
                            </p>
                          </div>
                        </div>
                      </Td>
                      <Td>
                        <RoastMeter level={b.roastLevel} showLabel />
                      </Td>
                      <Td className="num text-right whitespace-nowrap">{formatNumber(b.greenWeightGram)} g</Td>
                      <Td className="num text-right whitespace-nowrap">{formatNumber(b.roastedWeightGram)} g</Td>
                      <Td className="num text-right whitespace-nowrap text-ink-2">{loss === null ? "—" : formatPercent(loss)}</Td>
                      <Td className="text-right whitespace-nowrap">
                        <span className="num font-medium">{formatNumber(b.bagsProduced)}</span>
                        {b.weightGram ? <span className="num ml-1 text-xs text-ink-3">× {b.weightGram} g</span> : null}
                      </Td>
                      <Td className="whitespace-nowrap text-[13px] text-ink-3">{b.userName}</Td>
                    </Tr>
                  );
                })}
              </tbody>
            </Table>
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line px-4 py-3 sm:px-5">
              <p className="text-xs text-ink-3">
                Menampilkan <span className="num">{formatNumber(visible.length)}</span> batch{hasMore ? " terbaru" : ""}
              </p>
              {hasMore ? (
                <Link href={`/beans?n=${limit + STEP}`} scroll={false} className={buttonClass("secondary", "sm")}>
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
