"use client";

import { Check, LoaderCircle, Plus } from "lucide-react";
import { useEffect, useId, useState, useTransition } from "react";
import { saveFavoriteMethods } from "@/app/(app)/methods/actions";
import { MethodIcon } from "@/components/method-icon";
import { BREW_METHODS, METHODS_BY_KEY, type MethodKey } from "@/lib/domain";
import { normalizeMethodList } from "@/lib/favorite-methods";
import { cn } from "@/lib/utils";

export function MethodPicker({
  value,
  onChange,
  initialFavorites,
  preserveNonFavoriteSelection = false,
}: {
  value: MethodKey;
  onChange: (method: MethodKey) => void;
  initialFavorites: MethodKey[];
  /** Keep current method selected when editing an existing historical brew, even if removed from favorites. */
  preserveNonFavoriteSelection?: boolean;
}) {
  const labelId = useId();
  const [favorites, setFavorites] = useState<MethodKey[]>(initialFavorites);
  const [mode, setMode] = useState<"idle" | "other" | "edit">("idle");
  const [draft, setDraft] = useState<MethodKey[]>(initialFavorites);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    if (mode === "idle") return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMode("idle");
        setError(null);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [mode]);

  const favoriteMethods = BREW_METHODS.filter((m) => favorites.includes(m.key));
  const otherMethods = BREW_METHODS.filter((m) => !favorites.includes(m.key));
  const isOccasionalSelected = !favorites.includes(value);
  const selectedMethod = METHODS_BY_KEY[value];

  function openEdit() {
    setDraft(favorites);
    setError(null);
    setMode("edit");
  }

  function toggleDraft(key: MethodKey) {
    if (draft.includes(key)) {
      if (draft.length <= 1) {
        setError("Deja al menos un método activo en tu equipo.");
        return;
      }
      setError(null);
      setDraft(draft.filter((k) => k !== key));
    } else {
      setError(null);
      setDraft(normalizeMethodList([...draft, key]));
    }
  }

  function commitFavorites() {
    const next = normalizeMethodList(draft);
    if (next.length === 0) {
      setError("Deja al menos un método activo en tu equipo.");
      return;
    }
    const previous = favorites;
    setFavorites(next);
    setError(null);
    setMode("idle");

    if (!preserveNonFavoriteSelection && !next.includes(value)) {
      onChange(next[0]);
    }

    startTransition(async () => {
      const result = await saveFavoriteMethods(next);
      if (result.error) {
        setFavorites(previous);
        setError(result.error);
      }
    });
  }

  return (
    <div role="group" aria-labelledby={labelId}>
      <div className="mb-2.5 flex items-center justify-between gap-2">
        <span id={labelId} className="text-sm font-medium">
          ¿Cómo lo vas a preparar?
        </span>
        {mode === "idle" && (
          <button
            type="button"
            onClick={openEdit}
            className="inline-flex cursor-pointer items-center gap-1 text-xs font-medium text-primary hover:underline"
          >
            {isPending && <LoaderCircle className="h-3 w-3 animate-spin" />}
            Editar mi equipo ({favorites.length})
          </button>
        )}
      </div>

      {mode === "idle" && (
        <div className="flex flex-wrap items-center gap-2">
          {favoriteMethods.map((m) => (
            <label
              key={m.key}
              className="selection-tile inline-flex min-h-12 min-w-[8.25rem] flex-1 cursor-pointer items-center justify-center gap-2 rounded-2xl border border-border bg-surface px-3.5 py-2.5 text-xs text-muted"
            >
              <input
                className="sr-only"
                type="radio"
                name="method"
                value={m.key}
                checked={value === m.key}
                onChange={() => onChange(m.key)}
              />
              <MethodIcon method={m.key} className="h-4 w-4 shrink-0" />
              <span className="truncate font-medium">{m.name}</span>
            </label>
          ))}

          {isOccasionalSelected && selectedMethod && (
            <label className="selection-tile inline-flex min-h-12 min-w-[8.25rem] flex-1 cursor-pointer items-center justify-center gap-2 rounded-2xl border border-border bg-surface px-3.5 py-2.5 text-xs text-muted">
              <input
                className="sr-only"
                type="radio"
                name="method"
                value={selectedMethod.key}
                checked
                onChange={() => onChange(selectedMethod.key)}
              />
              <MethodIcon method={selectedMethod.key} className="h-4 w-4 shrink-0" />
              <span className="truncate font-medium">{selectedMethod.name}</span>
              <span className="shrink-0 text-[11px] opacity-75">· ocasional</span>
            </label>
          )}

          {otherMethods.length > 0 && (
            <button
              type="button"
              onClick={() => {
                setError(null);
                setMode("other");
              }}
              className="inline-flex min-h-12 cursor-pointer items-center justify-center gap-1 rounded-2xl border border-dashed border-border bg-surface/70 px-3.5 py-2.5 text-xs font-medium text-muted transition-colors hover:border-primary hover:text-primary"
            >
              <Plus className="h-3.5 w-3.5" /> Otro
            </button>
          )}
        </div>
      )}

      {mode === "other" && (
        <div className="reveal rounded-2xl border border-border bg-surface p-3.5">
          <input type="hidden" name="method" value={value} />
          <div className="mb-2.5 flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-foreground">
              Usar otro método esta vez
            </span>
            <button
              type="button"
              onClick={() => setMode("idle")}
              className="cursor-pointer text-xs font-medium text-primary hover:underline"
            >
              Cerrar
            </button>
          </div>
          <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
            {otherMethods.map((m) => {
              const active = value === m.key;
              return (
                <button
                  key={m.key}
                  type="button"
                  onClick={() => {
                    onChange(m.key);
                    setMode("idle");
                  }}
                  className={cn(
                    "selection-tile flex cursor-pointer items-center gap-2 rounded-xl border px-2.5 py-2.5 text-left text-xs transition-colors",
                    active
                      ? "border-primary bg-[#f3e5d8] font-semibold text-primary ring-1 ring-primary"
                      : "border-border bg-background/60 text-foreground hover:border-[#c99b7a]",
                  )}
                >
                  <MethodIcon method={m.key} className="h-4 w-4 shrink-0" />
                  <span className="truncate">{m.name}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {mode === "edit" && (
        <div className="reveal rounded-2xl border border-border bg-surface p-3.5">
          <input type="hidden" name="method" value={value} />
          <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
            <div>
              <div className="text-xs font-semibold text-foreground">
                Mis métodos de preparación
              </div>
              <div className="text-xs text-muted">
                Marca solo los que usas habitualmente ({draft.length}{" "}
                {draft.length === 1 ? "activo" : "activos"})
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setError(null);
                  setMode("idle");
                }}
                className="cursor-pointer rounded-xl px-2.5 py-1.5 text-xs font-medium text-muted hover:bg-surface-muted hover:text-foreground"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={commitFavorites}
                className="cursor-pointer rounded-xl bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground transition-opacity hover:opacity-90"
              >
                Listo
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
            {BREW_METHODS.map((m) => {
              const active = draft.includes(m.key);
              return (
                <button
                  key={m.key}
                  type="button"
                  aria-pressed={active}
                  onClick={() => toggleDraft(m.key)}
                  className={cn(
                    "selection-tile flex cursor-pointer items-center gap-2 rounded-xl border px-2.5 py-2.5 text-left text-xs transition-colors",
                    active
                      ? "border-primary bg-[#f3e5d8] font-semibold text-primary ring-1 ring-primary"
                      : "border-border bg-background/60 text-muted hover:border-[#c99b7a] hover:text-foreground",
                  )}
                >
                  <MethodIcon method={m.key} className="h-4 w-4 shrink-0" />
                  <span className="truncate">{m.name}</span>
                  {active && <Check className="ml-auto h-3.5 w-3.5 shrink-0" />}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {error && (
        <p role="alert" className="mt-2 text-xs text-bad">
          {error}
        </p>
      )}
    </div>
  );
}
