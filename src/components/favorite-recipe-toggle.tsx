"use client";

import { Bookmark, LoaderCircle, Tag } from "lucide-react";
import { useOptimistic, useState, useTransition } from "react";
import { setFavoriteRecipe } from "@/app/(app)/brews/recipe-actions";
import { MAX_RECIPE_LABEL_LENGTH } from "@/lib/favorite-recipes";
import { cn } from "@/lib/utils";

type OptimisticState = {
  isFavorite: boolean;
  label: string;
};

export function FavoriteRecipeToggle({
  brewId,
  initialFavorite,
  initialLabel,
}: {
  brewId: string;
  initialFavorite: boolean;
  initialLabel: string;
}) {
  const [optimistic, setOptimistic] = useOptimistic<
    OptimisticState,
    OptimisticState
  >(
    { isFavorite: initialFavorite, label: initialLabel },
    (_current, next) => next,
  );
  const [editingLabel, setEditingLabel] = useState(false);
  const [labelDraft, setLabelDraft] = useState(initialLabel);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleToggle() {
    const nextFavorite = !optimistic.isFavorite;
    setError(null);
    if (!nextFavorite) setEditingLabel(false);

    startTransition(async () => {
      setOptimistic({
        isFavorite: nextFavorite,
        label: nextFavorite ? optimistic.label : "",
      });
      const result = await setFavoriteRecipe(
        brewId,
        nextFavorite,
        nextFavorite ? optimistic.label : undefined,
      );
      if (result.error) {
        setError(result.error);
      }
    });
  }

  function handleSaveLabel(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const cleaned = labelDraft.trim().slice(0, MAX_RECIPE_LABEL_LENGTH);
    setEditingLabel(false);
    setError(null);

    startTransition(async () => {
      setOptimistic({ isFavorite: true, label: cleaned });
      const result = await setFavoriteRecipe(brewId, true, cleaned);
      if (result.error) {
        setError(result.error);
      }
    });
  }

  return (
    <div className="mt-4 border-t border-white/15 pt-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          aria-pressed={optimistic.isFavorite}
          onClick={handleToggle}
          className={cn(
            "inline-flex cursor-pointer items-center gap-2 rounded-2xl border px-3.5 py-2 text-xs font-semibold transition-all active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f3cf9f]",
            optimistic.isFavorite
              ? "border-[#f3cf9f] bg-[#f3cf9f] text-[#2c1b17] shadow-sm"
              : "border-white/25 bg-white/10 text-[#fff8ee] hover:border-white/40 hover:bg-white/20",
          )}
        >
          {isPending ? (
            <LoaderCircle aria-hidden="true" className="h-4 w-4 animate-spin" />
          ) : (
            <Bookmark
              aria-hidden="true"
              className="h-4 w-4"
              fill={optimistic.isFavorite ? "currentColor" : "none"}
            />
          )}
          <span>
            {optimistic.isFavorite
              ? "Receta favorita guardada"
              : "Guardar como receta favorita"}
          </span>
        </button>

        {optimistic.isFavorite && !editingLabel && (
          <button
            type="button"
            onClick={() => {
              setLabelDraft(optimistic.label);
              setEditingLabel(true);
            }}
            className="inline-flex cursor-pointer items-center gap-1 text-xs font-medium text-[#f3cf9f] underline underline-offset-4 hover:text-white"
          >
            <Tag aria-hidden="true" className="h-3.5 w-3.5" />
            <span>
              {optimistic.label
                ? `Etiqueta: «${optimistic.label}»`
                : "Añadir etiqueta"}
            </span>
          </button>
        )}
      </div>

      {optimistic.isFavorite && editingLabel && (
        <form
          onSubmit={handleSaveLabel}
          className="reveal mt-2.5 flex flex-wrap items-center gap-2"
        >
          <input
            type="text"
            value={labelDraft}
            onChange={(e) => setLabelDraft(e.target.value)}
            maxLength={MAX_RECIPE_LABEL_LENGTH}
            placeholder="Ej. Dulce y floral, En hielo, Base diaria…"
            aria-label="Etiqueta opcional para distinguir esta receta"
            className="min-w-0 flex-1 rounded-xl border border-white/25 bg-black/25 px-3 py-2 text-base text-white placeholder:text-white/55 focus:border-[#f3cf9f] focus:outline-none sm:text-xs"
          />
          <button
            type="submit"
            className="cursor-pointer rounded-xl bg-[#f3cf9f] px-3 py-2 text-xs font-semibold text-[#2c1b17] transition-opacity hover:opacity-90"
          >
            Guardar
          </button>
          <button
            type="button"
            onClick={() => setEditingLabel(false)}
            className="cursor-pointer rounded-xl px-2.5 py-2 text-xs text-[#edcbb4] hover:text-white"
          >
            Cancelar
          </button>
        </form>
      )}

      {error && (
        <p role="alert" className="mt-2 text-xs text-[#ffd2c9]">
          {error}
        </p>
      )}
    </div>
  );
}
