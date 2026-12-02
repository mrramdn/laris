import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

/** Pesan satu layar untuk keadaan khusus: halaman tidak ada, gagal memuat, dan sejenisnya. */
export function StatusPage({ code, title, text, children, className }: { code?: string; title: string; text: string; children?: ReactNode; className?: string }) {
  return (
    <div className={cn("flex min-h-[70dvh] flex-col items-center justify-center px-4 py-10 text-center", className)}>
      {code ? <p className="num text-sm font-semibold text-accent-ink">{code}</p> : null}
      <h1 className="mt-1 text-2xl font-bold">{title}</h1>
      <p className="mt-2 max-w-sm text-sm leading-relaxed text-ink-3">{text}</p>
      {children ? <div className="mt-6 flex flex-wrap items-center justify-center gap-2">{children}</div> : null}
    </div>
  );
}
