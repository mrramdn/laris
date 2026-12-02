import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

/** Pembungkus halaman kelola: lebar maksimum dan jarak tepi yang sama di semua halaman. */
export function Page({ children, className }: { children: ReactNode; className?: string }) {
  return <main className={cn("mx-auto w-full max-w-6xl animate-rise px-4 py-6 sm:px-8 sm:py-8", className)}>{children}</main>;
}
