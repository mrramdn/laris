import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/cn";

export type StockState = "habis" | "menipis" | "aman";

/** Sama dengan aturan di layar kasir: habis di bawah 1, menipis sampai batasnya. */
export function stockState(stock: number, lowStockAt: number): StockState {
  if (stock < 1) return "habis";
  if (stock <= lowStockAt) return "menipis";
  return "aman";
}

export function StockBadge({ stock, lowStockAt, showSafe }: { stock: number; lowStockAt: number; showSafe?: boolean }) {
  const state = stockState(stock, lowStockAt);
  if (state === "habis") return <Badge tone="danger">Habis</Badge>;
  if (state === "menipis") return <Badge tone="warn">Menipis</Badge>;
  return showSafe ? <Badge tone="ok">Aman</Badge> : null;
}

/** Batang kecil: penuh di dua kali batas menipis, jadi batas itu selalu berada di tengah. */
export function StockBar({ stock, lowStockAt, className }: { stock: number; lowStockAt: number; className?: string }) {
  const state = stockState(stock, lowStockAt);
  const ratio = Math.max(0, Math.min(1, stock / Math.max(lowStockAt * 2, 1)));
  return (
    <span className={cn("relative block h-1.5 w-14 overflow-hidden rounded-full bg-sunken", className)} aria-hidden>
      <span
        className={cn("absolute inset-y-0 left-0 rounded-full", state === "menipis" ? "bg-warn" : state === "aman" ? "bg-ok" : "")}
        style={{ width: `${ratio * 100}%` }}
      />
      <span className="absolute inset-y-0 left-1/2 w-px bg-surface" />
    </span>
  );
}
