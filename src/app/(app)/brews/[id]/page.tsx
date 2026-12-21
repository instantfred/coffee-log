import { format } from "date-fns";
import { es } from "date-fns/locale";
import { Clock3, Pencil, Repeat2, Settings2, Thermometer } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { deleteBrew } from "@/app/(app)/brews/actions";
import { ConfirmDelete } from "@/components/confirm-delete";
import { FavoriteRecipeToggle } from "@/components/favorite-recipe-toggle";
import { MethodIcon } from "@/components/method-icon";
import { PageHeader } from "@/components/page-header";
import { QuickBrewRating } from "@/components/quick-brew-rating";
import { SaveCelebration } from "@/components/save-celebration";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { formatGrind, formatRatio, formatTime, methodName, wallDate } from "@/lib/domain";
import { createClient } from "@/lib/supabase/server";
import type { BrewWithCoffee } from "@/lib/types";

export default async function BrewDetailPage({
  params,
  searchParams,
}: {
  searchParams: Promise<{ saved?: string }>;
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { saved } = await searchParams;
  const supabase = await createClient();
  const { data } = await supabase
    .from("brews")
    .select("*, coffee:coffees(id, name, roaster, process)")
    .eq("id", id)
    .maybeSingle();
  if (!data) notFound();
  const brew = data as unknown as BrewWithCoffee;
  const flavors =
    brew.flavor_notes
      ?.split(/[,;·\n]/)
      .map((note) => note.trim())
      .filter(Boolean) ?? [];

  return (
    <>
      {saved === "updated" && <SaveCelebration updated />}
      <PageHeader
        title="Tu taza"
        backHref="/brews"
        action={
          <Button asChild variant="outline" size="sm">
            <Link href={`/brews/${brew.id}/edit`}>
              <Pencil className="h-4 w-4" /> Editar
            </Link>
          </Button>
        }
      />

      <div className="flex flex-col gap-4">
        <section className="ritual-hero reveal rounded-[2rem] p-6 text-[#fff8ee]">
          <div className="relative z-10">
            <QuickBrewRating
              brewId={brew.id}
              initialRating={brew.rating}
              leading={
                <div className="flex items-center gap-2.5 text-sm text-[#edcbb4]">
                  <span className="flex h-10 w-10 items-center justify-center rounded-2xl border border-white/15 bg-white/10">
                    <MethodIcon method={brew.method} />
                  </span>
                  <div className="leading-tight">
                    <div className="text-xs font-semibold uppercase tracking-[0.14em] text-[#f3cf9f]">
                      {methodName(brew.method)}
                    </div>
                    {brew.coffee?.process && (
                      <div className="mt-0.5 text-xs text-[#edcbb4]/85">
                        {brew.coffee.process}
                      </div>
                    )}
                  </div>
                </div>
              }
            />

            <h2 className="font-display mt-6 break-words text-[32px] font-medium leading-[1.12] tracking-tight">
              {brew.coffee ? (
                <Link
                  href={`/coffees/${brew.coffee.id}`}
                  className="decoration-white/40 underline-offset-4 hover:underline"
                >
                  {brew.coffee.name}
                </Link>
              ) : (
                "Café sin asignar"
              )}
            </h2>

            {brew.coffee?.roaster && (
              <p className="mt-1.5 text-sm text-[#edcbb4]">
                {brew.coffee.roaster}
              </p>
            )}

            <p className="mt-5 border-t border-white/15 pt-4 text-xs capitalize text-[#edcbb4]/90">
              {format(wallDate(brew.brewed_at), "EEEE d 'de' MMMM · HH:mm", {
                locale: es,
              })}
            </p>

            <FavoriteRecipeToggle
              brewId={brew.id}
              initialFavorite={Boolean(brew.is_favorite)}
              initialLabel={brew.recipe_label ?? ""}
            />
          </div>
        </section>

        {/* Technical Recipe Sheet */}
        <Card className="reveal overflow-hidden p-0">
          <div className="border-b border-border/75 px-5 py-3">
            <h2 className="text-[11px] font-semibold uppercase tracking-[0.15em] text-muted">
              Ficha técnica de extracción
            </h2>
          </div>

          <div className="grid grid-cols-3 divide-x divide-border/75 bg-surface-muted/35 text-center tabular-nums">
            <div className="px-3 py-4">
              <p className="text-[11px] text-muted">Café</p>
              <p className="mt-1 font-mono text-xl font-semibold text-foreground">
                {brew.dose_g ?? "—"}
                {brew.dose_g != null && (
                  <span className="ml-0.5 text-xs font-normal text-muted">g</span>
                )}
              </p>
            </div>
            <div className="px-3 py-4">
              <p className="text-[11px] text-muted">Agua</p>
              <p className="mt-1 font-mono text-xl font-semibold text-foreground">
                {brew.water_g ?? "—"}
                {brew.water_g != null && (
                  <span className="ml-0.5 text-xs font-normal text-muted">g</span>
                )}
              </p>
            </div>
            <div className="px-3 py-4">
              <p className="text-[11px] text-muted">Ratio</p>
              <p className="mt-1 font-mono text-xl font-semibold text-accent">
                {formatRatio(brew.ratio)}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-x-5 gap-y-2.5 border-t border-border/75 px-5 py-4 text-sm tabular-nums">
            <div className="flex items-center gap-2 font-mono text-xs text-foreground">
              <Thermometer aria-hidden="true" className="h-4 w-4 text-accent" />
              <span>
                <span className="sr-only">Temperatura: </span>
                {brew.water_temp_c != null ? `${brew.water_temp_c} °C` : "Sin temperatura"}
              </span>
            </div>
            <div className="flex items-center gap-2 font-mono text-xs text-foreground">
              <Clock3 aria-hidden="true" className="h-4 w-4 text-accent" />
              <span>
                <span className="sr-only">Tiempo: </span>
                {formatTime(brew.total_time_seconds)}
              </span>
            </div>
            <div className="flex w-full items-start gap-2 pt-0.5 text-xs text-muted">
              <Settings2 aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
              <span className="break-words text-foreground">
                <span className="sr-only">Moledor y molienda: </span>
                {formatGrind(brew)}
              </span>
            </div>
          </div>
        </Card>

        <Button asChild size="lg" variant="accent" className="w-full">
          <Link href={`/brews/new?from=${brew.id}`}>
            <Repeat2 className="h-4 w-4" /> Preparar de nuevo
          </Link>
        </Button>
        <p className="-mt-2 text-center text-xs text-muted">
          La misma receta, una nueva oportunidad de disfrutarla.
        </p>

        {(flavors.length > 0 || brew.comments || brew.satisfaction != null) && (
          <Card className="flex flex-col gap-5">
            {flavors.length > 0 && (
              <div>
                <h2 className="mb-2.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">
                  Notas en taza
                </h2>
                <div className="flex flex-wrap gap-1.5">
                  {flavors.map((note, index) => (
                    <span
                      key={index}
                      className="max-w-full whitespace-normal break-words rounded-full border border-primary/15 bg-tint/70 px-3 py-1 text-xs font-medium text-primary"
                    >
                      {note}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {brew.comments && (
              <div>
                <h2 className="mb-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">
                  Tus comentarios
                </h2>
                <p className="whitespace-pre-wrap break-words border-l-2 border-border-strong/50 pl-3.5 text-sm leading-relaxed text-foreground">
                  {brew.comments}
                </p>
              </div>
            )}

            {brew.satisfaction != null && (
              <p className="text-xs text-muted">
                Satisfacción registrada:{" "}
                <span className="font-mono font-medium text-foreground">
                  {brew.satisfaction}/5
                </span>
              </p>
            )}
          </Card>
        )}

        <ConfirmDelete
          action={deleteBrew}
          id={brew.id}
          triggerLabel="Eliminar preparación"
          title="¿Eliminar esta preparación?"
          description="Se borrará de forma permanente. Esta acción no se puede deshacer."
        />
      </div>
    </>
  );
}
