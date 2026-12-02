import type { ReactNode } from "react";
import Link from "next/link";
import { cn } from "@/lib/cn";

const track = "grid auto-cols-fr grid-flow-col gap-1 rounded-control bg-sunken p-1";
const item = "flex h-8 items-center justify-center gap-1.5 rounded-lg px-3 text-[13px] font-medium whitespace-nowrap transition-colors";
const itemOn = "bg-surface text-accent-ink shadow-[0_1px_2px_rgb(20_21_15/0.08)]";
const itemOff = "text-ink-3 hover:text-ink";

/** Pilihan tunggal dalam satu bilah, seperti pilihan jenis pesanan di kasir. */
export function Segmented<T extends string>({
  value,
  onChange,
  options,
  label,
  className,
}: {
  value: T;
  onChange: (v: T) => void;
  options: ReadonlyArray<{ value: T; label: ReactNode }>;
  label: string;
  className?: string;
}) {
  return (
    <div className={cn(track, className)} role="radiogroup" aria-label={label}>
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={value === o.value}
          onClick={() => onChange(o.value)}
          className={cn(item, value === o.value ? itemOn : itemOff)}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

/** Bentuk yang sama, tetapi tiap pilihan adalah tautan: untuk tab yang disimpan di URL. */
export function SegmentedNav({
  items,
  label,
  className,
}: {
  items: ReadonlyArray<{ href: string; label: ReactNode; active: boolean; count?: number }>;
  label: string;
  className?: string;
}) {
  return (
    <nav className={cn(track, "w-fit", className)} aria-label={label}>
      {items.map((i) => (
        <Link key={i.href} href={i.href} scroll={false} aria-current={i.active ? "page" : undefined} className={cn(item, "px-4", i.active ? itemOn : itemOff)}>
          {i.label}
          {i.count !== undefined ? <span className={cn("num text-xs", i.active ? "text-ink-3" : "text-ink-4")}>{i.count}</span> : null}
        </Link>
      ))}
    </nav>
  );
}
