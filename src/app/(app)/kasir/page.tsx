import type { Metadata } from "next";
import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { categories, products } from "@/db/schema";
import { requireUser } from "@/lib/auth";
import { Pos, type PosProduct } from "./pos";

export const metadata: Metadata = { title: "Kasir" };

export default async function KasirPage() {
  await requireUser();
  const [cats, rows] = await Promise.all([
    db.select().from(categories).orderBy(asc(categories.sort), asc(categories.name)),
    db
      .select({
        id: products.id,
        sku: products.sku,
        name: products.name,
        categoryId: products.categoryId,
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
      })
      .from(products)
      .where(eq(products.active, true))
      .orderBy(asc(products.categoryId), asc(products.sku)),
  ]);
  const used = new Set(rows.map((p) => p.categoryId));
  return <Pos categories={cats.filter((c) => used.has(c.id))} products={rows satisfies PosProduct[]} />;
}
