const TZ = "Asia/Jakarta";

const idr = new Intl.NumberFormat("id-ID");

/** 28000 -> "28.000" */
export const formatNumber = (n: number) => idr.format(n);

/** 28000 -> "Rp 28.000" */
export const formatRupiah = (n: number) => `Rp ${idr.format(n)}`;

/** 1250000 -> "1,25 jt", 28000 -> "28 rb": untuk sumbu grafik dan angka ringkas. */
export function formatCompact(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toLocaleString("id-ID", { maximumFractionDigits: 2 })} jt`;
  if (n >= 1_000) return `${(n / 1_000).toLocaleString("id-ID", { maximumFractionDigits: 1 })} rb`;
  return idr.format(n);
}

const dateFmt = new Intl.DateTimeFormat("id-ID", { timeZone: TZ, day: "numeric", month: "short", year: "numeric" });
const timeFmt = new Intl.DateTimeFormat("id-ID", { timeZone: TZ, hour: "2-digit", minute: "2-digit", hour12: false });
const dayFmt = new Intl.DateTimeFormat("id-ID", { timeZone: TZ, weekday: "short" });
const longDateFmt = new Intl.DateTimeFormat("id-ID", {
  timeZone: TZ,
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
});

/** "2 Des 2026" */
export const formatDate = (d: Date | string) => dateFmt.format(new Date(d));
/** "14.05" */
export const formatTime = (d: Date | string) => timeFmt.format(new Date(d));
/** "2 Des 2026, 14.05" */
export const formatDateTime = (d: Date | string) => `${formatDate(d)}, ${formatTime(d)}`;
/** "Sen" */
export const formatWeekday = (d: Date | string) => dayFmt.format(new Date(d));
/** "Rabu, 2 Desember 2026" */
export const formatLongDate = (d: Date | string) => longDateFmt.format(new Date(d));

/** Tanggal kalender di WIB sebagai "YYYY-MM-DD". */
export function jakartaDateKey(d: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(d);
}

/** Awal hari WIB (00.00) untuk "YYYY-MM-DD", sebagai Date UTC. WIB tetap UTC+7, tanpa DST. */
export function jakartaStartOfDay(dateKey: string = jakartaDateKey()): Date {
  return new Date(`${dateKey}T00:00:00+07:00`);
}

/** Geser tanggal kalender sebanyak n hari. */
export function addDays(dateKey: string, n: number): string {
  const d = new Date(`${dateKey}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

export const ROAST_LABEL = {
  light: "Light",
  medium: "Medium",
  "medium-dark": "Medium-dark",
  dark: "Dark",
} as const;

export const PAYMENT_LABEL = { tunai: "Tunai", qris: "QRIS", debit: "Debit" } as const;
export const ORDER_TYPE_LABEL = { dine_in: "Minum di tempat", takeaway: "Bawa pulang" } as const;
export const MOVEMENT_LABEL = {
  masuk: "Barang masuk",
  keluar: "Barang keluar",
  opname: "Stok opname",
  penjualan: "Penjualan",
  sangrai: "Hasil sangrai",
  batal: "Pembatalan",
} as const;
