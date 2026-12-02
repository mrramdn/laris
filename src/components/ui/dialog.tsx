"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/cn";

/**
 * Dialog modal di atas <dialog> bawaan: fokus terkunci dan Esc menutup tanpa kode tambahan.
 * Di layar sempit tampil sebagai lembar dari bawah.
 */
export function Dialog({
  open,
  onClose,
  title,
  description,
  children,
  className,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: ReactNode;
  className?: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (open && !el.open) {
      el.showModal();
      // Fokus otomatis ke tombol di bawah bisa menggulir isi; dialog selalu dibuka dari atas.
      requestAnimationFrame(() => {
        el.scrollTop = 0;
      });
    }
    if (!open && el.open) el.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => {
        if (e.target === ref.current) onClose();
      }}
      className={cn(
        "m-0 mt-auto w-full max-w-none rounded-t-3xl bg-surface p-0 text-ink shadow-pop backdrop:bg-ink/40",
        "open:animate-sheet sm:m-auto sm:max-w-md sm:rounded-card sm:open:animate-rise",
        "max-h-[92dvh] overflow-y-auto",
        className,
      )}
    >
      {open ? (
        <div className="p-5 sm:p-6">
          <div className="mb-4 flex items-start justify-between gap-4">
            <div>
              <h2 className="text-lg font-semibold">{title}</h2>
              {description ? <p className="mt-1 text-sm text-ink-3">{description}</p> : null}
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup"
              className="-mt-1 -mr-1 flex size-9 shrink-0 items-center justify-center rounded-full text-ink-3 hover:bg-sunken hover:text-ink"
            >
              <X className="size-4.5" />
            </button>
          </div>
          {children}
        </div>
      ) : null}
    </dialog>
  );
}
