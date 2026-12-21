import { daysSince, freshnessLabel } from "@/lib/domain";
import { cn } from "@/lib/utils";

const MAX_DAYS = 45;

function freshnessState(days: number): {
  status: string;
  dotClass: string;
  textClass: string;
} {
  if (days < 7) {
    return {
      status: "Desgasificando",
      dotClass: "bg-mid",
      textClass: "text-mid",
    };
  }
  if (days <= 30) {
    return {
      status: "En su punto",
      dotClass: "bg-good",
      textClass: "text-good",
    };
  }
  if (days <= 45) {
    return {
      status: "Maduro",
      dotClass: "bg-mid",
      textClass: "text-mid",
    };
  }
  return {
    status: "Pasado de pico",
    dotClass: "bg-muted",
    textClass: "text-muted",
  };
}

export function RoastFreshnessBar({
  roastDate,
  compact = false,
}: {
  roastDate: string | null | undefined;
  compact?: boolean;
}) {
  const days = daysSince(roastDate);
  const label = freshnessLabel(roastDate);
  if (days == null || !label) return null;

  const pct = Math.min(100, Math.max(0, (days / MAX_DAYS) * 100));
  const state = freshnessState(days);

  return (
    <div className={cn(compact ? "mt-2" : "space-y-2")}>
      <div className="flex items-center justify-between gap-2 text-[11px] tabular-nums">
        <span className="capitalize text-muted">{label}</span>
        <span className={cn("font-medium", state.textClass)}>
          {state.status}
        </span>
      </div>

      <div
        className={cn(
          "relative rounded-full bg-surface-muted",
          compact ? "mt-1.5 h-1.5" : "h-2",
        )}
        role="img"
        aria-label={`${label}, ${state.status}. Ventana óptima entre 7 y 30 días.`}
      >
        {/* Optimal window band: 7d (~15.5%) to 30d (~66.7%) */}
        <div
          aria-hidden="true"
          className="absolute inset-y-0 left-[15.5%] right-[33.3%] rounded-full bg-good/20"
        />
        {/* Current roast age marker */}
        <span
          aria-hidden="true"
          className={cn(
            "absolute top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-surface shadow-2xs",
            compact ? "h-2.5 w-2.5" : "h-3 w-3",
            state.dotClass,
          )}
          style={{ left: `${pct}%` }}
        />
      </div>

      {!compact && (
        <div className="flex items-center justify-between font-mono text-[10px] text-muted">
          <span>0d</span>
          <span className="text-good">Ventana 7–30d</span>
          <span>45d+</span>
        </div>
      )}
    </div>
  );
}
