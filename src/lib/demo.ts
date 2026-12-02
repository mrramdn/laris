import "server-only";
import { and, desc, eq } from "drizzle-orm";
import { db, schema } from "@/db";

/*
  Mode demo: menambah penjualan contoh mengikuti jam, supaya dashboard "hari ini" selalu terisi tanpa
  mengosongkan database. Hanya minuman yang tidak dilacak stoknya yang dijual, jadi stok tidak pernah habis
  dan tidak ada mutasi stok yang perlu ditulis.
*/

const CUSTOMERS = ["Dimas", "Sari", "Yoga", "Ayu", "Bima", "Tasya", "Rama", "Indah", "Fajar", "Gita", "Hana", "Ilham"];
const NOTES = ["Es", "Panas", "Less sugar", "Oat milk", "Tanpa gula", "Extra shot"];
const MAX_DAYS_BACK = 13;

function prng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const jakartaKey = (d: Date) => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(d);
const atJakarta = (key: string, minutes: number) => new Date(new Date(`${key}T00:00:00+07:00`).getTime() + minutes * 60_000);
function shiftKey(key: string, days: number) {
  const d = new Date(`${key}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** Jam-jam penjualan satu hari. Benihnya tanggal itu sendiri, jadi rencana sebuah hari selalu sama. */
function planDay(key: string) {
  const rand = prng(Number(key.replaceAll("-", "")));
  const weekday = new Date(`${key}T12:00:00+07:00`).getUTCDay();
  const count = Math.round((weekday === 0 || weekday === 6 ? 38 : 28) + rand() * 8);
  const times: number[] = [];
  for (let i = 0; i < count; i++) {
    // Buka 07.30 sampai 21.30; dua puncak: pagi dan sore.
    const peak = rand() < 0.5 ? 9 * 60 + 30 : 16 * 60;
    const minute = Math.round(peak + (rand() + rand() + rand() - 1.5) * 260);
    times.push(Math.min(21 * 60 + 25, Math.max(7 * 60 + 35, minute)));
  }
  return { times: [...new Set(times)].sort((a, b) => a - b), rand };
}

/** Mengisi penjualan contoh dari penjualan terakhir sampai saat ini. Mengembalikan jumlah yang ditambahkan. */
export async function topUpDemoSales(now: Date = new Date()): Promise<number> {
  const [last] = await db.select({ at: schema.sales.createdAt }).from(schema.sales).orderBy(desc(schema.sales.createdAt)).limit(1);
  // Database tanpa penjualan sama sekali bukan data contoh; biarkan.
  if (!last) return 0;

  const drinks = await db
    .select({ id: schema.products.id, name: schema.products.name, price: schema.products.price })
    .from(schema.products)
    .where(and(eq(schema.products.active, true), eq(schema.products.trackStock, false)));
  const cashiers = await db.select({ id: schema.users.id }).from(schema.users).where(eq(schema.users.active, true));
  if (drinks.length === 0 || cashiers.length === 0) return 0;

  const todayKey = jakartaKey(now);
  const firstKey = shiftKey(todayKey, -MAX_DAYS_BACK);
  let added = 0;

  for (let key = jakartaKey(last.at) < firstKey ? firstKey : jakartaKey(last.at); key <= todayKey; key = shiftKey(key, 1)) {
    const { times, rand } = planDay(key);
    const pick = <T>(list: T[]) => list[Math.floor(rand() * list.length)];
    for (const minute of times) {
      const at = atJakarta(key, minute);
      // Angka acak tetap diambil untuk jam yang dilewati, supaya isi tiap penjualan tidak bergantung pada kapan fungsi ini jalan.
      const lineCount = rand() < 0.55 ? 1 : rand() < 0.75 ? 2 : 3;
      const lines = new Map<number, { name: string; price: number; qty: number; note: string | null }>();
      for (let i = 0; i < lineCount; i++) {
        const p = pick(drinks);
        const line = lines.get(p.id) ?? { name: p.name, price: p.price, qty: 0, note: rand() < 0.3 ? pick(NOTES) : null };
        line.qty += rand() < 0.85 ? 1 : 2;
        lines.set(p.id, line);
      }
      const r = rand();
      const paymentMethod = r < 0.56 ? ("qris" as const) : r < 0.86 ? ("tunai" as const) : ("debit" as const);
      const customerName = rand() < 0.45 ? pick(CUSTOMERS) : null;
      const orderType = rand() < 0.62 ? ("dine_in" as const) : ("takeaway" as const);
      const userId = pick(cashiers).id;
      if (at <= last.at || at > now) continue;

      const subtotal = [...lines.values()].reduce((s, l) => s + l.price * l.qty, 0);
      const paid = paymentMethod === "tunai" ? Math.ceil(subtotal / 50000) * 50000 : subtotal;
      await db.transaction(async (tx) => {
        const [{ id }] = await tx
          .insert(schema.sales)
          .values({ userId, customerName, orderType, subtotal, discount: 0, total: subtotal, paymentMethod, paid, changeDue: paid - subtotal, status: "lunas", createdAt: at })
          .$returningId();
        await tx.insert(schema.saleItems).values([...lines].map(([productId, l]) => ({ saleId: id, productId, name: l.name, price: l.price, qty: l.qty, note: l.note, subtotal: l.price * l.qty })));
        await tx
          .update(schema.sales)
          .set({ invoiceNo: `LRS-${key.slice(2).replaceAll("-", "")}-${String(id).padStart(4, "0")}` })
          .where(eq(schema.sales.id, id));
      });
      added++;
    }
  }
  return added;
}
