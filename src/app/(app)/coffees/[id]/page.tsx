import { format } from "date-fns";
import { es } from "date-fns/locale";
import { Archive, ArchiveRestore, Pencil } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { deleteCoffee, setCoffeeFinished } from "@/app/(app)/coffees/actions";
import { ConfirmDelete } from "@/components/confirm-delete";
import { PageHeader } from "@/components/page-header";
import { RecipeEvolution } from "@/components/recipe-evolution";
import { RoastFreshnessBar } from "@/components/roast-freshness-bar";
import { Button } from "@/components/ui/button";
import { Badge, Card } from "@/components/ui/card";
import { wallDate } from "@/lib/domain";
import { buildRecipes } from "@/lib/evolution";
import { createClient } from "@/lib/supabase/server";
import type { BrewWithCoffee, Coffee } from "@/lib/types";

function Info({ label, value }: { label: string; value: string | null }) {
  if (!value) return null;
  return (
    <div className="flex justify-between gap-4 py-2.5">
      <span className="text-xs text-muted">{label}</span>
      <span className="text-right text-sm font-medium text-foreground">
        {value}
      </span>
    </div>
  );
}

export default async function CoffeeDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();

  const [{ data: coffeeData }, { data: brewData }] = await Promise.all([
    supabase.from("coffees").select("*").eq("id", id).maybeSingle(),
    supabase
      .from("brews")
      .select("*, coffee:coffees(id, name, roaster, process)")
      .eq("coffee_id", id)
      .order("brewed_at", { ascending: false }),
  ]);

  if (!coffeeData) notFound();
  const coffee = coffeeData as Coffee;
  const brews = (brewData ?? []) as unknown as BrewWithCoffee[];

  const rated = brews.filter((b) => b.rating != null);
  const avg =
    rated.length > 0
      ? (rated.reduce((s, b) => s + (b.rating ?? 0), 0) / rated.length).toFixed(1)
      : null;
  const best = rated.reduce<number | null>(
    (m, b) => (m == null || (b.rating ?? 0) > m ? b.rating : m),
    null,
  );

  const fmtDate = (d: string | null) =>
    d ? format(wallDate(d), "d MMM yyyy", { locale: es }) : null;

  return (
    <>
      <PageHeader
        title={coffee.name}
        subtitle={coffee.roaster ?? undefined}
        backHref="/coffees"
        action={
          <Button asChild variant="outline" size="sm">
            <Link href={`/coffees/${coffee.id}/edit`}>
              <Pencil className="h-4 w-4" /> Editar
            </Link>
          </Button>
        }
      />

      <div className="flex flex-col gap-4">
        {(coffee.process || coffee.roast_level || coffee.finished) && (
          <div className="flex flex-wrap gap-1.5">
            {coffee.finished && <Badge tone="muted">Acabado</Badge>}
            {coffee.process && <Badge tone="tint">{coffee.process}</Badge>}
            {coffee.roast_level && <Badge tone="muted">Tueste {coffee.roast_level.toLowerCase()}</Badge>}
          </div>
        )}

        {!coffee.finished && coffee.roast_date && (
          <Card className="reveal py-4">
            <h2 className="mb-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">
              Ventana de frescura
            </h2>
            <RoastFreshnessBar roastDate={coffee.roast_date} />
          </Card>
        )}

        <Card className="divide-y divide-border/75 py-1.5">
          <Info label="Origen" value={coffee.origin_country} />
          <Info label="Región" value={coffee.region} />
          <Info label="Tostado" value={fmtDate(coffee.roast_date)} />
          <Info label="Comprado" value={fmtDate(coffee.purchase_date)} />
          <Info label="Abierto" value={fmtDate(coffee.open_date)} />
        </Card>

        {coffee.notes && (
          <Card>
            <h2 className="mb-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">
              Notas del tostador
            </h2>
            <p className="border-l-2 border-border-strong/50 pl-3.5 text-sm leading-relaxed text-foreground">
              {coffee.notes}
            </p>
          </Card>
        )}

        {rated.length > 0 && (
          <Card className="overflow-hidden p-0">
            <div className="grid grid-cols-3 divide-x divide-border/75 text-center tabular-nums">
              <div className="px-3 py-3.5">
                <div className="font-display text-2xl font-medium leading-none text-foreground">
                  {brews.length}
                </div>
                <div className="mt-1 text-[11px] text-muted">Preparaciones</div>
              </div>
              <div className="px-3 py-3.5">
                <div className="font-display text-2xl font-medium leading-none text-foreground">
                  {avg ?? "—"}
                </div>
                <div className="mt-1 text-[11px] text-muted">Promedio</div>
              </div>
              <div className="px-3 py-3.5">
                <div className="font-display text-2xl font-medium leading-none text-accent">
                  {best != null ? `${best}/10` : "—"}
                </div>
                <div className="mt-1 text-[11px] text-muted">Mejor</div>
              </div>
            </div>
          </Card>
        )}

        <section>
          <h2 className="mb-3 px-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">
            Preparaciones {brews.length > 0 && `(${brews.length})`}
          </h2>
          {brews.length === 0 ? (
            <p className="rounded-3xl border border-dashed border-border bg-surface/50 px-4 py-6 text-center text-sm text-muted">
              Todavía no has preparado este café.
            </p>
          ) : (
            <RecipeEvolution groups={buildRecipes(brews)} />
          )}
        </section>

        <form action={setCoffeeFinished}>
          <input type="hidden" name="id" value={coffee.id} />
          <input
            type="hidden"
            name="finished"
            value={(!coffee.finished).toString()}
          />
          <Button type="submit" variant="outline" className="w-full">
            {coffee.finished ? (
              <>
                <ArchiveRestore className="h-4 w-4" /> Marcar como disponible
              </>
            ) : (
              <>
                <Archive className="h-4 w-4" /> Marcar como acabado
              </>
            )}
          </Button>
        </form>

        <ConfirmDelete
          action={deleteCoffee}
          id={coffee.id}
          triggerLabel="Eliminar café"
          title="¿Eliminar este café?"
          description="Se borrará de forma permanente. Las preparaciones asociadas quedarán sin café asignado."
        />
      </div>
    </>
  );
}
