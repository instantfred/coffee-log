import { format } from "date-fns";
import { es } from "date-fns/locale";
import Link from "next/link";
import { MethodIcon } from "@/components/method-icon";
import { Badge } from "@/components/ui/card";
import { formatRatio, methodName, ratingTone, wallDate } from "@/lib/domain";
import type { BrewWithCoffee } from "@/lib/types";

export function BrewRow({ brew }: { brew: BrewWithCoffee }) {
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
      className="brew-card interactive-card flex items-center gap-3.5 rounded-3xl border border-border bg-surface p-4 shadow-[var(--shadow-card)]"
    >
      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-primary/10 bg-tint text-[11px] font-bold tracking-tight text-primary">
        <MethodIcon method={brew.method} />
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <span className="truncate font-semibold tracking-tight text-foreground">
            {brew.coffee?.name ?? methodName(brew.method)}
          </span>
        </div>
        <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-muted tabular-nums">
          <span>{methodName(brew.method)}</span>
          {brew.ratio != null && (
            <span className="font-mono text-muted">· {formatRatio(brew.ratio)}</span>
          )}
          <span>· {format(wallDate(brew.brewed_at), "d MMM", { locale: es })}</span>
        </div>
        {notes.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-1">
            {notes.map((note, i) => (
              <span
                key={i}
                className="max-w-32 truncate rounded-full border border-primary/10 bg-tint/70 px-2 py-0.5 text-[10px] font-medium text-primary"
              >
                {note}
              </span>
            ))}
          </div>
        )}
      </div>
      {brew.rating != null && (
        <Badge tone={ratingTone(brew.rating)} className="shrink-0 px-2.5 py-1 text-sm">
          <span className="text-base font-bold leading-none">{brew.rating}</span>
          <span className="text-[10px] opacity-75">/10</span>
        </Badge>
      )}
    </Link>
  );
}
