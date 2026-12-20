"use client";

import {
  Bookmark,
  Check,
  ChevronLeft,
  ChevronRight,
  Star,
} from "lucide-react";
import { useRef, useState } from "react";
import { formatGrind, formatRatio, formatTime } from "@/lib/domain";
import type { SavedRecipe } from "@/lib/favorite-recipes";
import { cn } from "@/lib/utils";

export function SavedRecipesSlider({
  recipes,
  appliedId,
  showCoffeeName,
  onApply,
}: {
  recipes: SavedRecipe[];
  appliedId: string | null;
  /** Show coffee name on each card when the user has not selected a specific coffee yet. */
  showCoffeeName: boolean;
  onApply: (recipe: SavedRecipe) => void;
}) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [activeIndex, setActiveIndex] = useState(0);

  if (recipes.length === 0) return null;

  const isMulti = recipes.length > 1;
  const clampedIndex = Math.min(activeIndex, recipes.length - 1);

  function handleScroll() {
    const el = trackRef.current;
    if (!el || el.children.length === 0) return;
    const firstCard = el.children[0] as HTMLElement;
    const cardStep = firstCard.offsetWidth + 10;
    if (cardStep <= 0) return;
    const idx = Math.round(el.scrollLeft / cardStep);
    setActiveIndex(Math.max(0, Math.min(recipes.length - 1, idx)));
  }

  function scrollToSlide(nextIdx: number) {
    const el = trackRef.current;
    if (!el) return;
    const target = Math.max(0, Math.min(recipes.length - 1, nextIdx));
    const child = el.children[target] as HTMLElement | undefined;
    if (child) {
      child.scrollIntoView({
        behavior: "smooth",
        block: "nearest",
        inline: "center",
      });
    }
    setActiveIndex(target);
  }

  return (
    <div
      role="region"
      aria-label="Recetas favoritas disponibles"
      className="reveal rounded-2xl border border-primary/20 bg-tint/60 p-3 shadow-[var(--shadow-field)]"
    >
      <div className="mb-2 flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-xs font-semibold text-primary">
          <Bookmark
            aria-hidden="true"
            className="h-3.5 w-3.5 text-accent"
            fill="currentColor"
          />
          <span>
            {isMulti
              ? `Tus recetas favoritas (${recipes.length})`
              : "Tu receta favorita"}
          </span>
        </div>

        {isMulti && (
          <div className="flex items-center gap-1.5">
            <span className="font-mono text-xs text-muted tabular-nums">
              {clampedIndex + 1}/{recipes.length}
            </span>
            <button
              type="button"
              aria-label="Receta anterior"
              disabled={clampedIndex === 0}
              onClick={() => scrollToSlide(clampedIndex - 1)}
              className="flex h-6 w-6 cursor-pointer items-center justify-center rounded-lg border border-border bg-surface text-primary transition-opacity hover:border-primary/40 disabled:cursor-default disabled:opacity-35"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              aria-label="Siguiente receta"
              disabled={clampedIndex >= recipes.length - 1}
              onClick={() => scrollToSlide(clampedIndex + 1)}
              className="flex h-6 w-6 cursor-pointer items-center justify-center rounded-lg border border-border bg-surface text-primary transition-opacity hover:border-primary/40 disabled:cursor-default disabled:opacity-35"
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </div>

      <div
        ref={trackRef}
        onScroll={handleScroll}
        className={cn(
          "flex gap-2.5",
          isMulti &&
            "snap-x snap-mandatory overflow-x-auto pb-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden",
        )}
      >
        {recipes.map((r, index) => {
          const isApplied = appliedId === r.id;
          const title = r.label
            ? showCoffeeName && r.coffee_name
              ? `${r.label} · ${r.coffee_name}`
              : r.label
            : showCoffeeName && r.coffee_name
              ? r.coffee_name
              : r.coffee_id == null
                ? "Receta general"
                : `Receta #${index + 1}`;

          const grindSummary = formatGrind(r);
          const timeSummary = formatTime(r.total_time_seconds);
          const extraParts = [
            r.water_temp_c != null ? `${r.water_temp_c} °C` : null,
            timeSummary !== "—" ? timeSummary : null,
            grindSummary !== "—" ? grindSummary : null,
          ].filter(Boolean);

          return (
            <div
              key={r.id}
              className={cn(
                "rounded-2xl border bg-surface p-3 transition-colors",
                isMulti ? "w-[86%] shrink-0 snap-center sm:w-[80%]" : "w-full",
                isApplied
                  ? "border-primary ring-1 ring-primary"
                  : "border-border",
              )}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <span className="truncate text-xs font-semibold text-foreground">
                      {title}
                    </span>
                    {r.rating != null && (
                      <span className="inline-flex shrink-0 items-center gap-0.5 rounded-full bg-surface-muted px-1.5 py-0.5 text-[11px] font-semibold text-primary">
                        <Star
                          aria-hidden="true"
                          className="h-2.5 w-2.5 text-accent"
                          fill="currentColor"
                        />
                        {r.rating}
                      </span>
                    )}
                  </div>
                  <p className="mt-1 font-mono text-xs font-medium text-foreground">
                    {r.dose_g ?? "—"}g → {r.water_g ?? "—"}g
                    {r.ratio != null && (
                      <span className="ml-1 text-accent">
                        ({formatRatio(r.ratio)})
                      </span>
                    )}
                  </p>
                  {extraParts.length > 0 && (
                    <p className="mt-0.5 truncate text-xs text-muted">
                      {extraParts.join(" · ")}
                    </p>
                  )}
                </div>

                {isApplied ? (
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-good/15 px-2.5 py-1.5 text-xs font-semibold text-good">
                    <Check className="h-3.5 w-3.5" /> Aplicada
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => onApply(r)}
                    className="shrink-0 cursor-pointer rounded-xl bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground transition-all hover:opacity-90 active:scale-95"
                  >
                    Usar receta
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {isMulti && (
        <div
          aria-hidden="true"
          className="mt-1.5 flex items-center justify-center gap-1.5"
        >
          {recipes.map((r, idx) => (
            <button
              key={r.id}
              type="button"
              tabIndex={-1}
              onClick={() => scrollToSlide(idx)}
              className={cn(
                "h-1.5 cursor-pointer rounded-full transition-all",
                idx === clampedIndex
                  ? "w-4 bg-primary"
                  : "w-1.5 bg-primary/25 hover:bg-primary/50",
              )}
            />
          ))}
        </div>
      )}
    </div>
  );
}
