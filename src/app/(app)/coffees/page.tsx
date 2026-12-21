import { Bean, ChevronRight, Plus } from "lucide-react";
import Link from "next/link";
import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { daysSince, freshnessLabel } from "@/lib/domain";
import { createClient } from "@/lib/supabase/server";
import { cn } from "@/lib/utils";
import type { Coffee } from "@/lib/types";

export default async function CoffeesPage() {
  const supabase = await createClient();
  const { data } = await supabase
    .from("coffees")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(500);

  const coffees = (data ?? []) as Coffee[];

  return (
    <>
      <PageHeader
        title="Cafés"
        backHref="/library"
        subtitle={
          coffees.length ? `${coffees.length} en tu biblioteca` : undefined
        }
        action={
          <Button asChild size="sm">
            <Link href="/coffees/new">
              <Plus className="h-4 w-4" /> Nuevo
            </Link>
          </Button>
        }
      />

      {coffees.length === 0 ? (
        <EmptyState
          icon="bean"
          title="Tu biblioteca está vacía"
          description="Agrega los cafés que tienes en casa para asociarlos a tus preparaciones."
          actionLabel="Agregar café"
          actionHref="/coffees/new"
        />
      ) : (
        <div className="stagger flex flex-col gap-3">
          {coffees.map((c) => {
            const fresh = !c.finished ? freshnessLabel(c.roast_date) : null;
            const roastAge = daysSince(c.roast_date);
            const freshTone =
              roastAge == null
                ? "muted"
                : roastAge <= 30
                  ? "good"
                  : roastAge <= 60
                    ? "mid"
                    : "muted";

            return (
              <Link
                key={c.id}
                href={`/coffees/${c.id}`}
                className={cn(
                  "group interactive-card flex items-center gap-3.5 rounded-3xl border border-border bg-surface p-4 shadow-[var(--shadow-card)]",
                  c.finished && "opacity-65",
                )}
              >
                <div
                  className={cn(
                    "flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border",
                    c.finished
                      ? "border-border bg-surface-muted text-muted"
                      : "border-primary/10 bg-tint text-primary",
                  )}
                >
                  <Bean className="h-5 w-5" strokeWidth={1.9} />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="truncate font-semibold tracking-tight text-foreground">
                    {c.name}
                  </div>
                  <div className="mt-0.5 truncate text-xs text-muted">
                    {[c.roaster, c.origin_country, c.region]
                      .filter(Boolean)
                      .join(" · ") || "Sin detalles"}
                  </div>
                  {(c.finished || c.process || fresh) && (
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {c.finished && <Badge tone="muted">Acabado</Badge>}
                      {c.process && <Badge tone="accent">{c.process}</Badge>}
                      {fresh && <Badge tone={freshTone}>{fresh}</Badge>}
                    </div>
                  )}
                </div>
                <ChevronRight className="h-5 w-5 shrink-0 text-muted transition-transform group-hover:translate-x-0.5 group-hover:text-primary" />
              </Link>
            );
          })}
        </div>
      )}
    </>
  );
}
