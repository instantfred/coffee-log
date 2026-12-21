"use client";

import { format } from "date-fns";
import { es } from "date-fns/locale";
import { Bookmark, Repeat2, Search, Tag, X } from "lucide-react";
import Link from "next/link";
import { useState, useTransition } from "react";
import { setFavoriteRecipe } from "@/app/(app)/brews/recipe-actions";
import { MethodIcon } from "@/components/method-icon";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Select } from "@/components/ui/field";
import {
  formatGrind,
  formatRatio,
  formatTime,
  methodName,
  ratingTone,
  wallDate,
  type MethodKey,
} from "@/lib/domain";
import {
  consolidateSavedRecipes,
  filterBrews,
  MAX_RECIPE_LABEL_LENGTH,
  removeFavoriteRecipe,
  toFavoriteRecipesMap,
  upsertFavoriteRecipe,
  type FavoriteRecipeMeta,
} from "@/lib/favorite-recipes";
import type { BrewWithCoffee } from "@/lib/types";
import { cn } from "@/lib/utils";

const SCORE_TONE_CLASS: Record<ReturnType<typeof ratingTone>, string> = {
  good: "text-good",
  mid: "text-mid",
  bad: "text-bad",
  muted: "text-muted",
};

export function BrewsExplorer({
  brews,
  initialFavorites,
  favoriteMethods,
  initialTab = "history",
}: {
  brews: BrewWithCoffee[];
  initialFavorites: FavoriteRecipeMeta[];
  favoriteMethods: MethodKey[];
  initialTab?: "history" | "recipes";
}) {
  const [tab, setTab] = useState<"history" | "recipes">(initialTab);
  const [favorites, setFavorites] =
    useState<FavoriteRecipeMeta[]>(initialFavorites);
  const [editingLabelId, setEditingLabelId] = useState<string | null>(null);
  const [labelDraft, setLabelDraft] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [, startTransition] = useTransition();

  // History filters
  const [query, setQuery] = useState("");
  const [methodFilter, setMethodFilter] = useState<string>("all");
  const [coffeeFilter, setCoffeeFilter] = useState<string>("all");
  const [qualityFilter, setQualityFilter] = useState<"all" | "top" | "unrated">(
    "all",
  );

  // Recipes tab filters
  const [recipeMethodFilter, setRecipeMethodFilter] = useState<string>("all");
  const [recipeCoffeeFilter, setRecipeCoffeeFilter] = useState<string>("all");

  const favMap = toFavoriteRecipesMap(favorites);
  const savedRecipes = consolidateSavedRecipes(brews, favorites);

  // Order method filter chips with user's favorite methods first, then any other used methods.
  const usedMethods = new Set(brews.map((b) => b.method));
  const methodChips = [
    ...favoriteMethods.filter((m) => usedMethods.has(m)),
    ...[...usedMethods].filter((m) => !favoriteMethods.includes(m as MethodKey)),
  ];

  const coffees = [
    ...new Map(
      brews.flatMap((b) =>
        b.coffee ? [[b.coffee.id, b.coffee] as const] : [],
      ),
    ).values(),
  ];
  const hasUnassignedBrews = brews.some((b) => b.coffee_id == null);

  const filteredHistory = filterBrews(brews, {
    query,
    method: methodFilter,
    coffeeId: coffeeFilter,
    quality: qualityFilter,
    recipeLabelsById: favMap,
  });

  const hasActiveFilters =
    query.trim() !== "" ||
    methodFilter !== "all" ||
    coffeeFilter !== "all" ||
    qualityFilter !== "all";

  const recipeMethods = [...new Set(savedRecipes.map((r) => r.method))];
  const recipeCoffees = [
    ...new Map(
      savedRecipes.flatMap((r) =>
        r.coffee_id && r.coffee_name
          ? [[r.coffee_id, r.coffee_name] as const]
          : [],
      ),
    ).entries(),
  ];

  const filteredRecipes = savedRecipes.filter((r) => {
    if (recipeMethodFilter !== "all" && r.method !== recipeMethodFilter) {
      return false;
    }
    if (recipeCoffeeFilter !== "all" && r.coffee_id !== recipeCoffeeFilter) {
      return false;
    }
    return true;
  });

  function toggleFavorite(brewId: string) {
    const currentlyFav = Object.prototype.hasOwnProperty.call(favMap, brewId);
    const previous = favorites;
    const next = currentlyFav
      ? removeFavoriteRecipe(favorites, brewId)
      : upsertFavoriteRecipe(favorites, brewId);

    setFavorites(next);
    setError(null);
    if (currentlyFav && editingLabelId === brewId) {
      setEditingLabelId(null);
    }

    startTransition(async () => {
      const result = await setFavoriteRecipe(brewId, !currentlyFav);
      if (result.error) {
        setFavorites(previous);
        setError(result.error);
      } else if (result.recipe) {
        setFavorites((curr) =>
          result.recipe!.is_favorite
            ? upsertFavoriteRecipe(
                curr,
                result.recipe!.id,
                result.recipe!.recipe_label,
              )
            : removeFavoriteRecipe(curr, result.recipe!.id),
        );
      }
    });
  }

  function saveLabel(brewId: string) {
    const cleaned = labelDraft.trim().slice(0, MAX_RECIPE_LABEL_LENGTH);
    const previous = favorites;
    const next = upsertFavoriteRecipe(favorites, brewId, cleaned);
    setFavorites(next);
    setEditingLabelId(null);
    setError(null);

    startTransition(async () => {
      const result = await setFavoriteRecipe(brewId, true, cleaned);
      if (result.error) {
        setFavorites(previous);
        setError(result.error);
      } else if (result.recipe) {
        setFavorites((curr) =>
          upsertFavoriteRecipe(
            curr,
            result.recipe!.id,
            result.recipe!.recipe_label,
          ),
        );
      }
    });
  }

  function clearHistoryFilters() {
    setQuery("");
    setMethodFilter("all");
    setCoffeeFilter("all");
    setQualityFilter("all");
  }

  return (
    <div className="flex flex-col gap-4">
      {/* Segmented Switch: Historial vs Mis recetas */}
      <div
        role="tablist"
        aria-label="Vista de registros"
        className="grid grid-cols-2 gap-1 rounded-2xl border border-border bg-surface-muted p-1"
      >
        <button
          type="button"
          role="tab"
          aria-selected={tab === "history"}
          onClick={() => setTab("history")}
          className={cn(
            "cursor-pointer rounded-xl py-2 text-xs font-semibold tabular-nums transition-all",
            tab === "history"
              ? "bg-surface text-foreground shadow-sm"
              : "text-muted hover:text-foreground",
          )}
        >
          Historial ({brews.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === "recipes"}
          onClick={() => setTab("recipes")}
          className={cn(
            "inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-semibold tabular-nums transition-all",
            tab === "recipes"
              ? "bg-surface text-primary shadow-sm"
              : "text-muted hover:text-foreground",
          )}
        >
          <Bookmark
            aria-hidden="true"
            className="h-3.5 w-3.5 text-accent"
            fill="currentColor"
          />
          <span>Mis recetas ({savedRecipes.length})</span>
        </button>
      </div>

      {error && (
        <p role="alert" className="rounded-2xl bg-bad/10 px-4 py-2.5 text-xs text-bad">
          {error}
        </p>
      )}

      {tab === "history" ? (
        <>
          {/* Search & Compact Filters */}
          <div className="flex flex-col gap-2.5">
            <div className="relative">
              <Search
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-muted"
              />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Buscar café, tostador, nota o etiqueta…"
                aria-label="Buscar en tus preparaciones"
                className="h-11 w-full rounded-2xl border border-border bg-surface pr-9 pl-10 text-base text-foreground shadow-[var(--shadow-field)] transition-colors placeholder:text-muted/65 hover:border-border-strong/70 focus-visible:border-accent focus-visible:ring-2 focus-visible:ring-accent/25 focus-visible:outline-none sm:text-sm"
              />
              {query && (
                <button
                  type="button"
                  aria-label="Borrar búsqueda"
                  onClick={() => setQuery("")}
                  className="absolute top-1/2 right-2.5 flex h-7 w-7 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full text-muted hover:bg-surface-muted hover:text-foreground"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            {/* Method & Rating Filter Chips */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 whitespace-nowrap [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              <button
                type="button"
                aria-pressed={methodFilter === "all"}
                onClick={() => setMethodFilter("all")}
                className={cn(
                  "cursor-pointer rounded-full border px-3 py-1 text-xs font-medium transition-colors",
                  methodFilter === "all"
                    ? "border-primary bg-tint text-primary"
                    : "border-border bg-surface text-muted hover:border-border-strong hover:text-foreground",
                )}
              >
                Todos
              </button>
              {methodChips.map((m) => {
                const active = methodFilter === m;
                return (
                  <button
                    key={m}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setMethodFilter(active ? "all" : m)}
                    className={cn(
                      "cursor-pointer rounded-full border px-3 py-1 text-xs font-medium transition-colors",
                      active
                        ? "border-primary bg-tint text-primary"
                        : "border-border bg-surface text-muted hover:border-border-strong hover:text-foreground",
                    )}
                  >
                    {methodName(m)}
                  </button>
                );
              })}

              <span
                aria-hidden="true"
                className="mx-0.5 h-3.5 w-px shrink-0 bg-border"
              />

              <button
                type="button"
                aria-pressed={qualityFilter === "top"}
                onClick={() =>
                  setQualityFilter(qualityFilter === "top" ? "all" : "top")
                }
                className={cn(
                  "cursor-pointer rounded-full border px-3 py-1 text-xs font-medium transition-colors",
                  qualityFilter === "top"
                    ? "border-good bg-good/15 text-good"
                    : "border-border bg-surface text-muted hover:text-foreground",
                )}
              >
                8+ pts
              </button>

              <button
                type="button"
                aria-pressed={qualityFilter === "unrated"}
                onClick={() =>
                  setQualityFilter(
                    qualityFilter === "unrated" ? "all" : "unrated",
                  )
                }
                className={cn(
                  "cursor-pointer rounded-full border px-3 py-1 text-xs font-medium transition-colors",
                  qualityFilter === "unrated"
                    ? "border-accent bg-accent/15 text-accent"
                    : "border-border bg-surface text-muted hover:text-foreground",
                )}
              >
                Sin calificar
              </button>
            </div>

            {/* Coffee selector + active counter / reset */}
            {(coffees.length > 0 || hasActiveFilters) && (
              <div className="flex flex-wrap items-center justify-between gap-2">
                {coffees.length > 0 ? (
                  <Select
                    compact
                    wrapperClassName="max-w-[14.5rem]"
                    value={coffeeFilter}
                    onChange={(e) => setCoffeeFilter(e.target.value)}
                    aria-label="Filtrar por café"
                    className="truncate"
                  >
                    <option value="all">
                      Todos los cafés ({coffees.length})
                    </option>
                    {coffees.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                        {c.roaster ? ` · ${c.roaster}` : ""}
                      </option>
                    ))}
                    {hasUnassignedBrews && (
                      <option value="unassigned">Sin café asignado</option>
                    )}
                  </Select>
                ) : (
                  <span />
                )}

                {hasActiveFilters ? (
                  <div className="flex items-center gap-2 text-xs tabular-nums">
                    <span className="text-muted">
                      {filteredHistory.length} de {brews.length}
                    </span>
                    <button
                      type="button"
                      onClick={clearHistoryFilters}
                      className="cursor-pointer font-medium text-primary hover:underline"
                    >
                      Limpiar filtros
                    </button>
                  </div>
                ) : (
                  <span className="text-xs text-muted">
                    Toca el marcador para guardar como receta
                  </span>
                )}
              </div>
            )}
          </div>

          {filteredHistory.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-border bg-surface/60 px-5 py-8 text-center">
              <p className="text-sm font-medium text-foreground">
                Sin coincidencias
              </p>
              <p className="mt-1 text-xs text-muted">
                Ninguna preparación coincide con la búsqueda o los filtros
                activos.
              </p>
              <button
                type="button"
                onClick={clearHistoryFilters}
                className="mt-3 cursor-pointer text-xs font-medium text-primary hover:underline"
              >
                Mostrar todas las preparaciones
              </button>
            </div>
          ) : (
            <Card className="divide-y divide-border/75 overflow-hidden p-0">
              {filteredHistory.map((brew) => {
                const isFav = Object.prototype.hasOwnProperty.call(
                  favMap,
                  brew.id,
                );
                const recipeLabel = favMap[brew.id] ?? "";
                const notes = brew.flavor_notes
                  ? brew.flavor_notes
                      .split(/[,;·]/)
                      .map((n) => n.trim())
                      .filter(Boolean)
                      .slice(0, 3)
                  : [];

                return (
                  <div
                    key={brew.id}
                    className="group flex items-center gap-2.5 px-4 py-3.5 transition-colors hover:bg-surface-muted/50"
                  >
                    <Link
                      href={`/brews/${brew.id}`}
                      className="flex min-w-0 flex-1 items-center gap-3 focus-visible:outline-none"
                    >
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-border/80 bg-surface-muted/70 text-primary transition-colors group-hover:bg-tint/80">
                        <MethodIcon method={brew.method} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <span className="truncate text-[15px] font-semibold tracking-tight text-foreground">
                            {brew.coffee?.name ?? methodName(brew.method)}
                          </span>
                          {isFav && (
                            <span className="max-w-28 shrink-0 truncate rounded-full border border-primary/15 bg-tint px-2 py-0.5 text-[10px] font-semibold text-primary">
                              {recipeLabel || "Receta"}
                            </span>
                          )}
                        </div>
                        <div className="mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs text-muted tabular-nums">
                          <span>{methodName(brew.method)}</span>
                          {brew.ratio != null && (
                            <span className="font-mono">· {formatRatio(brew.ratio)}</span>
                          )}
                          <span>
                            ·{" "}
                            {format(wallDate(brew.brewed_at), "d MMM", {
                              locale: es,
                            })}
                          </span>
                        </div>
                        {notes.length > 0 && (
                          <p className="mt-1 truncate text-xs text-primary/85">
                            {notes.join(" · ")}
                          </p>
                        )}
                      </div>
                    </Link>

                    <div className="flex shrink-0 items-center gap-2">
                      {brew.rating != null && (
                        <div className="text-right tabular-nums">
                          <div
                            className={cn(
                              "font-display text-2xl font-semibold leading-none",
                              SCORE_TONE_CLASS[ratingTone(brew.rating)],
                            )}
                          >
                            {brew.rating}
                          </div>
                          <div className="mt-0.5 text-[10px] leading-none text-muted">
                            /10
                          </div>
                        </div>
                      )}
                      <button
                        type="button"
                        aria-pressed={isFav}
                        aria-label={
                          isFav
                            ? "Quitar de Mis recetas"
                            : "Guardar en Mis recetas"
                        }
                        title={
                          isFav
                            ? "Quitar de Mis recetas"
                            : "Guardar en Mis recetas"
                        }
                        onClick={() => toggleFavorite(brew.id)}
                        className={cn(
                          "flex h-9 w-9 cursor-pointer items-center justify-center rounded-xl transition-colors active:scale-95",
                          isFav
                            ? "bg-tint text-accent"
                            : "text-muted/65 hover:bg-surface-muted hover:text-primary",
                        )}
                      >
                        <Bookmark
                          className="h-4 w-4"
                          fill={isFav ? "currentColor" : "none"}
                        />
                      </button>
                    </div>
                  </div>
                );
              })}
            </Card>
          )}
        </>
      ) : (
        /* Consolidated Mis Recetas Tab */
        <div className="flex flex-col gap-3.5">
          {savedRecipes.length > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 whitespace-nowrap [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                <button
                  type="button"
                  aria-pressed={recipeMethodFilter === "all"}
                  onClick={() => setRecipeMethodFilter("all")}
                  className={cn(
                    "cursor-pointer rounded-full border px-3 py-1 text-xs font-medium transition-colors",
                    recipeMethodFilter === "all"
                      ? "border-primary bg-tint text-primary"
                      : "border-border bg-surface text-muted hover:border-border-strong hover:text-foreground",
                  )}
                >
                  Todas
                </button>
                {recipeMethods.map((m) => {
                  const active = recipeMethodFilter === m;
                  return (
                    <button
                      key={m}
                      type="button"
                      aria-pressed={active}
                      onClick={() =>
                        setRecipeMethodFilter(active ? "all" : m)
                      }
                      className={cn(
                        "cursor-pointer rounded-full border px-3 py-1 text-xs font-medium transition-colors",
                        active
                          ? "border-primary bg-tint text-primary"
                          : "border-border bg-surface text-muted hover:border-border-strong hover:text-foreground",
                      )}
                    >
                      {methodName(m)}
                    </button>
                  );
                })}
              </div>

              {recipeCoffees.length > 1 && (
                <Select
                  compact
                  wrapperClassName="max-w-[13rem]"
                  value={recipeCoffeeFilter}
                  onChange={(e) => setRecipeCoffeeFilter(e.target.value)}
                  aria-label="Filtrar recetas por café"
                  className="truncate"
                >
                  <option value="all">Todos los cafés</option>
                  {recipeCoffees.map(([id, name]) => (
                    <option key={id} value={id}>
                      {name}
                    </option>
                  ))}
                </Select>
              )}
            </div>
          )}

          {savedRecipes.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-border bg-surface/60 px-5 py-8 text-center">
              <p className="text-sm font-medium text-foreground">
                Aún no tienes recetas favoritas
              </p>
              <p className="mt-1 text-xs text-muted">
                Marca tus mejores preparaciones desde el historial o desde el
                detalle de una taza para tenerlas consolidadas aquí y repetirlas
                fácilmente.
              </p>
              <button
                type="button"
                onClick={() => setTab("history")}
                className="mt-3 cursor-pointer text-xs font-medium text-primary hover:underline"
              >
                Explorar mi historial →
              </button>
            </div>
          ) : filteredRecipes.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-border bg-surface/60 px-5 py-8 text-center">
              <p className="text-xs text-muted">
                No hay recetas guardadas con este filtro.
              </p>
              <button
                type="button"
                onClick={() => {
                  setRecipeMethodFilter("all");
                  setRecipeCoffeeFilter("all");
                }}
                className="mt-2 cursor-pointer text-xs font-medium text-primary hover:underline"
              >
                Ver todas mis recetas
              </button>
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              {filteredRecipes.map((r) => {
                const isEditingThis = editingLabelId === r.id;
                const notes = r.flavor_notes
                  ? r.flavor_notes
                      .split(/[,;·]/)
                      .map((n) => n.trim())
                      .filter(Boolean)
                      .slice(0, 4)
                  : [];

                return (
                  <article
                    key={r.id}
                    className="overflow-hidden rounded-3xl border border-border bg-surface shadow-[var(--shadow-card)]"
                  >
                    <div className="p-4">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/15 bg-tint px-2.5 py-0.5 text-xs font-semibold text-primary">
                              <MethodIcon
                                method={r.method}
                                className="h-3.5 w-3.5"
                              />
                              {methodName(r.method)}
                            </span>
                            <button
                              type="button"
                              onClick={() => {
                                setLabelDraft(r.label);
                                setEditingLabelId(
                                  isEditingThis ? null : r.id,
                                );
                              }}
                              className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-border bg-background/60 px-2 py-0.5 text-xs text-muted hover:border-primary/40 hover:text-primary"
                            >
                              <Tag className="h-3 w-3" />
                              <span className="max-w-36 truncate">
                                {r.label || "Añadir etiqueta"}
                              </span>
                            </button>
                          </div>
                          <h3 className="font-display mt-2 truncate text-xl font-medium leading-snug text-foreground">
                            {r.coffee_name ?? "Receta general"}
                          </h3>
                          {r.coffee_roaster && (
                            <p className="truncate text-xs text-muted">
                              {r.coffee_roaster}
                            </p>
                          )}
                        </div>

                        <div className="flex shrink-0 items-center gap-2">
                          {r.rating != null && (
                            <div className="text-right tabular-nums">
                              <div
                                className={cn(
                                  "font-display text-2xl font-semibold leading-none",
                                  SCORE_TONE_CLASS[ratingTone(r.rating)],
                                )}
                              >
                                {r.rating}
                              </div>
                              <div className="mt-0.5 text-[10px] leading-none text-muted">
                                /10
                              </div>
                            </div>
                          )}
                          <button
                            type="button"
                            aria-label="Quitar de Mis recetas"
                            title="Quitar de Mis recetas"
                            onClick={() => toggleFavorite(r.id)}
                            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-xl bg-tint text-accent transition-transform active:scale-95"
                          >
                            <Bookmark className="h-4 w-4" fill="currentColor" />
                          </button>
                        </div>
                      </div>

                      {isEditingThis && (
                        <form
                          onSubmit={(e) => {
                            e.preventDefault();
                            saveLabel(r.id);
                          }}
                          className="reveal mt-3 flex flex-wrap items-center gap-2 rounded-2xl border border-border bg-background/60 p-2.5"
                        >
                          <input
                            type="text"
                            value={labelDraft}
                            onChange={(e) => setLabelDraft(e.target.value)}
                            maxLength={MAX_RECIPE_LABEL_LENGTH}
                            placeholder="Ej. Dulce y floral, En hielo, Base diaria…"
                            aria-label="Etiqueta de la receta"
                            className="min-w-0 flex-1 rounded-xl border border-border bg-surface px-3 py-1.5 text-base text-foreground placeholder:text-muted/70 focus:border-accent focus:outline-none sm:text-xs"
                          />
                          <button
                            type="submit"
                            className="cursor-pointer rounded-xl bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground"
                          >
                            Guardar
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingLabelId(null)}
                            className="cursor-pointer rounded-xl px-2 py-1.5 text-xs text-muted hover:text-foreground"
                          >
                            Cancelar
                          </button>
                        </form>
                      )}
                    </div>

                    {/* Actionable consolidated recipe parameters */}
                    <dl className="grid grid-cols-2 divide-x divide-y divide-border/75 border-y border-border/75 bg-surface-muted/35 text-xs tabular-nums">
                      <div className="px-4 py-2.5">
                        <dt className="text-[11px] text-muted">Dosis y agua</dt>
                        <dd className="mt-0.5 font-mono font-semibold text-foreground">
                          {r.dose_g ?? "—"} g → {r.water_g ?? "—"} g{" "}
                          {r.ratio != null && (
                            <span className="text-accent">
                              ({formatRatio(r.ratio)})
                            </span>
                          )}
                        </dd>
                      </div>
                      <div className="px-4 py-2.5">
                        <dt className="text-[11px] text-muted">Temp. y tiempo</dt>
                        <dd className="mt-0.5 font-mono font-semibold text-foreground">
                          {r.water_temp_c != null
                            ? `${r.water_temp_c} °C`
                            : "—"}{" "}
                          · {formatTime(r.total_time_seconds)}
                        </dd>
                      </div>
                      <div className="col-span-2 px-4 py-2.5">
                        <dt className="inline text-[11px] text-muted">Molienda: </dt>
                        <dd className="inline font-medium text-foreground">
                          {formatGrind(r)}
                        </dd>
                      </div>
                    </dl>

                    <div className="p-4">
                      {notes.length > 0 && (
                        <p className="mb-3 truncate text-xs text-primary/85">
                          {notes.join(" · ")}
                        </p>
                      )}

                      <div className="flex items-center gap-2">
                        <Button
                          asChild
                          size="sm"
                          variant="accent"
                          className="flex-1"
                        >
                          <Link href={`/brews/new?from=${r.id}`}>
                            <Repeat2 className="h-4 w-4" /> Preparar esta receta
                          </Link>
                        </Button>
                        <Button asChild size="sm" variant="outline">
                          <Link href={`/brews/${r.id}`}>Detalle</Link>
                        </Button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
