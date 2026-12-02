import mysql from "mysql2/promise";

export const DEFAULT_DATABASE_URL = "mysql://laris:laris-dev@127.0.0.1:3307/laris";

/**
 * Pool MySQL yang dipakai aplikasi dan skrip. Setiap koneksi memakai zona waktu sesi UTC, sama dengan
 * `timezone: "Z"` di mysql2: tanpa ini NOW() dan kolom TIMESTAMP mengikuti zona waktu server database,
 * dan waktu yang dibaca kembali bergeser.
 *
 * `allowPublicKeyRetrieval`: MySQL 8.4 memakai caching_sha2_password, dan login pertama tanpa TLS meminta kunci
 * publik server. Aman di sini karena database hanya terjangkau lewat jaringan internal Docker atau 127.0.0.1.
 */
export function createPool(url: string = process.env.DATABASE_URL ?? DEFAULT_DATABASE_URL, connectionLimit = 8) {
  const pool = mysql.createPool({ uri: url, connectionLimit, timezone: "Z", allowPublicKeyRetrieval: true });
  pool.pool.on("connection", (connection) => {
    connection.query("SET time_zone = '+00:00'");
  });
  return pool;
}
