/**
 *   pnpm db:seed            mengisi database yang masih kosong
 *   pnpm db:seed --reset    mengosongkan semua tabel lalu mengisinya lagi (untuk mengulang demo)
 */
import { drizzle } from "drizzle-orm/mysql2";
import { createPool } from "../src/db/connect";
import * as schema from "../src/db/schema";
import { DEMO_ACCOUNTS, isEmpty, reset, seed } from "./seed-data";

async function main() {
  const pool = createPool(undefined, 2);
  const db = drizzle(pool, { schema, mode: "default" });
  try {
    if (process.argv.includes("--reset")) {
      await reset(db);
    } else if (!(await isEmpty(db))) {
      console.log("Database sudah berisi; tidak ada yang diubah. Pakai --reset untuk mengulang dari awal.");
      return;
    }
    const result = await seed(db);
    console.log(`Data contoh masuk: ${result.products} produk, ${result.sales} transaksi, ${result.roasts} batch roasting.`);
    for (const a of DEMO_ACCOUNTS) console.log(`  ${a.role.padEnd(5)}  ${a.username} / ${a.password}`);
  } finally {
    await pool.end();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
