/**
 * Data contoh: toko kopi specialty dengan dua akun, katalog, batch sangrai dan 14 hari riwayat penjualan.
 * Riwayat dibuat dengan bilangan acak berbenih tetap, jadi hasilnya sama setiap kali untuk tanggal yang sama.
 * Dipakai oleh scripts/seed.ts (CLI) dan scripts/migrate.ts (database kosong saat server pertama kali menyala).
 */
import { sql } from "drizzle-orm";
import type { MySql2Database } from "drizzle-orm/mysql2";
import * as schema from "../src/db/schema";
import { hashPassword } from "../src/lib/password";

type Db = MySql2Database<typeof schema>;
type Roast = schema.RoastLevel;

export const DEMO_ACCOUNTS = [
  { name: "Rifki Ramdani", username: "admin", password: "laris123", role: "admin" as const },
  { name: "Nadia Putri", username: "kasir", password: "laris123", role: "kasir" as const },
];

const CATEGORIES = [
  { name: "Espresso", kind: "minuman" as const },
  { name: "Manual Brew", kind: "minuman" as const },
  { name: "Non-kopi", kind: "minuman" as const },
  { name: "Biji Kopi", kind: "biji" as const },
  { name: "Makanan", kind: "lainnya" as const },
  { name: "Alat & Merch", kind: "lainnya" as const },
];

type SeedProduct = {
  sku: string;
  name: string;
  category: string;
  price: number;
  /** Stok akhir yang diinginkan setelah riwayat penjualan; undefined berarti stok tidak dilacak. */
  stock?: number;
  lowStockAt?: number;
  description?: string;
  origin?: string;
  process?: string;
  roastLevel?: Roast;
  tastingNotes?: string;
  weightGram?: number;
  /** Seberapa sering terjual dibanding produk lain. */
  weight: number;
};

