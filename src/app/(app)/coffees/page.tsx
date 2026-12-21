import { Bean, ChevronRight, Plus } from "lucide-react";
import Link from "next/link";
import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/page-header";
import { RoastFreshnessBar } from "@/components/roast-freshness-bar";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { createClient } from "@/lib/supabase/server";
import type { Coffee } from "@/lib/types";
import { cn } from "@/lib/utils";

function CoffeeRow({ coffee }: { coffee: Coffee }) {
  const details = [coffee.roaster, coffee.origin_country, coffee.region]
    .filter(Boolean)
    .join(" · ");

  return (
    <Link
      href={`/coffees/${coffee.id}`}
      className={cn(
        "group flex items-center gap-3.5 px-4 py-4 transition-colors hover:bg-surface-muted/55 active:bg-surface-muted/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50",
        coffee.finished && "opacity-65",
      )}
    >
      <div
        className={cn(
          "flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border transition-colors",
          coffee.finished
            ? "border-border bg-surface-muted text-muted"
            : "border-primary/15 bg-tint/80 text-primary group-hover:bg-tint",
        )}
      >
        <Bean className="h-5 w-5" strokeWidth={1.65} />
      </div>

      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <span className="truncate text-[15px] font-semibold tracking-tight text-foreground">
            {coffee.name}
          </span>
          {coffee.process && (
            <span className="shrink-0 rounded-full border border-primary/15 bg-tint/70 px-2 py-0.5 text-[10px] font-medium text-primary">
              {coffee.process}
            </span>
          )}
        </div>
        <div className="mt-0.5 truncate text-xs text-muted">
          {details || "Sin detalles"}
        </div>
        {!coffee.finished && coffee.roast_date && (
          <RoastFreshnessBar roastDate={coffee.roast_date} compact />
        )}
      </div>

      <ChevronRight className="h-4.5 w-4.5 shrink-0 text-muted transition-transform group-hover:translate-x-0.5 group-hover:text-primary" />
    </Link>
  );
}

export default async function CoffeesPage() {
  const supabase = await createClient();
  const { data } = await supabase
    .from("coffees")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(500);

  const coffees = (data ?? []) as Coffee[];
  const activeCoffees = coffees.filter((c) => !c.finished);
  const finishedCoffees = coffees.filter((c) => c.finished);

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
        <div className="flex flex-col gap-6">
          {activeCoffees.length > 0 && (
            <section className="reveal">
              {finishedCoffees.length > 0 && (
                <h2 className="mb-2.5 px-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">
                  Disponibles ({activeCoffees.length})
                </h2>
              )}
              <Card className="divide-y divide-border/75 overflow-hidden p-0">
                {activeCoffees.map((c) => (
                  <CoffeeRow key={c.id} coffee={c} />
                ))}
              </Card>
            </section>
          )}

          {finishedCoffees.length > 0 && (
            <section className="reveal">
              <h2 className="mb-2.5 px-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">
                Acabados ({finishedCoffees.length})
              </h2>
              <Card className="divide-y divide-border/75 overflow-hidden p-0">
                {finishedCoffees.map((c) => (
                  <CoffeeRow key={c.id} coffee={c} />
                ))}
              </Card>
            </section>
          )}
        </div>
      )}
    </>
  );
}
