/**
 * Dijalankan sebelum server: menerapkan migrasi di ./drizzle, lalu mengisi data contoh
 * kalau SEED_ON_EMPTY=true dan belum ada satu akun pun. Menunggu database sampai 60 detik.
 */
import { drizzle } from "drizzle-orm/mysql2";
import { migrate } from "drizzle-orm/mysql2/migrator";
import { createPool } from "../src/db/connect";
import * as schema from "../src/db/schema";
import { isEmpty, seed } from "./seed-data";

async function connect() {
  for (let attempt = 1; ; attempt++) {
    const pool = createPool(undefined, 2);
    try {
      await pool.query("SELECT 1");
      return pool;
    } catch (err) {
      await pool.end().catch(() => {});
      if (attempt >= 30) throw err;
      await new Promise((r) => setTimeout(r, 2000));
    }
  }
}

async function main() {
  const pool = await connect();
  const db = drizzle(pool, { schema, mode: "default" });
  try {
    await migrate(db, { migrationsFolder: process.env.MIGRATIONS_DIR ?? "./drizzle" });
    console.log("Migrasi selesai.");
    if (process.env.SEED_ON_EMPTY === "true" && (await isEmpty(db))) {
      const result = await seed(db);
      console.log(`Data contoh masuk: ${result.products} produk, ${result.sales} transaksi.`);
    }
  } finally {
    await pool.end();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
