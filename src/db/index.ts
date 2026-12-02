import "server-only";
import { drizzle } from "drizzle-orm/mysql2";
import type { Pool } from "mysql2/promise";
import { createPool } from "./connect";
import * as schema from "./schema";

// Satu pool per proses; di mode dev modul ini dimuat ulang, jadi pool disimpan di globalThis.
const globalForDb = globalThis as unknown as { larisPool?: Pool };

const pool = globalForDb.larisPool ?? createPool();

if (process.env.NODE_ENV !== "production") globalForDb.larisPool = pool;

export const db = drizzle(pool, { schema, mode: "default" });
export type Db = typeof db;
export type Tx = Parameters<Parameters<Db["transaction"]>[0]>[0];
export { schema };
