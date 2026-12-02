import type { ReactNode } from "react";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/cn";

const tones = { default: "text-ink", warn: "text-warn", danger: "text-danger" } as const;

/** Satu angka ringkasan di atas halaman: keterangan kecil, nilai besar, catatan opsional. */
export function StatTile({
  label,
  value,
  unit,
  hint,
  tone = "default",
}: {
  label: string;
  value: ReactNode;
  unit?: string;
  hint?: ReactNode;
  tone?: keyof typeof tones;
}) {
  return (
    <Card className="px-4 py-3.5 sm:px-5 sm:py-4">
      <p className="eyebrow">{label}</p>
      <p className={cn("num mt-1.5 text-2xl leading-8 font-semibold sm:text-[28px]", tones[tone])}>
        {value}
        {unit ? <span className="ml-1 text-sm font-medium text-ink-3">{unit}</span> : null}
      </p>
      {hint ? <p className="mt-0.5 truncate text-xs text-ink-3">{hint}</p> : null}
    </Card>
  );
}
