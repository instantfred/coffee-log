import { format } from "date-fns";
import { es } from "date-fns/locale";
import { ArrowDown, ArrowUp, Star } from "lucide-react";
import Link from "next/link";
import { MethodIcon } from "@/components/method-icon";
import { Badge } from "@/components/ui/card";
import { methodName, ratingTone, wallDate } from "@/lib/domain";
import type { AttemptChange, RecipeGroup } from "@/lib/evolution";
import { cn } from "@/lib/utils";

const SCORE_TONE_CLASS: Record<ReturnType<typeof ratingTone>, string> = {
  good: "text-good",
  mid: "text-mid",
  bad: "text-bad",
  muted: "text-muted",
};

function ChangePill({ change }: { change: AttemptChange }) {
  return (
    <span className="inline-flex items-center gap-1 rounded-full border border-border/80 bg-surface-muted/75 px-2.5 py-0.5 text-[11px]">
      <span className="text-muted">{change.label}</span>
      <span className="font-mono font-medium text-foreground">
        {change.from} → {change.to}
      </span>
      {change.direction === "up" && <ArrowUp className="h-3 w-3 text-muted" />}
      {change.direction === "down" && <ArrowDown className="h-3 w-3 text-muted" />}
    </span>
  );
}

function TrendBadge({ delta }: { delta: number | null }) {
  if (delta == null || delta === 0) return null;
  const positive = delta > 0;
  return (
    <Badge tone={positive ? "good" : "bad"}>
      {positive ? "+" : ""}
      {delta} pts
    </Badge>
  );
}

function MiniSparkline({ trend }: { trend: Array<number | null> }) {
  const rated = trend
    .map((v, idx) => (v != null ? { idx, v } : null))
    .filter((p): p is { idx: number; v: number } => p != null);

  if (rated.length < 2) {
    return (
      <p className="mt-0.5 font-mono text-xs text-muted">
        {trend.map((r) => r ?? "—").join(" → ")}
      </p>
    );
  }

  const width = 128;
  const height = 28;
  const padX = 6;
  const padY = 5;
  const maxV = Math.max(...rated.map((p) => p.v));
  const x = (i: number) =>
    trend.length === 1
      ? width / 2
      : padX + (i * (width - padX * 2)) / (trend.length - 1);
  const y = (v: number) =>
    height - padY - ((v - 1) / 9) * (height - padY * 2);

  // Contiguous segments so unrated gaps remain honest
  const segments: Array<Array<{ idx: number; v: number }>> = [];
  for (let i = 0; i < trend.length; i++) {
    const v = trend[i];
    if (v == null) continue;
    if (i === 0 || trend[i - 1] == null) {
      segments.push([{ idx: i, v }]);
    } else {
      segments[segments.length - 1].push({ idx: i, v });
    }
  }

  return (
    <div className="mt-1 flex items-center gap-2">
      <svg
        width={width}
        height={height}
        viewBox={`0 0 ${width} ${height}`}
        className="overflow-visible text-accent"
        role="img"
        aria-label={`Tendencia: ${trend.map((r) => r ?? "sin nota").join(" → ")}`}
      >
        {segments.map((seg) =>
          seg.length >= 2 ? (
            <polyline
              key={seg[0].idx}
              fill="none"
              stroke="currentColor"
              strokeWidth="1.75"
              strokeLinecap="round"
              strokeLinejoin="round"
              points={seg.map((p) => `${x(p.idx)},${y(p.v)}`).join(" ")}
            />
          ) : null,
        )}
        {rated.map((p) => {
          const isPeak = p.v === maxV;
          return (
            <circle
              key={p.idx}
              cx={x(p.idx)}
              cy={y(p.v)}
              r={isPeak ? 3 : 2.1}
              fill={isPeak ? "currentColor" : "var(--color-surface)"}
              stroke="currentColor"
              strokeWidth="1.5"
            />
          );
        })}
      </svg>
      <span className="font-mono text-[11px] tabular-nums text-muted">
        {rated[0].v} → {rated[rated.length - 1].v}
      </span>
    </div>
  );
}

export function RecipeEvolution({ groups }: { groups: RecipeGroup[] }) {
  return (
    <div className="flex flex-col gap-6">
      {groups.map((g) => (
        <section key={g.method}>
          <div className="mb-3 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-primary/10 bg-tint/70 text-primary">
                <MethodIcon method={g.method} className="h-4 w-4" />
              </span>
              <div>
                <h3 className="text-sm font-semibold tracking-tight">
                  {methodName(g.method)}
                </h3>
                <MiniSparkline trend={g.trend} />
              </div>
            </div>
            <TrendBadge delta={g.ratingDelta} />
          </div>

          <ol className="flex flex-col">
            {g.attempts.map((a, i) => {
              const last = i === g.attempts.length - 1;
              return (
                <li key={a.brew.id} className="flex gap-3">
                  {/* Timeline rail */}
                  <div className="flex flex-col items-center">
                    <div
                      className={cn(
                        "flex h-7 w-7 shrink-0 items-center justify-center rounded-full font-mono text-[11px] font-semibold",
                        a.isBest
                          ? "gradient-accent text-accent-foreground shadow-2xs"
                          : "border border-border bg-surface-muted text-muted",
                      )}
                    >
                      {a.number}
                    </div>
                    {!last && <div className="w-px flex-1 bg-border/80" />}
                  </div>

                  {/* Attempt card */}
                  <Link
                    href={`/brews/${a.brew.id}`}
                    className="mb-3 flex-1 rounded-2xl border border-border bg-surface p-3.5 transition-colors hover:border-border-strong/70 hover:bg-surface-muted/45"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-medium text-foreground">
                        {format(wallDate(a.brew.brewed_at), "d MMM yyyy", {
                          locale: es,
                        })}
                      </span>
                      <div className="flex items-center gap-2">
                        {a.isBest && (
                          <Badge tone="accent" className="gap-0.5">
                            <Star className="h-3 w-3 fill-current" /> Mejor
                          </Badge>
                        )}
                        {a.brew.rating != null ? (
                          <span className="inline-flex items-baseline gap-0.5 tabular-nums">
                            <span
                              className={cn(
                                "font-display text-lg font-semibold leading-none",
                                SCORE_TONE_CLASS[ratingTone(a.brew.rating)],
                              )}
                            >
                              {a.brew.rating}
                            </span>
                            <span className="text-[10px] text-muted">/10</span>
                          </span>
                        ) : (
                          <span className="text-xs text-muted">sin calificar</span>
                        )}
                      </div>
                    </div>

                    {a.changes.length > 0 && (
                      <div className="mt-2 flex flex-wrap items-center gap-1.5">
                        <span className="text-[11px] text-muted">vs. anterior:</span>
                        {a.changes.map((c) => (
                          <ChangePill key={c.label} change={c} />
                        ))}
                      </div>
                    )}
                  </Link>
                </li>
              );
            })}
          </ol>
        </section>
      ))}
    </div>
  );
}
