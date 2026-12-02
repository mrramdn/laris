import { cn } from "@/lib/cn";
import { formatCompact, formatDate, formatRupiah, formatWeekday } from "@/lib/format";
import type { DayPoint } from "./data";

/** Skala sumbu y yang enak dibaca: kelipatan 1, 2, 2,5 atau 5 kali pangkat sepuluh. */
function niceScale(max: number, ticks = 4): { top: number; step: number } {
  if (max <= 0) return { top: 400_000, step: 100_000 };
  const raw = max / ticks;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const norm = raw / mag;
  const step = (norm <= 1 ? 1 : norm <= 2 ? 2 : norm <= 2.5 ? 2.5 : norm <= 5 ? 5 : 10) * mag;
  return { top: Math.ceil(max / step) * step, step };
}

// Tanggal kalender "YYYY-MM-DD" dibaca sebagai siang WIB supaya label hari tidak bergeser.
const noonWib = (key: string) => new Date(`${key}T12:00:00+07:00`);

/** Batang pendapatan per hari. HTML biasa, tanpa pustaka grafik; nilai tiap batang muncul saat disorot atau difokus. */
export function RevenueChart({ days, todayKey }: { days: DayPoint[]; todayKey: string }) {
  const max = Math.max(...days.map((d) => d.revenue));
  const { top, step } = niceScale(max);
  const ticks = Array.from({ length: Math.round(top / step) + 1 }, (_, i) => i * step);

  return (
    <div className="px-5 pb-5">
      <div className="flex gap-2">
        {/* Sumbu y */}
        <div className="relative h-48 w-11 shrink-0 lg:h-72" aria-hidden>
          {ticks.map((t) => (
            <span
              key={t}
              className="num absolute right-0 translate-y-1/2 text-[11px] leading-none text-ink-3"
              style={{ bottom: `${(t / top) * 100}%` }}
            >
              {formatCompact(t)}
            </span>
          ))}
        </div>

        <div className="relative h-48 min-w-0 flex-1 lg:h-72">
          {ticks.map((t) => (
            <div
              key={t}
              aria-hidden
              className={cn("absolute inset-x-0 border-t", t === 0 ? "border-line-strong" : "border-dashed border-line")}
              style={{ bottom: `${(t / top) * 100}%` }}
            />
          ))}

          <ol aria-label="Pendapatan per hari, 14 hari terakhir" className="relative grid h-full grid-cols-14 items-end gap-1 sm:gap-2">
            {days.map((d, i) => {
              const isToday = d.key === todayKey;
              const pct = d.revenue > 0 ? Math.max((d.revenue / top) * 100, 1.5) : 0;
              const label = `${formatWeekday(noonWib(d.key))}, ${formatDate(noonWib(d.key))}${isToday ? " (hari ini)" : ""}`;
              const value = `${formatRupiah(d.revenue)} · ${d.count} transaksi`;
              // Tooltip di tepi kanan/kiri ditambatkan ke sisi batang supaya tidak keluar dari kartu.
              const align = i < 3 ? "left-0" : i > days.length - 4 ? "right-0" : "left-1/2 -translate-x-1/2";
              return (
                <li key={d.key} tabIndex={0} title={`${label}: ${value}`} className="group relative flex h-full items-end rounded-md focus:outline-none">
                  <span className="sr-only">
                    {label}: {value}
                  </span>
                  <div
                    aria-hidden
                    className={cn(
                      "relative w-full rounded-t-md transition-colors",
                      d.revenue === 0
                        ? "h-0.5 rounded-none bg-line-strong"
                        : isToday
                          ? "bg-accent group-hover:bg-accent-strong group-focus-visible:bg-accent-strong"
                          : "bg-line-strong group-hover:bg-ink-4 group-focus-visible:bg-ink-4",
                      "group-focus-visible:outline-2 group-focus-visible:outline-offset-2 group-focus-visible:outline-ink",
                    )}
                    style={d.revenue > 0 ? { height: `${pct}%` } : undefined}
                  >
                    <span
                      className={cn(
                        "pointer-events-none absolute bottom-full z-10 mb-2 hidden rounded-lg border border-line bg-surface px-2.5 py-1.5 text-left whitespace-nowrap text-ink shadow-pop group-hover:block group-focus-visible:block",
                        align,
                      )}
                    >
                      <span className="block text-[11px] text-ink-3">{label}</span>
                      <span className="num block text-[13px] font-semibold">{formatRupiah(d.revenue)}</span>
                      <span className="block text-[11px] text-ink-3">{d.count} transaksi</span>
                    </span>
                  </div>
                </li>
              );
            })}
          </ol>
        </div>
      </div>

      {/* Label hari di bawah, sejajar dengan batang */}
      <div className="mt-2 flex gap-2" aria-hidden>
        <div className="w-11 shrink-0" />
        <div className="grid min-w-0 flex-1 grid-cols-14 gap-1 sm:gap-2">
          {days.map((d) => {
            const isToday = d.key === todayKey;
            return (
              <div key={d.key} className="flex flex-col items-center gap-0.5 leading-none">
                <span
                  className={cn(
                    "num flex h-5 min-w-5 items-center justify-center rounded-full px-1 text-[11px]",
                    isToday ? "bg-accent font-semibold text-white" : "text-ink-2",
                  )}
                >
                  {Number(d.key.slice(8))}
                </span>
                <span className={cn("text-[10px]", isToday ? "font-medium text-ink" : "text-ink-3")}>
                  {formatWeekday(noonWib(d.key)).slice(0, 3)}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
