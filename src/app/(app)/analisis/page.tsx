import Link from "next/link";
import { AnalysisExplorer } from "@/components/analysis-explorer";
import { EmptyState } from "@/components/empty-state";
import { MethodIcon } from "@/components/method-icon";
import { PageHeader } from "@/components/page-header";
import { Card } from "@/components/ui/card";
import { analyzeBrews } from "@/lib/analysis";
import { methodName } from "@/lib/domain";
import { createClient } from "@/lib/supabase/server";
import type { BrewWithCoffee } from "@/lib/types";

export default async function AnalisisPage() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("brews")
    .select("*, coffee:coffees(id, name, roaster, process)")
    .order("brewed_at", { ascending: false })
    .limit(500);
  if (error) {
    throw new Error("No se pudieron cargar las preparaciones para el análisis.");
  }
  const brews = (data ?? []) as unknown as BrewWithCoffee[];
  const a = analyzeBrews(brews);
  const recent = brews.filter((b) => b.rating != null).slice(0, 10);
  const good = recent.filter((b) => b.rating! >= 8).length;

  return (
    <>
      <PageHeader
        title="Análisis"
        subtitle="Descubre qué repetir y sigue la evolución de tus recetas."
      />
      {brews.length === 0 ? (
        <EmptyState
          icon="sparkles"
          title="Tu primera taza es el comienzo"
          description="Registra una preparación y califícala para empezar a explorar tus recetas."
          actionLabel="Registrar preparación"
          actionHref="/brews/new"
        />
      ) : (
        <div className="flex flex-col gap-6">
          {recent.length > 0 && (
            <Card className="flex items-center gap-4 py-4">
              <div className="shrink-0 rounded-2xl bg-good-soft px-3.5 py-2 text-center tabular-nums">
                <div className="font-display text-2xl font-semibold leading-none text-good">
                  {good}/{recent.length}
                </div>
                <div className="mt-0.5 text-[10px] font-medium text-good/80">
                  8+ pts
                </div>
              </div>
              <div className="min-w-0">
                <p className="text-sm font-medium text-foreground">
                  {good} de tus últimas {recent.length} tazas calificadas recibieron 8 o más.
                </p>
                <p className="mt-0.5 text-xs text-muted">
                  {a.ratedBrews} de {a.totalBrews} preparaciones tienen calificación.
                  {recent.length < 3
                    ? " Una primera referencia; sigue registrando para comparar."
                    : ""}
                </p>
              </div>
            </Card>
          )}

          <AnalysisExplorer brews={brews} />

          {a.methods.length > 0 && (
            <section>
              <h2 className="mb-1 px-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">
                Qué métodos disfrutas
              </h2>
              <p className="mb-3 px-1 text-xs text-muted">
                Promedios de tu historial; los cafés y recetas pueden ser distintos.
              </p>
              <Card className="flex flex-col gap-4">
                {a.methods.map((m) => {
                  const rated = brews.filter(
                    (b) => b.method === m.method && b.rating != null,
                  );
                  return (
                    <div key={m.method}>
                      <RatingBar
                        label={methodName(m.method)}
                        avg={m.avgRating}
                        detail={`${m.ratedCount} calificadas de ${m.count}`}
                        leading={
                          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl border border-primary/10 bg-tint/70 text-primary">
                            <MethodIcon method={m.method} className="h-3.5 w-3.5" />
                          </span>
                        }
                      />
                      {rated.length > 0 && (
                        <div
                          className="mt-2 flex h-1.5 overflow-hidden rounded-full bg-surface-muted"
                          role="img"
                          aria-label={`Distribución: ${rated.filter((b) => b.rating! < 5).length} notas de 1 a 4, ${rated.filter((b) => b.rating! >= 5 && b.rating! < 8).length} de 5 a 7, ${rated.filter((b) => b.rating! >= 8).length} de 8 a 10`}
                        >
                          {[
                            [1, 4, "bg-bad"],
                            [5, 7, "bg-mid"],
                            [8, 10, "bg-good"],
                          ].map(([min, max, color]) => (
                            <span
                              key={min}
                              className={String(color)}
                              style={{
                                width: `${(rated.filter((b) => b.rating! >= Number(min) && b.rating! <= Number(max)).length / rated.length) * 100}%`,
                              }}
                            />
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
                <p className="text-xs text-muted">
                  Distribución: rojo 1–4 · ámbar 5–7 · verde 8–10. Con pocos registros, el promedio es una referencia inicial.
                </p>
              </Card>
            </section>
          )}

          {a.coffees.length > 0 && (
            <section>
              <h2 className="mb-2.5 px-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">
                Tus cafés mejor calificados
              </h2>
              <Card className="divide-y divide-border/75 overflow-hidden p-0">
                {a.coffees.map((c) => (
                  <Link
                    key={c.id}
                    href={`/coffees/${c.id}`}
                    className="block px-5 py-4 transition-colors hover:bg-surface-muted/50 focus-visible:outline-2 focus-visible:outline-accent"
                  >
                    <RatingBar
                      label={c.key}
                      avg={c.avgRating}
                      detail={`${c.count} preparaciones calificadas · Ver café →`}
                    />
                  </Link>
                ))}
              </Card>
            </section>
          )}

          {a.processes.length > 0 && (
            <section>
              <h2 className="mb-2.5 px-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">
                Tus gustos por proceso
              </h2>
              <Card className="flex flex-col gap-4">
                {a.processes.map((p) => {
                  const coffees = new Set(
                    brews
                      .filter((b) => b.coffee?.process === p.key && b.rating != null)
                      .map((b) => b.coffee!.id),
                  ).size;
                  return (
                    <RatingBar
                      key={p.key}
                      label={p.key}
                      avg={p.avgRating}
                      detail={`${p.count} preparaciones calificadas · ${coffees} ${coffees === 1 ? "café" : "cafés"}`}
                    />
                  );
                })}
                <p className="text-xs text-muted">
                  Un solo café puede influir mucho en un proceso. Estas comparaciones describen tu historial y no aíslan el efecto del proceso.
                </p>
              </Card>
            </section>
          )}

          <p className="text-center text-xs text-muted">
            Los rankings de cafés y procesos incluyen al menos 2 preparaciones calificadas por grupo.
          </p>
        </div>
      )}
    </>
  );
}

function RatingBar({
  label,
  avg,
  detail,
  leading,
}: {
  label: string;
  avg: number | null;
  detail: string;
  leading?: React.ReactNode;
}) {
  return (
    <div>
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2.5">
          {leading}
          <span className="truncate text-sm font-medium text-foreground">
            {label}
          </span>
        </div>
        <span className="shrink-0 font-display text-lg font-semibold leading-none tabular-nums text-primary">
          {avg == null ? (
            <span className="font-sans text-xs font-normal text-muted">
              Sin nota
            </span>
          ) : (
            <>
              {avg}
              <span className="ml-0.5 font-sans text-[10px] font-normal text-muted">
                /10
              </span>
            </>
          )}
        </span>
      </div>
      {avg != null && (
        <div
          className="mt-2 h-1.5 overflow-hidden rounded-full bg-surface-muted"
          aria-hidden="true"
        >
          <div
            className="h-full rounded-full bg-accent/75"
            style={{ width: `${Math.min(100, Math.max(0, (avg / 10) * 100))}%` }}
          />
        </div>
      )}
      <p className="mt-1.5 text-xs text-muted">{detail}</p>
    </div>
  );
}