const PRODUCTS: SeedProduct[] = [
  { sku: "ESP-001", name: "Espresso", category: "Espresso", price: 22000, description: "Double shot, house blend", weight: 4 },
  { sku: "ESP-002", name: "Americano", category: "Espresso", price: 25000, description: "Panas atau es", weight: 10 },
  { sku: "ESP-003", name: "Cappuccino", category: "Espresso", price: 30000, weight: 9 },
  { sku: "ESP-004", name: "Caffè Latte", category: "Espresso", price: 30000, description: "Panas atau es", weight: 12 },
  { sku: "ESP-005", name: "Flat White", category: "Espresso", price: 32000, weight: 6 },
  { sku: "ESP-006", name: "Piccolo", category: "Espresso", price: 28000, weight: 3 },
  { sku: "ESP-007", name: "Es Kopi Susu Aren", category: "Espresso", price: 26000, description: "Gula aren asli", weight: 16 },
  { sku: "ESP-008", name: "Mocha", category: "Espresso", price: 34000, weight: 4 },

  { sku: "MBR-001", name: "V60 Gayo Atu Lintang", category: "Manual Brew", price: 35000, origin: "Aceh Tengah", process: "Washed", tastingNotes: "Jeruk, teh hitam, gula merah", weight: 6 },
  { sku: "MBR-002", name: "V60 Kintamani", category: "Manual Brew", price: 35000, origin: "Bali", process: "Natural", tastingNotes: "Stroberi, cokelat, karamel", weight: 5 },
  { sku: "MBR-003", name: "V60 Flores Bajawa", category: "Manual Brew", price: 38000, origin: "Flores", process: "Honey", tastingNotes: "Aprikot, madu, kayu manis", weight: 4 },
  { sku: "MBR-004", name: "Japanese Iced Coffee", category: "Manual Brew", price: 36000, description: "Seduh langsung di atas es", weight: 5 },
  { sku: "MBR-005", name: "Cold Brew", category: "Manual Brew", price: 30000, description: "Rendam 16 jam", weight: 6 },
  { sku: "MBR-006", name: "AeroPress", category: "Manual Brew", price: 35000, description: "Biji pilihan barista", weight: 2 },

  { sku: "NON-001", name: "Matcha Latte", category: "Non-kopi", price: 32000, weight: 6 },
  { sku: "NON-002", name: "Cokelat", category: "Non-kopi", price: 30000, description: "Panas atau es", weight: 4 },
  { sku: "NON-003", name: "Teh Melati", category: "Non-kopi", price: 20000, weight: 3 },
  { sku: "NON-004", name: "Air Mineral", category: "Non-kopi", price: 8000, stock: 46, lowStockAt: 12, weight: 5 },

  { sku: "BJI-001", name: "Gayo Atu Lintang", category: "Biji Kopi", price: 125000, stock: 14, lowStockAt: 6, origin: "Aceh Tengah · 1.500 mdpl", process: "Washed", roastLevel: "light", tastingNotes: "Jeruk, teh hitam, gula merah", weightGram: 200, weight: 1.6 },
  { sku: "BJI-002", name: "Kintamani Natural", category: "Biji Kopi", price: 120000, stock: 9, lowStockAt: 6, origin: "Bali · 1.300 mdpl", process: "Natural", roastLevel: "medium", tastingNotes: "Stroberi, cokelat, karamel", weightGram: 200, weight: 1.3 },
  { sku: "BJI-003", name: "Flores Bajawa", category: "Biji Kopi", price: 130000, stock: 4, lowStockAt: 6, origin: "Flores · 1.400 mdpl", process: "Honey", roastLevel: "medium", tastingNotes: "Aprikot, madu, kayu manis", weightGram: 200, weight: 1.1 },
  { sku: "BJI-004", name: "Java Preanger Puntang", category: "Biji Kopi", price: 145000, stock: 11, lowStockAt: 5, origin: "Jawa Barat · 1.450 mdpl", process: "Washed", roastLevel: "light", tastingNotes: "Melati, apel, madu", weightGram: 200, weight: 1 },
  { sku: "BJI-005", name: "Toraja Sapan", category: "Biji Kopi", price: 135000, stock: 7, lowStockAt: 5, origin: "Sulawesi Selatan · 1.600 mdpl", process: "Washed", roastLevel: "medium-dark", tastingNotes: "Cokelat hitam, rempah, tembakau", weightGram: 200, weight: 0.8 },
  { sku: "BJI-006", name: "House Blend Espresso", category: "Biji Kopi", price: 95000, stock: 18, lowStockAt: 8, origin: "Gayo + Toraja", process: "Washed", roastLevel: "dark", tastingNotes: "Cokelat, kacang, karamel", weightGram: 250, weight: 1.8 },

  { sku: "MKN-001", name: "Croissant Butter", category: "Makanan", price: 24000, stock: 8, lowStockAt: 6, weight: 6 },
  { sku: "MKN-002", name: "Banana Bread", category: "Makanan", price: 20000, stock: 10, lowStockAt: 5, weight: 4 },
  { sku: "MKN-003", name: "Cookies Cokelat", category: "Makanan", price: 15000, stock: 21, lowStockAt: 8, weight: 5 },
  { sku: "MKN-004", name: "Basque Cheesecake", category: "Makanan", price: 32000, stock: 3, lowStockAt: 4, weight: 3 },

  { sku: "ALT-001", name: "Kertas Filter V60 02 (isi 40)", category: "Alat & Merch", price: 45000, stock: 15, lowStockAt: 5, weight: 0.7 },
  { sku: "ALT-002", name: "Dripper V60 02 Keramik", category: "Alat & Merch", price: 165000, stock: 5, lowStockAt: 2, weight: 0.2 },
  { sku: "ALT-003", name: "Tumbler 350 ml", category: "Alat & Merch", price: 185000, stock: 6, lowStockAt: 3, weight: 0.3 },
  { sku: "ALT-004", name: "Tote Bag", category: "Alat & Merch", price: 85000, stock: 12, lowStockAt: 4, weight: 0.4 },
];

// Batch sangrai per biji: [hari yang lalu, kg biji mentah, susut %]. Hasilnya dikemas per kantong.
const ROASTS: Record<string, Array<[number, number, number]>> = {
  "BJI-001": [[11, 6, 14], [3, 5, 13.5]],
  "BJI-002": [[9, 5, 15]],
  "BJI-003": [[10, 4, 15.5]],
  "BJI-004": [[6, 4, 13]],
  "BJI-005": [[8, 3, 17]],
  "BJI-006": [[12, 8, 18], [2, 6, 18.5]],
};

