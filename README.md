# Laris

Aplikasi kasir (point of sale) berbasis web untuk toko kecil. Data contohnya sebuah kedai kopi specialty yang
roasting beans-nya sendiri: kasir menjual minuman, beans, makanan dan alat brewing; stok berkurang saat terjual dan
bertambah dari barang masuk atau hasil roasting; pemilik melihat omzet harian di dashboard.

Demo: <https://laris.mrramdn.com>

> Laris adalah aplikasi tugas kuliah untuk mencatat penjualan dan stok. Tidak ada payment gateway: pembayaran tunai,
> QRIS dan debit hanya dicatat sebagai metode bayar, uangnya diterima di luar aplikasi.

| Peran | Username | Password | Akses |
| --- | --- | --- | --- |
| Admin | `admin` | `laris123` | semua menu |
| Kasir | `kasir` | `laris123` | Kasir dan Transaksi |

Dua akun itu juga tertulis di halaman masuk; ketuk salah satunya untuk langsung masuk.

## Fitur

| Menu | Untuk | Isi |
| --- | --- | --- |
| Kasir | admin, kasir | Cari produk (nama, SKU, asal beans), filter kategori, keranjang dengan catatan per item, diskon, jenis pesanan, bayar tunai (dengan kembalian), QRIS atau debit, struk yang bisa dicetak |
| Transaksi | admin, kasir | Riwayat dengan filter tanggal, status, metode dan nomor invoice; detail dan cetak ulang struk; pembatalan oleh admin, yang mengembalikan stok |
| Dashboard | admin | Pendapatan hari ini dibanding kemarin, grafik 14 hari, produk terlaris, metode bayar, jam ramai, stok menipis |
| Produk | admin | Katalog dan kategori; produk beans punya asal, proses, roast level, tasting notes dan berat kantong |
| Stok | admin | Barang masuk, barang keluar dan stok opname, dengan riwayat mutasi setiap perubahan |
| Beans | admin | Catatan batch roasting: berat green beans dan roasted beans, weight loss, kantong yang dihasilkan langsung menjadi stok |
| Pengguna | admin | Tambah akun, ubah peran, reset password, nonaktifkan |

Aturan yang dijaga di server, bukan hanya di tampilan:

- Harga dan nama barang pada penjualan diambil dari database, bukan dari browser.
- Stok hanya berubah lewat satu fungsi (`src/lib/inventory.ts`) yang mengunci baris produk, menolak stok minus, dan
  menulis catatan mutasinya dalam transaksi database yang sama. Dua kasir tidak bisa menjual barang terakhir bersamaan.
- Halaman dan aksi admin memeriksa peran di server. Admin terakhir tidak bisa dinonaktifkan atau diturunkan perannya.
- Password disimpan sebagai hash scrypt; sesi berupa token acak di cookie `HttpOnly`, yang disimpan sebagai hash
  SHA-256 di tabel `sessions`.

## Teknologi

- Next.js 16 (App Router, Server Components, Server Actions) dengan React 19 dan TypeScript: satu aplikasi untuk
  tampilan dan logika server, tanpa API terpisah.
- MySQL 8.4 dengan Drizzle ORM; skema di `src/db/schema.ts`, migrasi SQL di `drizzle/`.
- Tailwind CSS 4; token desain (warna, radius, bayangan) di `src/app/globals.css`.
- Docker: image aplikasi dari `Dockerfile`, dijalankan bersama MySQL dengan Docker Compose di sebuah server cloud
  (Oracle Cloud, Ubuntu, arm64) di belakang nginx dan Cloudflare.

## Menjalankan di laptop

Perlu Node.js 22 atau lebih baru, pnpm, dan Docker.

```sh
pnpm install
docker compose up -d db      # MySQL di 127.0.0.1:3307
pnpm db:migrate              # membuat tabel; mengisi data contoh kalau SEED_ON_EMPTY=true
pnpm db:seed                 # mengisi data contoh ke database yang masih kosong
pnpm dev                     # http://localhost:3000
```

Tanpa Node.js, seluruhnya di Docker (aplikasi mengisi sendiri database yang kosong):

