import type { ReactNode } from "react";
import { CircleAlert } from "lucide-react";
import { cn } from "@/lib/cn";

/** Kaki dialog formulir yang menempel di bawah saat isi dialog digulir. */
export function DialogFooter({ children, start, className }: { children: ReactNode; start?: ReactNode; className?: string }) {
  return (
    <div
      className={cn(
        "sticky bottom-0 z-10 -mx-5 -mb-5 mt-6 flex flex-wrap items-center justify-end gap-x-2 gap-y-3 border-t border-line bg-surface px-5 py-4 sm:-mx-6 sm:-mb-6 sm:px-6",
        className,
      )}
    >
      {start ? <div className="mr-auto min-w-0">{start}</div> : null}
      <div className="flex gap-2">{children}</div>
    </div>
  );
}

/** Pesan galat dari server di atas tombol simpan. */
export function FormError({ message }: { message: string | null | undefined }) {
  if (!message) return null;
  return (
    <p role="alert" className="mt-4 flex items-start gap-2 rounded-control bg-danger-soft px-4 py-3 text-sm text-danger">
      <CircleAlert className="mt-0.5 size-4 shrink-0" strokeWidth={1.9} />
      {message}
    </p>
  );
}

/** Judul kecil pemisah bagian di dalam formulir panjang. */
export function FormSection({ title, hint, children, className }: { title: string; hint?: string; children: ReactNode; className?: string }) {
  return (
    <section className={cn("border-t border-line pt-5", className)}>
      <div className="mb-3">
        <h3 className="eyebrow">{title}</h3>
        {hint ? <p className="mt-0.5 text-xs text-ink-3">{hint}</p> : null}
      </div>
      {children}
    </section>
  );
}

/** Angka bulat dari isian teks: selain digit dibuang. Kosong tetap kosong supaya bisa dibedakan dari nol. */
export function digitsOnly(value: string, max = 9_999_999): string {
  const d = value.replace(/\D/g, "").replace(/^0+(?=\d)/, "");
  if (!d) return "";
  return String(Math.min(Number(d), max));
}
