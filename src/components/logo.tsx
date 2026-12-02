import { cn } from "@/lib/cn";
import { STORE } from "@/lib/store";

/** Tanda Laris: kotak lime dengan garis grafik yang naik. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <span className={cn("flex size-9 shrink-0 items-center justify-center rounded-[10px] bg-accent text-white", className)}>
      <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path d="M5 16.5 10 11l3.5 3.5L19 7.5" />
        <path d="M14.5 7.5H19V12" />
      </svg>
    </span>
  );
}

export function Logo({ tone = "dark", className }: { tone?: "dark" | "light"; className?: string }) {
  return (
    <span className={cn("flex items-center gap-2.5", className)}>
      <LogoMark />
      <span className="leading-tight">
        <span className={cn("block text-lg font-bold tracking-tight", tone === "light" ? "text-white" : "text-ink")}>{STORE.app}</span>
        <span className={cn("block text-xs", tone === "light" ? "text-white/50" : "text-ink-3")}>{STORE.name}</span>
      </span>
    </span>
  );
}