const GREEN_NAME: Record<string, string> = {
  "BJI-001": "Gayo Atu Lintang grade 1",
  "BJI-002": "Kintamani natural grade 1",
  "BJI-003": "Bajawa honey grade 1",
  "BJI-004": "Puntang washed grade 1",
  "BJI-005": "Toraja Sapan grade 1",
  "BJI-006": "Blend Gayo 60% + Toraja 40%",
};

const CUSTOMERS = ["Dimas", "Sari", "Yoga", "Ayu", "Bima", "Tasya", "Rama", "Indah", "Fajar", "Gita", "Hana", "Ilham"];
const NOTES = ["Es", "Panas", "Less sugar", "Oat milk", "Tanpa gula", "Extra shot"];

/** mulberry32: acak semu dengan benih tetap. */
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
const atJakarta = (key: string, minutes: number) =>
  new Date(new Date(`${key}T00:00:00+07:00`).getTime() + minutes * 60_000);
function shiftKey(key: string, days: number) {
  const d = new Date(`${key}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

async function insertChunked<T>(rows: T[], insert: (chunk: T[]) => Promise<unknown>, size = 400) {
  for (let i = 0; i < rows.length; i += size) await insert(rows.slice(i, i + size));
}

export async function isEmpty(db: Db): Promise<boolean> {
  const [row] = await db.select({ n: sql<number>`count(*)` }).from(schema.users);
  return Number(row.n) === 0;
}

export async function reset(db: Db) {
  await db.execute(sql`SET FOREIGN_KEY_CHECKS = 0`);
  for (const table of ["stock_movements", "sale_items", "sales", "roast_batches", "products", "categories", "sessions", "users"]) {
    await db.execute(sql.raw(`TRUNCATE TABLE \`${table}\``));
  }
  await db.execute(sql`SET FOREIGN_KEY_CHECKS = 1`);
}

