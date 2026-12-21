import { format } from "date-fns";
import { es } from "date-fns/locale";
import Link from "next/link";
import { MethodIcon } from "@/components/method-icon";
import { formatRatio, formatTime, methodName, ratingTone, wallDate } from "@/lib/domain";
import type { BrewWithCoffee } from "@/lib/types";
import { cn } from "@/lib/utils";

const SCORE_TONE_CLASS: Record<ReturnType<typeof ratingTone>, string> = {
  good: "text-good",
  mid: "text-mid",
  bad: "text-bad",
  muted: "text-muted",
};

export function BrewRow({
  brew,
  variant = "card",
  featured = false,
}: {
  brew: BrewWithCoffee;
  variant?: "card" | "row";
  featured?: boolean;
}) {
  const notes = brew.flavor_notes
    ? brew.flavor_notes
        .split(/[,;·]/)
        .map((note) => note.trim())
        .filter(Boolean)
        .slice(0, 3)
    : [];

  return (
    <Link
      href={`/brews/${brew.id}`}
      className={cn(
        "group flex items-center gap-3.5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50",
        variant === "card"
          ? "brew-card interactive-card rounded-3xl border border-border bg-surface p-4 shadow-[var(--shadow-card)]"
          : "px-4 py-3.5 hover:bg-surface-muted/55 active:bg-surface-muted/80",
      )}
    >
      <div
        className={cn(
          "flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border transition-colors",
          featured
            ? "border-primary/15 bg-tint text-primary"
            : "border-border/80 bg-surface-muted/70 text-primary group-hover:bg-tint/80",
        )}
      >
        <MethodIcon method={brew.method} />
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <span className="truncate text-[15px] font-semibold tracking-tight text-foreground">
            {brew.coffee?.name ?? methodName(brew.method)}
          </span>
        </div>
        <div className="mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs text-muted tabular-nums">
          <span>{methodName(brew.method)}</span>
          {brew.ratio != null && (
            <span className="font-mono text-muted">· {formatRatio(brew.ratio)}</span>
          )}
          {brew.total_time_seconds != null && (
            <span className="font-mono text-muted">
              · {formatTime(brew.total_time_seconds)}
            </span>
          )}
          <span>· {format(wallDate(brew.brewed_at), "d MMM", { locale: es })}</span>
        </div>
        {notes.length > 0 && (
          <p className="mt-1 truncate text-xs text-primary/85">
            {notes.join(" · ")}
          </p>
        )}
      </div>

      {brew.rating != null && (
        <div className="shrink-0 pl-2 text-right tabular-nums">
          <div
            className={cn(
              "font-display text-2xl font-semibold leading-none",
              SCORE_TONE_CLASS[ratingTone(brew.rating)],
            )}
          >
            {brew.rating}
          </div>
          <div className="mt-0.5 text-[10px] leading-none text-muted">/10</div>
        </div>
      )}
    </Link>
  );
}
