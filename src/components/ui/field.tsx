import type { InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from "react";
import { cn } from "@/lib/cn";

export const controlClass =
  "w-full h-10 rounded-control border border-line-strong bg-surface px-3 text-sm text-ink placeholder:text-ink-4 transition-[border-color,box-shadow] hover:border-ink-4 focus:border-accent focus:ring-4 focus:ring-accent/15 focus:outline-none disabled:bg-sunken disabled:text-ink-3";

/** Label, kontrol, lalu petunjuk atau pesan error di bawahnya. */
export function Field({
  label,
  hint,
  error,
  className,
  children,
}: {
  label: string;
  hint?: string;
  error?: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <label className={cn("block", className)}>
      <span className="mb-1.5 block text-[13px] font-medium text-ink-2">{label}</span>
      {children}
      {error ? (
        <span className="mt-1 block text-xs text-danger">{error}</span>
      ) : hint ? (
        <span className="mt-1 block text-xs text-ink-3">{hint}</span>
      ) : null}
    </label>
  );
}

export function Input({ className, ...rest }: InputHTMLAttributes<HTMLInputElement>) {
  return <input className={cn(controlClass, className)} {...rest} />;
}

export function Textarea({ className, ...rest }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={cn(controlClass, "h-auto min-h-20 py-2", className)} {...rest} />;
}

export function Select({ className, children, ...rest }: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      className={cn(
        controlClass,
        "appearance-none bg-[length:1rem] bg-[right_0.7rem_center] bg-no-repeat pr-9",
        "bg-[url('data:image/svg+xml;utf8,<svg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 24 24%22 fill=%22none%22 stroke=%22%237b7d72%22 stroke-width=%222%22 stroke-linecap=%22round%22 stroke-linejoin=%22round%22><path d=%22m6 9 6 6 6-6%22/></svg>')]",
        className,
      )}
      {...rest}
    >
      {children}
    </select>
  );
}

/** Input rupiah: awalan "Rp" di dalam kontrol, angka rata kanan. */
export function MoneyInput({ className, ...rest }: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <span className="relative block">
      <span className="num pointer-events-none absolute inset-y-0 left-3 flex items-center text-sm text-ink-3">Rp</span>
      <input inputMode="numeric" className={cn(controlClass, "num pl-10 text-right", className)} {...rest} />
    </span>
  );
}