```sh
docker compose --profile app up -d --build    # http://localhost:3000
```

Perintah lain:

| Perintah | Guna |
| --- | --- |
| `pnpm db:seed --reset` | mengosongkan semua tabel lalu mengisi ulang data contoh |
| `pnpm db:generate` | membuat berkas migrasi baru setelah `schema.ts` diubah |
| `pnpm typecheck`, `pnpm lint` | pemeriksaan tipe dan gaya kode |
| `pnpm build` | build produksi |

Variabel lingkungan ada di `.env.example`.

## Data contoh

`scripts/seed-data.ts` mengisi 2 akun, 6 kategori, 32 produk, 8 batch roasting dan 14 hari riwayat penjualan (sekitar
500 transaksi sampai jam saat seed dijalankan), lengkap dengan mutasi stoknya. Riwayat dibuat dengan bilangan acak
berbenih tetap, sehingga angka di dashboard masuk akal dan bisa diulang.

**Mode demo.** Supaya dashboard "hari ini" tidak kosong beberapa hari setelah seed, server menambah penjualan contoh
mengikuti jam (15 detik setelah mulai, lalu tiap 10 menit; `src/lib/demo.ts`). Hari yang terlewat ikut diisi, paling
jauh 13 hari ke belakang. Tidak ada yang dihapus: sesi login dan transaksi yang dibuat lewat kasir tetap ada, dan hanya
minuman tanpa pelacakan stok yang dijual sehingga stok tidak berubah. Aktif bila `DEMO_TOPUP=true`; bila variabel itu
tidak diisi, mengikuti `SEED_ON_EMPTY`. Isi `DEMO_TOPUP=false` untuk pemakaian sungguhan.

## Susunan kode

```
src/app/(auth)/login      halaman masuk dan aksi login/logout
src/app/(app)/kasir       layar kasir, keranjang, pembayaran
src/app/(app)/transaksi   riwayat, detail, pembatalan
src/app/(app)/dashboard   ringkasan dan grafik (agregasi di SQL)
src/app/(app)/produk      katalog dan kategori
src/app/(app)/stok        penyesuaian stok dan riwayat mutasi
src/app/(app)/beans     batch roasting
src/app/(app)/pengguna    akun dan peran
src/lib                   auth, penjualan, stok, format angka dan tanggal (WIB)
src/db                    skema Drizzle dan koneksi
src/components            komponen bersama (tombol, kartu, tabel, dialog, struk)
scripts                   migrasi dan data contoh
docs                      abstraksi, diagram dan materi presentasi
```

## Dokumen

- `docs/laris-laporan.pdf`: laporan lengkap 25 halaman (analisis kebutuhan, use case dan skenario, activity diagram, ER
  diagram dan kamus data, arsitektur, prototipe, pengujian, panduan demo); sumbernya `docs/laporan.html`.
- `docs/laris-presentasi.pdf`: materi presentasi (abstraksi, use case, activity diagram, ER diagram, arsitektur,
  prototipe).
- `docs/presentasi.html`: sumber materi presentasi; buka di browser lalu cetak ke PDF untuk membuatnya ulang.
- `docs/abstraksi.md`: abstraksi dan kata kunci.

## Deploy

Image dibangun dari `Dockerfile` (Next.js `output: "standalone"`). Saat kontainer menyala, `dist/migrate.mjs`
menerapkan migrasi, mengisi data contoh bila database kosong (`SEED_ON_EMPTY=true`), lalu server dijalankan.
Pemeriksaan kesehatan: `GET /api/health` menjawab `{"status":"ok"}` hanya kalau database menjawab.

Di server, aplikasi dan MySQL berjalan sebagai satu stack Compose: aplikasi hanya mendengarkan di `127.0.0.1`, dan
database berada di jaringan internal tanpa port keluar. nginx meneruskan `laris.mrramdn.com` ke aplikasi dan membatasi
percobaan masuk; Cloudflare berada di depannya untuk TLS dan DNS.

Mengembalikan data contoh sebelum demo:

```sh
docker compose exec web node dist/seed.mjs --reset
```
