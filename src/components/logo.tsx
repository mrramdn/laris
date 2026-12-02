import { cn } from "@/lib/cn";
import { STORE } from "@/lib/store";

/** Tanda Laris: selembar struk dengan huruf L. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={cn("size-8 shrink-0", className)} aria-hidden>
      <path
        className="fill-accent"
        d="M6.5 2.5h11A1.5 1.5 0 0 1 19 4v17.5l-2.33-1.75-2.34 1.75L12 19.75 9.67 21.5l-2.34-1.75L5 21.5V4a1.5 1.5 0 0 1 1.5-1.5Z"
      />
      <path d="M9.6 7v7.4h4.9" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function Logo({ className }: { className?: string }) {
  return (
    <span className={cn("flex items-center gap-2", className)}>
      <LogoMark />
      <span className="leading-tight">
        <span className="block text-[17px] font-bold tracking-tight text-ink">{STORE.app}</span>
        <span className="block text-xs text-ink-3">{STORE.name}</span>
      </span>
    </span>
  );
}
