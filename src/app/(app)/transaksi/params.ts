// Filter daftar transaksi di URL. Modul ini murni (tanpa database) supaya bisa dipakai di server dan di browser.
import { addDays } from "@/lib/format";

export const STATUSES = ["lunas", "batal"] as const;
export const METHODS = ["tunai", "qris", "debit"] as const;
export type Status = (typeof STATUSES)[number];
export type Method = (typeof METHODS)[number];

export type TxFilters = {
  /** Tanggal WIB "YYYY-MM-DD", inklusif. */
  from: string;
  to: string;
  status: Status | null;
  method: Method | null;
  /** Potongan nomor invoice. Kalau diisi, rentang tanggal diabaikan. */
  q: string;
  page: number;
};

export const PAGE_SIZE = 25;

export const PRESETS = [
  { id: "today", label: "Hari ini", range: (t: string) => [t, t] },
  { id: "yesterday", label: "Kemarin", range: (t: string) => [addDays(t, -1), addDays(t, -1)] },
  { id: "7d", label: "7 hari", range: (t: string) => [addDays(t, -6), t] },
  { id: "30d", label: "30 hari", range: (t: string) => [addDays(t, -29), t] },
] as const;

type Raw = Record<string, string | string[] | undefined>;
const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

export function isDateKey(v: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v)) return false;
  const d = new Date(`${v}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === v;
}

export function parseFilters(raw: Raw, todayKey: string): TxFilters {
  const dari = first(raw.dari);
  const sampai = first(raw.sampai);
  let from = isDateKey(dari) ? dari : isDateKey(sampai) ? sampai : todayKey;
  let to = isDateKey(sampai) ? sampai : from;
  if (from > to) [from, to] = [to, from];

  const status = first(raw.status);
  const method = first(raw.metode);
  const page = Number.parseInt(first(raw.hal), 10);
  return {
    from,
    to,
    status: (STATUSES as readonly string[]).includes(status) ? (status as Status) : null,
    method: (METHODS as readonly string[]).includes(method) ? (method as Method) : null,
    q: first(raw.q).trim().slice(0, 40),
    page: Number.isInteger(page) && page > 0 ? page : 1,
  };
}

/** URL daftar transaksi untuk filter tertentu; nilai bawaan tidak ditulis supaya URL tetap pendek. */
export function filtersHref(f: TxFilters, todayKey: string): string {
  const p = new URLSearchParams();
  if (!(f.from === todayKey && f.to === todayKey)) {
    p.set("dari", f.from);
    if (f.to !== f.from) p.set("sampai", f.to);
  }
  if (f.status) p.set("status", f.status);
  if (f.method) p.set("metode", f.method);
  if (f.q) p.set("q", f.q);
  if (f.page > 1) p.set("hal", String(f.page));
  const qs = p.toString();
  return qs ? `/transaksi?${qs}` : "/transaksi";
}

export function activePreset(f: TxFilters, todayKey: string): string | null {
  const found = PRESETS.find((p) => {
    const [from, to] = p.range(todayKey);
    return from === f.from && to === f.to;
  });
  return found?.id ?? null;
}
