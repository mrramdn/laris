import type { Metadata } from "next";
import { and, asc, count, eq, like, or, sql, type SQL } from "drizzle-orm";
import { db } from "@/db";
import { categories, products } from "@/db/schema";
import { requireAdmin } from "@/lib/auth";
import { Page } from "@/components/page";
import { SegmentedNav } from "@/components/segmented";
import { ProductsView, type ProductRow } from "./products-view";
import { CategoriesView, type CategoryRow } from "./categories-view";

export const metadata: Metadata = { title: "Produk" };

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

export default async function ProdukPage(props: PageProps<"/produk">) {
  await requireAdmin();
  const sp = await props.searchParams;
  const tab = one(sp.tab) === "kategori" ? "kategori" : "produk";
  const q = one(sp.q).trim().slice(0, 60);
  const categoryId = Number.parseInt(one(sp.kategori), 10) || null;
  const statusParam = one(sp.status);
  const status = statusParam === "aktif" || statusParam === "nonaktif" ? statusParam : "";

  const cats: CategoryRow[] = await db
    .select({
      id: categories.id,
      name: categories.name,
      kind: categories.kind,
      total: count(products.id),
      active: sql<number>`coalesce(sum(case when ${products.active} then 1 else 0 end), 0)`.mapWith(Number),
    })
    .from(categories)
    .leftJoin(products, eq(products.categoryId, categories.id))
    .groupBy(categories.id)
    .orderBy(asc(categories.sort), asc(categories.name));
  const productTotal = cats.reduce((s, c) => s + c.total, 0);

  const tabs = (
    <SegmentedNav
      label="Bagian"
      className="mb-5"
      items={[
        { href: "/produk", label: "Produk", count: productTotal, active: tab === "produk" },
        { href: "/produk?tab=kategori", label: "Kategori", count: cats.length, active: tab === "kategori" },
      ]}
    />
  );

  if (tab === "kategori") {
    return (
      <Page>
        <CategoriesView categories={cats} tabs={tabs} />
      </Page>
    );
  }

  const where: SQL[] = [];
  if (q) {
    // % dan _ di kata kunci dicari apa adanya, bukan sebagai pola.
    const pattern = `%${q.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;
    where.push(or(like(products.name, pattern), like(products.sku, pattern))!);
  }
  if (categoryId) where.push(eq(products.categoryId, categoryId));
  if (status) where.push(eq(products.active, status === "aktif"));

  const rows: ProductRow[] = await db
    .select({
      id: products.id,
      sku: products.sku,
      name: products.name,
      categoryId: products.categoryId,
      categoryName: categories.name,
      categoryKind: categories.kind,
      price: products.price,
      trackStock: products.trackStock,
      stock: products.stock,
      lowStockAt: products.lowStockAt,
      description: products.description,
      origin: products.origin,
      process: products.process,
      roastLevel: products.roastLevel,
      tastingNotes: products.tastingNotes,
      weightGram: products.weightGram,
      active: products.active,
    })
    .from(products)
    .innerJoin(categories, eq(categories.id, products.categoryId))
    .where(where.length ? and(...where) : undefined)
    .orderBy(asc(categories.sort), asc(categories.name), asc(products.sku));

  return (
    <Page>
      <ProductsView
        products={rows}
        categories={cats}
        total={productTotal}
        filters={{ q, categoryId, status }}
        tabs={tabs}
      />
    </Page>
  );
}
