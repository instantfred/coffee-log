import * as React from "react";
import { cn } from "@/lib/utils";

export function Card({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "rounded-3xl border border-border bg-surface p-5 shadow-[var(--shadow-card)]",
        className,
      )}
      {...props}
    />
  );
}

export function Badge({
  tone = "muted",
  className,
  ...props
}: React.HTMLAttributes<HTMLSpanElement> & {
  tone?: "good" | "mid" | "bad" | "muted" | "accent" | "tint";
}) {
  const tones: Record<string, string> = {
    good: "border-good/20 bg-good/12 text-good",
    mid: "border-mid/20 bg-mid/12 text-mid",
    bad: "border-bad/20 bg-bad/12 text-bad",
    accent: "border-accent/20 bg-accent/12 text-accent",
    tint: "border-primary/15 bg-tint text-primary",
    muted: "border-border/80 bg-surface-muted text-muted",
  };
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium tabular-nums",
        tones[tone],
        className,
      )}
      {...props}
    />
  );
}
