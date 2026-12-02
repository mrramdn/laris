import "server-only";
import { and, desc, eq, gte, like, lt, sql, type SQL } from "drizzle-orm";
import { db } from "@/db";
import { products, saleItems, sales, stockMovements, users } from "@/db/schema";
import { addDays, jakartaStartOfDay } from "@/lib/format";
import { PAGE_SIZE, type TxFilters } from "./params";

function conditions(f: TxFilters): SQL | undefined {
  const where: Array<SQL | undefined> = [];
  if (f.q) {
    // Wildcard LIKE di-escape supaya "_" pada input dicari apa adanya.
    const escaped = f.q.replace(/[\\%_]/g, (c) => `\\${c}`);
    where.push(like(sales.invoiceNo, `%${escaped}%`));
  } else {
    where.push(gte(sales.createdAt, jakartaStartOfDay(f.from)), lt(sales.createdAt, jakartaStartOfDay(addDays(f.to, 1))));
  }
  if (f.status) where.push(eq(sales.status, f.status));
  if (f.method) where.push(eq(sales.paymentMethod, f.method));
  return and(...where);
}

export async function loadTransactions(f: TxFilters) {
  const where = conditions(f);
  const [summary] = await db
    .select({
      count: sql`COUNT(*)`.mapWith(Number),
      revenue: sql`COALESCE(SUM(CASE WHEN ${sales.status} = 'lunas' THEN ${sales.total} ELSE 0 END), 0)`.mapWith(Number),
      voided: sql`COALESCE(SUM(${sales.status} = 'batal'), 0)`.mapWith(Number),
    })
    .from(sales)
    .where(where);

  const pageCount = Math.max(1, Math.ceil(summary.count / PAGE_SIZE));
  const page = Math.min(f.page, pageCount);

  const rows =
    summary.count === 0
      ? []
      : await db
          .select({
            id: sales.id,
            invoiceNo: sales.invoiceNo,
            createdAt: sales.createdAt,
            cashier: users.name,
            customerName: sales.customerName,
            orderType: sales.orderType,
            items: sql`(SELECT COALESCE(SUM(${saleItems.qty}), 0) FROM ${saleItems} WHERE ${saleItems.saleId} = ${sales.id})`.mapWith(Number),
            paymentMethod: sales.paymentMethod,
            total: sales.total,
            status: sales.status,
          })
          .from(sales)
          .innerJoin(users, eq(users.id, sales.userId))
          .where(where)
          .orderBy(desc(sales.createdAt), desc(sales.id))
          .limit(PAGE_SIZE)
          .offset((page - 1) * PAGE_SIZE);

  return { summary, rows, page, pageCount };
}

/** Siapa yang membatalkan dan stok apa yang kembali; Receipt dari lib/sales tidak memuat keduanya. */
export async function loadVoidDetails(saleId: number) {
  const [[sale], returned] = await Promise.all([
    db
      .select({ voidedBy: users.name })
      .from(sales)
      .leftJoin(users, eq(users.id, sales.voidedBy))
      .where(eq(sales.id, saleId))
      .limit(1),
    db
      .select({ name: products.name, qty: stockMovements.qty })
      .from(stockMovements)
      .innerJoin(products, eq(products.id, stockMovements.productId))
      .where(and(eq(stockMovements.saleId, saleId), eq(stockMovements.type, "batal"))),
  ]);
  return { voidedBy: sale?.voidedBy ?? null, returned };
}
