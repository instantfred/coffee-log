"use client";

import { useId, useState } from "react";
import Link from "next/link";
import { RecipeEvolution } from "@/components/recipe-evolution";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Field, Select } from "@/components/ui/field";
import { formatGrind, formatRatio, formatTime, methodName } from "@/lib/domain";
import { analyzeRecipe } from "@/lib/recipe-analysis";
import type { BrewWithCoffee } from "@/lib/types";

export function AnalysisExplorer({ brews }: { brews: BrewWithCoffee[] }) {
  const coffees = [
    ...new Map(
      brews.flatMap((b) => (b.coffee ? [[b.coffee.id, b.coffee] as const] : [])),
    ).values(),
  ];
  const [coffeeId, setCoffeeId] = useState(coffees[0]?.id ?? "");
  const methods = [
    ...new Set(brews.filter((b) => b.coffee?.id === coffeeId).map((b) => b.method)),
  ];
  const [selectedMethod, setMethod] = useState(methods[0] ?? "");
  const method = methods.includes(selectedMethod)
    ? selectedMethod
    : (methods[0] ?? "");
  const { group, best, latest, previous, ratedCount } = analyzeRecipe(
    brews,
    coffeeId,
    method,
  );

  if (!coffees.length)
    return (
      <Card>
        <p className="text-sm text-muted">
          Asocia un café a tus preparaciones para comparar recetas y seguir su
          evolución.
        </p>
        <Link className="mt-3 inline-block text-sm font-medium text-primary underline" href="/brews">
          Ver preparaciones
        </Link>
      </Card>
    );

  return (
    <section className="flex flex-col gap-4" aria-label="Explorar recetas">
      <div>
        <h2 className="font-semibold tracking-tight">
          Tu receta, intento a intento
        </h2>
        <p className="mt-0.5 text-sm text-muted">
          Compara preparaciones del mismo café y método.
        </p>
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Field label="Café" htmlFor="analysis-coffee">
          <Select
            id="analysis-coffee"
            value={coffeeId}
            onChange={(e) => setCoffeeId(e.target.value)}
          >
            {coffees.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
                {c.roaster ? ` · ${c.roaster}` : ""}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Método" htmlFor="analysis-method">
          <Select
            id="analysis-method"
            value={method}
            onChange={(e) => setMethod(e.target.value)}
          >
            {methods.map((m) => (
              <option key={m} value={m}>
                {methodName(m)}
              </option>
            ))}
          </Select>
        </Field>
      </div>

      <Card className="overflow-hidden border-accent/25 p-0">
        <div className="flex items-start justify-between gap-3 px-5 pt-5">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-accent">
              Receta de referencia
            </p>
            <h3 className="font-display mt-0.5 text-2xl font-medium leading-tight tracking-tight">
              Tu receta para repetir
            </h3>
          </div>
          {best && (
            <div className="shrink-0 rounded-2xl bg-accent/10 px-3 py-1.5 text-center tabular-nums">
              <div className="font-display text-2xl font-semibold leading-none text-accent">
                {best.rating}
              </div>
              <div className="mt-0.5 text-[10px] leading-none text-muted">/10</div>
            </div>
          )}
        </div>
        {best ? (
          <>
            <p className="mt-2 px-5 text-xs leading-relaxed text-muted">
              La mejor calificada entre {ratedCount}{" "}
              {ratedCount === 1
                ? "preparación calificada"
                : "preparaciones calificadas"}
              .{" "}
              {ratedCount < 3
                ? "Aún tienes pocos registros para comparar."
                : "En caso de empate, mostramos la más reciente."}
            </p>
            <dl className="mt-4 grid grid-cols-2 divide-x divide-y divide-border/75 border-y border-border/75 bg-surface-muted/35 text-sm tabular-nums">
              {(
                [
                  [
                    "Café / agua",
                    `${best.dose_g == null ? "—" : `${best.dose_g} g`} / ${best.water_g == null ? "—" : `${best.water_g} g`}`,
                  ],
                  ["Ratio", formatRatio(best.ratio)],
                  [
                    "Temperatura",
                    best.water_temp_c == null ? "—" : `${best.water_temp_c} °C`,
                  ],
                  ["Tiempo", formatTime(best.total_time_seconds)],
                  ["Molienda", formatGrind(best)],
                ] as const
              ).map(([label, value]) => (
                <div
                  key={label}
                  className={
                    label === "Molienda"
                      ? "col-span-2 px-5 py-3"
                      : "px-5 py-3"
                  }
                >
                  <dt className="text-[11px] text-muted">{label}</dt>
                  <dd className="mt-0.5 font-mono text-sm font-semibold text-foreground">
                    {value}
                  </dd>
                </div>
              ))}
            </dl>
            <div className="flex flex-wrap gap-2 px-5 py-4">
              <Button asChild size="sm" variant="accent">
                <Link href={`/brews/new?from=${best.id}`}>Repetir receta</Link>
              </Button>
              <Button asChild size="sm" variant="outline">
                <Link href={`/brews/${best.id}`}>Ver preparación</Link>
              </Button>
            </div>
          </>
        ) : (
          <p className="px-5 pb-5 pt-2 text-sm text-muted">
            Califica una preparación de esta receta para identificar tu favorita.
          </p>
        )}
      </Card>

      {latest && (
        <Card>
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">
            Último intento
          </p>
          <p className="font-display mt-1.5 text-2xl font-medium leading-none tabular-nums">
            {previous
              ? `${previous.rating ?? "Sin nota"} → ${latest.rating ?? "Sin nota"}`
              : latest.rating != null
                ? `${latest.rating}/10`
                : "Sin calificar"}
            {previous && (
              <span className="ml-2 font-sans text-xs font-normal text-muted">
                anterior → último
              </span>
            )}
          </p>
          {best && latest.id !== best.id && (
            <>
              <p className="mt-1 text-xs text-muted tabular-nums">
                Tu mejor preparación recibió {best.rating}/10.
              </p>
              <div className="mt-3 overflow-x-auto">
                <table className="w-full text-left text-xs tabular-nums">
                  <caption className="mb-2 text-left font-medium">
                    Mejor receta frente al último intento
                  </caption>
                  <thead>
                    <tr className="text-muted">
                      <th className="py-2 font-medium">Parámetro</th>
                      <th className="font-medium">Mejor</th>
                      <th className="font-medium">Último</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(
                      [
                        [
                          "Ratio",
                          formatRatio(best.ratio),
                          formatRatio(latest.ratio),
                        ],
                        [
                          "Temperatura",
                          best.water_temp_c == null
                            ? "—"
                            : `${best.water_temp_c} °C`,
                          latest.water_temp_c == null
                            ? "—"
                            : `${latest.water_temp_c} °C`,
                        ],
                        [
                          "Tiempo",
                          formatTime(best.total_time_seconds),
                          formatTime(latest.total_time_seconds),
                        ],
                        ["Molienda", formatGrind(best), formatGrind(latest)],
                      ] as const
                    ).map(([label, before, after]) => (
                      <tr key={label} className="border-t border-border">
                        <th className="py-2 pr-2 font-normal text-muted">
                          {label}
                        </th>
                        <td className="pr-2">{before}</td>
                        <td
                          className={
                            before !== after ? "font-semibold text-accent" : ""
                          }
                        >
                          {after}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
          {group && group.attempts.at(-1)!.changes.length > 0 && (
            <div className="mt-3">
              <p className="text-xs text-muted">
                Cambios frente al intento anterior:
              </p>
              <ul className="mt-1 space-y-1 text-xs tabular-nums">
                {group.attempts.at(-1)!.changes.map((c) => (
                  <li key={c.label}>
                    <span className="text-muted">{c.label}:</span>{" "}
                    <span className="font-medium">
                      {c.from} → {c.to}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
          <Link
            className="mt-3 inline-block text-sm font-medium text-primary underline underline-offset-4"
            href={`/brews/${latest.id}`}
          >
            {latest.rating == null
              ? "Calificar preparación"
              : "Ver último intento"}
          </Link>
        </Card>
      )}

      {group && (
        <Card>
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-muted">
            Tendencia
          </p>
          <h3 className="font-display mb-3 mt-0.5 text-xl font-medium tracking-tight">
            Evolución de tus calificaciones
          </h3>
          <TrendChart brews={group.attempts.map((a) => a.brew)} />
          <p className="mb-4 mt-2 text-xs leading-relaxed text-muted">
            Cada punto es una preparación calificada. Los huecos indican intentos
            sin nota. Los cambios registrados describen lo que hiciste; no prueban
            qué causó el resultado.
          </p>
          <details className="group">
            <summary className="cursor-pointer text-sm font-medium text-primary hover:underline">
              Ver intentos y cambios ({group.attempts.length})
            </summary>
            <div className="mt-4">
              <RecipeEvolution groups={[group]} />
            </div>
          </details>
        </Card>
      )}
    </section>
  );
}

function TrendChart({ brews }: { brews: BrewWithCoffee[] }) {
  const gradId = useId();
  const x = (i: number) =>
    brews.length === 1 ? 165 : 32 + (i * 268) / (brews.length - 1);
  const y = (rating: number) => 122 - (rating - 1) * 11;
  const baselineY = 122;

  const maxRating = brews.reduce<number>(
    (max, b) => (b.rating != null && b.rating > max ? b.rating : max),
    -1,
  );

  // Build contiguous rated segments so unrated gaps stay honest while contiguous runs get a soft area fill.
  const segments: Array<Array<{ idx: number; rating: number }>> = [];
  for (let i = 0; i < brews.length; i++) {
    const r = brews[i].rating;
    if (r == null) continue;
    if (i === 0 || brews[i - 1].rating == null) {
      segments.push([{ idx: i, rating: r }]);
    } else {
      segments[segments.length - 1].push({ idx: i, rating: r });
    }
  }

  return (
    <svg
      viewBox="0 0 320 150"
      className="w-full text-accent"
      role="img"
      aria-label={`Calificaciones por intento: ${brews
        .map((b, i) => `${i + 1}: ${b.rating ?? "sin nota"}`)
        .join(", ")}`}
    >
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="currentColor" stopOpacity="0.22" />
          <stop offset="100%" stopColor="currentColor" stopOpacity="0.01" />
        </linearGradient>
      </defs>

      {[1, 5, 10].map((r) => (
        <g key={r}>
          <line
            x1="26"
            x2="308"
            y1={y(r)}
            y2={y(r)}
            stroke="currentColor"
            strokeDasharray="3 3"
            opacity="0.18"
          />
          <text
            x="4"
            y={y(r) + 3.5}
            fontSize="10"
            fill="currentColor"
            opacity="0.7"
          >
            {r}
          </text>
        </g>
      ))}

      {segments.map((seg) => {
        if (seg.length < 2) return null;
        const linePts = seg.map((p) => `${x(p.idx)},${y(p.rating)}`).join(" ");
        const firstX = x(seg[0].idx);
        const lastX = x(seg[seg.length - 1].idx);
        const areaPath = `M ${firstX},${baselineY} L ${seg
          .map((p) => `${x(p.idx)},${y(p.rating)}`)
          .join(" L ")} L ${lastX},${baselineY} Z`;
        return (
          <g key={`seg-${seg[0].idx}`}>
            <path d={areaPath} fill={`url(#${gradId})`} />
            <polyline
              fill="none"
              stroke="currentColor"
              strokeWidth="2.25"
              strokeLinecap="round"
              strokeLinejoin="round"
              points={linePts}
            />
          </g>
        );
      })}

      {brews.map((b, i) => {
        const isPeak = b.rating != null && b.rating === maxRating && maxRating > 0;
        return (
          <g key={b.id}>
            {b.rating != null && (
              <>
                {isPeak && (
                  <>
                    <circle
                      cx={x(i)}
                      cy={y(b.rating)}
                      r="7.5"
                      fill="currentColor"
                      opacity="0.18"
                    />
                    <text
                      x={x(i)}
                      y={Math.max(12, y(b.rating) - 10)}
                      textAnchor="middle"
                      fontSize="10"
                      fontWeight="600"
                      fill="currentColor"
                    >
                      {b.rating}
                    </text>
                  </>
                )}
                <circle
                  cx={x(i)}
                  cy={y(b.rating)}
                  r={isPeak ? "4.5" : "3.75"}
                  fill="currentColor"
                  stroke="var(--color-surface)"
                  strokeWidth="1.5"
                >
                  <title>
                    Intento {i + 1}: {b.rating}/10
                  </title>
                </circle>
              </>
            )}
            {(i === 0 || i === brews.length - 1) && (
              <text
                x={x(i)}
                y="144"
                textAnchor="middle"
                fontSize="10"
                fill="currentColor"
                opacity="0.75"
              >
                #{i + 1}
              </text>
            )}
          </g>
        );
      })}
    </svg>
  );
}
