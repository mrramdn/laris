import type { RoastLevel } from "@/db/schema";
import { ROAST_LABEL } from "@/lib/format";
import { cn } from "@/lib/cn";

const STEPS: RoastLevel[] = ["light", "medium", "medium-dark", "dark"];
// Dari cokelat muda ke hampir hitam, seperti warna biji setelah disangrai.
const FILL = ["bg-[#c9a06c]", "bg-[#a0703f]", "bg-[#6f4526]", "bg-[#3a2416]"];

/** Empat batang kecil yang terisi sampai tingkat sangrainya. */
export function RoastMeter({ level, showLabel, className }: { level: RoastLevel; showLabel?: boolean; className?: string }) {
  const index = STEPS.indexOf(level);
  return (
    <span className={cn("inline-flex items-center gap-1.5", className)} title={`Sangrai ${ROAST_LABEL[level]}`}>
      <span className="flex items-end gap-0.5" aria-hidden>
        {STEPS.map((s, i) => (
          <span key={s} className={cn("h-3.5 w-1.5 rounded-full", i <= index ? FILL[index] : "bg-line")} />
        ))}
      </span>
      {showLabel ? <span className="text-xs text-ink-2">{ROAST_LABEL[level]}</span> : <span className="sr-only">Sangrai {ROAST_LABEL[level]}</span>}
    </span>
  );
}
