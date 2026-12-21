import { Bean, BookOpen, Coffee, Sparkles } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";

type EmptyIconKind = "cup" | "bean" | "notebook" | "sparkles";

export function EmptyState({
  emoji,
  icon,
  title,
  description,
  actionLabel,
  actionHref,
}: {
  emoji?: string;
  icon?: EmptyIconKind;
  title: string;
  description: string;
  actionLabel?: string;
  actionHref?: string;
}) {
  const kind: EmptyIconKind =
    icon ??
    (emoji === "🫘"
      ? "bean"
      : emoji === "📝"
        ? "notebook"
        : emoji === "🔬"
          ? "sparkles"
          : "cup");

  return (
    <div className="reveal flex flex-col items-center rounded-3xl border border-dashed border-border-strong/60 bg-surface/65 px-6 py-11 text-center shadow-[var(--shadow-card)] backdrop-blur-xs">
      <div
        aria-hidden="true"
        className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-primary/15 bg-tint text-primary ring-6 ring-tint/40"
      >
        {kind === "bean" && <Bean className="h-6 w-6" strokeWidth={1.9} />}
        {kind === "notebook" && <BookOpen className="h-6 w-6" strokeWidth={1.9} />}
        {kind === "sparkles" && <Sparkles className="h-6 w-6" strokeWidth={1.9} />}
        {kind === "cup" && <Coffee className="h-6 w-6" strokeWidth={1.9} />}
      </div>
      <h3 className="font-display text-xl font-medium tracking-tight text-foreground">
        {title}
      </h3>
      <p className="mt-1.5 max-w-xs text-sm leading-relaxed text-muted">
        {description}
      </p>
      {actionLabel && actionHref && (
        <Button asChild className="mt-5">
          <Link href={actionHref}>{actionLabel}</Link>
        </Button>
      )}
    </div>
  );
}
