"use client";

import { useId } from "react";
import { cn } from "@/lib/cn";

/** Saklar ya/tidak dengan label dan keterangan di kiri. */
export function Switch({
  checked,
  onChange,
  label,
  hint,
  disabled,
  className,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
  hint?: string;
  disabled?: boolean;
  className?: string;
}) {
  const id = useId();
  return (
    <div className={cn("flex items-start justify-between gap-4", className)}>
      <div className="min-w-0">
        <label htmlFor={id} className="block text-sm font-medium">
          {label}
        </label>
        {hint ? <p className="mt-0.5 text-xs leading-4 text-ink-3">{hint}</p> : null}
      </div>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={cn(
          "relative mt-0.5 h-6 w-10 shrink-0 rounded-full transition-colors disabled:opacity-45",
          checked ? "bg-accent" : "bg-line-strong hover:bg-ink-4",
        )}
      >
        <span
          className={cn(
            "absolute top-0.5 left-0.5 size-5 rounded-full bg-surface shadow-[0_1px_2px_rgb(20_21_15/0.2)] transition-transform duration-150",
            checked && "translate-x-4",
          )}
        />
      </button>
    </div>
  );
}
