import "server-only";
import { and, asc, desc, eq, gte, lt, lte, sql, type SQL } from "drizzle-orm";
import { db } from "@/db";
import { products, saleItems, sales, users } from "@/db/schema";
import { addDays, jakartaDateKey, jakartaStartOfDay } from "@/lib/format";

/** Jendela waktu [from, to) dalam UTC. */
type Window = { from: Date; to: Date };

export type Totals = { revenue: number; count: number; items: number };

const lunas = eq(sales.status, "lunas");
const within = (w: Window) => and(gte(sales.createdAt, w.from), lt(sales.createdAt, w.to));
const inWindow = (w: Window) => sql`(${sales.createdAt} >= ${w.from} AND ${sales.createdAt} < ${w.to})`;

// created_at disimpan UTC; dikelompokkan menurut jam dinding WIB. Offset angka tidak butuh tabel zona waktu MySQL.
const wibCreatedAt = sql`CONVERT_TZ(${sales.createdAt}, '+00:00', '+07:00')`;

/** Pendapatan, jumlah transaksi dan item terjual untuk dua jendela sekaligus. */
async function compareTotals(a: Window, b: Window): Promise<[Totals, Totals]> {
  const sumIf = (w: Window, expr: SQL) => sql`COALESCE(SUM(CASE WHEN ${inWindow(w)} THEN ${expr} ELSE 0 END), 0)`.mapWith(Number);
  const either = sql`(${inWindow(a)} OR ${inWindow(b)})`;

  const [[money], [qty]] = await Promise.all([
    db
      .select({
        revenueA: sumIf(a, sql`${sales.total}`),
        countA: sumIf(a, sql`1`),
        revenueB: sumIf(b, sql`${sales.total}`),
        countB: sumIf(b, sql`1`),
      })
      .from(sales)
      .where(and(lunas, either)),
    db
      .select({ itemsA: sumIf(a, sql`${saleItems.qty}`), itemsB: sumIf(b, sql`${saleItems.qty}`) })
      .from(saleItems)
      .innerJoin(sales, eq(sales.id, saleItems.saleId))
      .where(and(lunas, either)),
  ]);
  return [
    { revenue: money.revenueA, count: money.countA, items: qty.itemsA },
    { revenue: money.revenueB, count: money.countB, items: qty.itemsB },
  ];
}

export type DayPoint = { key: string; revenue: number; count: number };
export type HourPoint = { hour: number; count: number };

export async function loadDashboard() {
  const now = new Date();
  const todayKey = jakartaDateKey(now);
  const todayStart = jakartaStartOfDay(todayKey);
  const tomorrowStart = jakartaStartOfDay(addDays(todayKey, 1));
  const ydayStart = jakartaStartOfDay(addDays(todayKey, -1));
  // WIB tidak punya DST, jadi "jam yang sama kemarin" cukup dikurangi 24 jam.
  const ydaySameTime = new Date(now.getTime() - 86_400_000);
  const chartStart = jakartaStartOfDay(addDays(todayKey, -13));
  const weekStart = jakartaStartOfDay(addDays(todayKey, -6));

  const today: Window = { from: todayStart, to: tomorrowStart };
  const yesterday: Window = { from: ydayStart, to: ydaySameTime };
  const week: Window = { from: weekStart, to: tomorrowStart };

  const day = sql<string>`DATE_FORMAT(${wibCreatedAt}, '%Y-%m-%d')`;
  const hour = sql`HOUR(${wibCreatedAt})`.mapWith(Number);

  const [[todayTotals, ydayTotals], dayRows, topProducts, methods, hourRows, lowStock, latest] = await Promise.all([
    compareTotals(today, yesterday),

    db
      .select({ key: day, revenue: sql`SUM(${sales.total})`.mapWith(Number), count: sql`COUNT(*)`.mapWith(Number) })
      .from(sales)
      .where(and(lunas, within({ from: chartStart, to: tomorrowStart })))
      .groupBy(day),

    db
      .select({
        id: products.id,
        name: products.name,
        qty: sql`SUM(${saleItems.qty})`.mapWith(Number),
        revenue: sql`SUM(${saleItems.subtotal})`.mapWith(Number),
      })
      .from(saleItems)
      .innerJoin(sales, eq(sales.id, saleItems.saleId))
      .innerJoin(products, eq(products.id, saleItems.productId))
      .where(and(lunas, within(week)))
      .groupBy(products.id)
      .orderBy(desc(sql`SUM(${saleItems.qty})`), desc(sql`SUM(${saleItems.subtotal})`))
      .limit(5),

    db
      .select({ method: sales.paymentMethod, revenue: sql`SUM(${sales.total})`.mapWith(Number), count: sql`COUNT(*)`.mapWith(Number) })
      .from(sales)
      .where(and(lunas, within(week)))
      .groupBy(sales.paymentMethod),

    db
      .select({ hour, count: sql`COUNT(*)`.mapWith(Number) })
      .from(sales)
      .where(and(lunas, within(week)))
      .groupBy(sql`HOUR(${wibCreatedAt})`),

    db
      .select({ id: products.id, sku: products.sku, name: products.name, stock: products.stock, lowStockAt: products.lowStockAt })
      .from(products)
      .where(and(eq(products.trackStock, true), eq(products.active, true), lte(products.stock, products.lowStockAt)))
      .orderBy(asc(products.stock), asc(products.name)),

    db
      .select({
        id: sales.id,
        invoiceNo: sales.invoiceNo,
        createdAt: sales.createdAt,
        total: sales.total,
        paymentMethod: sales.paymentMethod,
        status: sales.status,
        customerName: sales.customerName,
        cashier: users.name,
      })
      .from(sales)
      .innerJoin(users, eq(users.id, sales.userId))
      .orderBy(desc(sales.createdAt), desc(sales.id))
      .limit(6),
  ]);

  // Hari tanpa penjualan tetap tampil sebagai batang nol.
  const byDay = new Map(dayRows.map((r) => [r.key, r]));
  const days: DayPoint[] = Array.from({ length: 14 }, (_, i) => {
    const key = addDays(todayKey, i - 13);
    const row = byDay.get(key);
    return { key, revenue: row?.revenue ?? 0, count: row?.count ?? 0 };
  });

  const byHour = new Map(hourRows.map((r) => [r.hour, r.count]));
  const firstHour = Math.min(7, ...hourRows.map((r) => r.hour));
  const lastHour = Math.max(21, ...hourRows.map((r) => r.hour));
  const hours: HourPoint[] = Array.from({ length: lastHour - firstHour + 1 }, (_, i) => ({
    hour: firstHour + i,
    count: byHour.get(firstHour + i) ?? 0,
  }));

  return { now, todayKey, today: todayTotals, yesterday: ydayTotals, days, topProducts, methods, hours, lowStock, latest };
}
