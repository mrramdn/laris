import { ROAST_LEVELS, type RoastLevel } from "@/db/schema";
import { RoastMeter } from "@/components/roast-meter";
import { ROAST_LABEL } from "@/lib/format";
import { cn } from "@/lib/cn";

/** Empat tombol tingkat sangrai, masing-masing dengan meternya. */
export function RoastLevelPicker({
  value,
  onChange,
  invalid,
}: {
  value: RoastLevel | null;
  onChange: (v: RoastLevel) => void;
  invalid?: boolean;
}) {
  return (
    <div className="grid grid-cols-4 gap-1.5" role="radiogroup" aria-label="Tingkat sangrai">
      {ROAST_LEVELS.map((level) => {
        const on = value === level;
        return (
          <button
            key={level}
            type="button"
            role="radio"
            aria-checked={on}
            onClick={() => onChange(level)}
            className={cn(
              "flex h-[60px] flex-col items-center justify-center gap-1.5 rounded-control border px-1 text-xs font-medium transition-colors",
              on ? "border-accent bg-accent-soft text-accent-ink" : "text-ink-2 hover:border-ink-3",
              !on && (invalid ? "border-danger" : "border-line-strong"),
            )}
          >
            <RoastMeter level={level} />
            <span className="leading-none">{ROAST_LABEL[level]}</span>
          </button>
        );
      })}
    </div>
  );
}