export async function seed(db: Db, now: Date = new Date()) {
  const todayKey = jakartaKey(now);
  const rand = prng(20261202);
  const pick = <T>(list: T[]) => list[Math.floor(rand() * list.length)];

  // Akun
  for (const [i, a] of DEMO_ACCOUNTS.entries()) {
    await db.insert(schema.users).values({
      id: i + 1,
      name: a.name,
      username: a.username,
      passwordHash: await hashPassword(a.password),
      role: a.role,
    });
  }
  const ADMIN = 1;
  const KASIR = 2;

  // Kategori dan produk, dengan id tetap supaya riwayat bisa disisipkan sekaligus.
  await db.insert(schema.categories).values(CATEGORIES.map((c, i) => ({ id: i + 1, name: c.name, kind: c.kind, sort: i })));
  const categoryId = new Map(CATEGORIES.map((c, i) => [c.name, i + 1]));
  const productId = new Map(PRODUCTS.map((p, i) => [p.sku, i + 1]));

  // Penjualan: 13 hari ke belakang ditambah hari ini sampai saat ini.
  type SaleRow = typeof schema.sales.$inferInsert;
  type ItemRow = typeof schema.saleItems.$inferInsert;
  const sales: SaleRow[] = [];
  const items: ItemRow[] = [];
  const sold = new Map<string, Array<{ at: Date; qty: number; saleId: number }>>();
  const totalWeight = PRODUCTS.reduce((s, p) => s + p.weight, 0);
  const pickProduct = () => {
    let r = rand() * totalWeight;
    for (const p of PRODUCTS) {
      r -= p.weight;
      if (r <= 0) return p;
    }
    return PRODUCTS[0];
  };
  const nowMinutes = Math.floor((now.getTime() - atJakarta(todayKey, 0).getTime()) / 60_000);

  for (let back = 13; back >= 0; back--) {
    const key = shiftKey(todayKey, -back);
    const weekday = new Date(`${key}T12:00:00+07:00`).getUTCDay();
    const weekend = weekday === 0 || weekday === 6;
    // Tren naik pelan, akhir pekan lebih ramai.
    const count = Math.round((weekend ? 38 : 26) + (13 - back) * 0.5 + rand() * 8);
    const times: number[] = [];
    for (let i = 0; i < count; i++) {
      // Buka 07.30 sampai 21.30; dua puncak: pagi dan sore.
      const peak = rand() < 0.5 ? 9 * 60 + 30 : 16 * 60;
      const minute = Math.round(peak + (rand() + rand() + rand() - 1.5) * 260);
      times.push(Math.min(21 * 60 + 25, Math.max(7 * 60 + 35, minute)));
    }
    times.sort((a, b) => a - b);

    for (const minute of times) {
      if (back === 0 && minute >= nowMinutes - 3) break;
      const id = sales.length + 1;
      const at = atJakarta(key, minute);
      const lineCount = rand() < 0.5 ? 1 : rand() < 0.7 ? 2 : rand() < 0.8 ? 3 : 4;
      const lines = new Map<string, number>();
      for (let i = 0; i < lineCount; i++) {
        const p = pickProduct();
        lines.set(p.sku, (lines.get(p.sku) ?? 0) + (rand() < 0.85 ? 1 : 2));
      }
      let subtotal = 0;
      for (const [sku, qty] of lines) {
        const p = PRODUCTS.find((x) => x.sku === sku)!;
        const isDrink = p.category === "Espresso" || p.category === "Non-kopi";
        subtotal += p.price * qty;
        items.push({
          saleId: id,
          productId: productId.get(sku)!,
          name: p.name,
          price: p.price,
          qty,
          note: isDrink && rand() < 0.3 ? pick(NOTES) : null,
          subtotal: p.price * qty,
        });
        if (p.stock !== undefined) {
          if (!sold.has(sku)) sold.set(sku, []);
          sold.get(sku)!.push({ at, qty, saleId: id });
        }
      }
      const discount = rand() < 0.07 ? Math.min(subtotal, pick([5000, 10000])) : 0;
      const total = subtotal - discount;
      const r = rand();
      const paymentMethod = r < 0.56 ? ("qris" as const) : r < 0.86 ? ("tunai" as const) : ("debit" as const);
      const paid = paymentMethod === "tunai" ? Math.ceil(total / 50000) * 50000 : total;
      const batal = back > 0 && rand() < 0.015;
      sales.push({
        id,
        invoiceNo: `LRS-${key.slice(2).replaceAll("-", "")}-${String(id).padStart(4, "0")}`,
        userId: minute < 14 * 60 ? KASIR : rand() < 0.3 ? ADMIN : KASIR,
        customerName: rand() < 0.45 ? pick(CUSTOMERS) : null,
        orderType: rand() < 0.62 ? "dine_in" : "takeaway",
        subtotal,
        discount,
        total,
        paymentMethod,
        paid,
        changeDue: paid - total,
        status: batal ? "batal" : "lunas",
        voidReason: batal ? "Salah input pesanan" : null,
        voidedBy: batal ? ADMIN : null,
        voidedAt: batal ? new Date(at.getTime() + 4 * 60_000) : null,
        createdAt: at,
      });
    }
  }

  // Batch sangrai, lalu stok awal dihitung mundur supaya stok akhir sama dengan angka di PRODUCTS.
  type RoastRow = typeof schema.roastBatches.$inferInsert;
  const roasts: RoastRow[] = [];
  const roasted = new Map<string, Array<{ at: Date; qty: number; batchId: number; code: string }>>();
  for (const [sku, batches] of Object.entries(ROASTS)) {
    const p = PRODUCTS.find((x) => x.sku === sku)!;
    for (const [daysAgo, greenKg, lossPct] of batches) {
      const key = shiftKey(todayKey, -daysAgo);
      const greenWeightGram = greenKg * 1000;
      const roastedWeightGram = Math.round((greenWeightGram * (100 - lossPct)) / 100);
      const bagsProduced = Math.floor(roastedWeightGram / p.weightGram!);
      const id = roasts.length + 1;
      const code = `RB-${key.slice(2).replaceAll("-", "")}-${String(id).padStart(2, "0")}`;
      roasts.push({
        id,
        code,
        productId: productId.get(sku)!,
        greenBean: GREEN_NAME[sku],
        roastDate: key,
        roastLevel: p.roastLevel!,
        greenWeightGram,
        roastedWeightGram,
        bagsProduced,
        notes: lossPct > 17 ? "First crack 9.40, drop 12.10" : "First crack 8.50, drop 10.30",
        userId: ADMIN,
        createdAt: atJakarta(key, 6 * 60 + 40),
      });
      if (!roasted.has(sku)) roasted.set(sku, []);
      roasted.get(sku)!.push({ at: atJakarta(key, 6 * 60 + 40), qty: bagsProduced, batchId: id, code });
    }
  }

  type MoveRow = typeof schema.stockMovements.$inferInsert;
  const moves: MoveRow[] = [];
  const voided = new Set(sales.filter((s) => s.status === "batal").map((s) => s.id!));
  const openedAt = atJakarta(shiftKey(todayKey, -14), 7 * 60);
  const initialStock = new Map<string, number>();

  for (const p of PRODUCTS) {
    if (p.stock === undefined) continue;
    const events: Array<{ at: Date; qty: number; row: Omit<MoveRow, "stockAfter" | "productId" | "qty" | "createdAt"> }> = [];
    for (const s of sold.get(p.sku) ?? []) {
      events.push({ at: s.at, qty: -s.qty, row: { type: "penjualan", saleId: s.saleId, userId: KASIR } });
      if (voided.has(s.saleId)) {
        events.push({
          at: new Date(s.at.getTime() + 4 * 60_000),
          qty: s.qty,
          row: { type: "batal", saleId: s.saleId, userId: ADMIN, note: "Transaksi dibatalkan" },
        });
      }
    }
    for (const r of roasted.get(p.sku) ?? []) {
      events.push({ at: r.at, qty: r.qty, row: { type: "sangrai", roastBatchId: r.batchId, userId: ADMIN, note: `Batch ${r.code}` } });
    }
    events.sort((a, b) => a.at.getTime() - b.at.getTime());

    // Stok tidak boleh minus di tengah jalan: stok awal menutup titik terendah, sisanya ditambah lewat barang masuk.
    let running = 0;
    let lowest = 0;
    for (const e of events) {
      running += e.qty;
      lowest = Math.min(lowest, running);
    }
    const opening = Math.max(-lowest, p.stock - running, 0);
    initialStock.set(p.sku, opening + running);

    let stock = opening;
    moves.push({ productId: productId.get(p.sku)!, type: "masuk", qty: opening, stockAfter: stock, note: "Stok awal", userId: ADMIN, createdAt: openedAt });
    for (const e of events) {
      stock += e.qty;
      moves.push({ ...e.row, productId: productId.get(p.sku)!, qty: e.qty, stockAfter: stock, createdAt: e.at });
    }
  }

  await db.insert(schema.products).values(
    PRODUCTS.map((p, i) => ({
      id: i + 1,
      sku: p.sku,
      name: p.name,
      categoryId: categoryId.get(p.category)!,
      price: p.price,
      trackStock: p.stock !== undefined,
      stock: initialStock.get(p.sku) ?? 0,
      lowStockAt: p.lowStockAt ?? 5,
      description: p.description ?? null,
      origin: p.origin ?? null,
      process: p.process ?? null,
      roastLevel: p.roastLevel ?? null,
      tastingNotes: p.tastingNotes ?? null,
      weightGram: p.weightGram ?? null,
      createdAt: openedAt,
    })),
  );
  await insertChunked(sales, (c) => db.insert(schema.sales).values(c));
  await insertChunked(items, (c) => db.insert(schema.saleItems).values(c));
  await db.insert(schema.roastBatches).values(roasts);
  moves.sort((a, b) => a.createdAt!.getTime() - b.createdAt!.getTime());
  await insertChunked(moves, (c) => db.insert(schema.stockMovements).values(c));

  return { users: DEMO_ACCOUNTS.length, products: PRODUCTS.length, sales: sales.length, roasts: roasts.length };
}
