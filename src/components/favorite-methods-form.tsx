"use client";

import { Check } from "lucide-react";
import { useState, useTransition } from "react";
import { saveFavoriteMethods } from "@/app/(app)/methods/actions";
import { MethodIcon } from "@/components/method-icon";
import { Button } from "@/components/ui/button";
import { BREW_METHODS, type MethodKey } from "@/lib/domain";
import { normalizeMethodList } from "@/lib/favorite-methods";
import { cn } from "@/lib/utils";

export function FavoriteMethodsForm({
  initialMethods,
  isConfigured,
}: {
  initialMethods: MethodKey[];
  isConfigured: boolean;
}) {
  const [selected, setSelected] = useState<MethodKey[]>(initialMethods);
  const [savedConfigured, setSavedConfigured] = useState(isConfigured);
  const [feedback, setFeedback] = useState<{
    error?: string;
    success?: string;
  }>({});
  const [isPending, startTransition] = useTransition();

  function toggle(key: MethodKey) {
    setFeedback({});
    if (selected.includes(key)) {
      if (selected.length <= 1) {
        setFeedback({ error: "Deja al menos un método activo en tu equipo." });
        return;
      }
      setSelected(selected.filter((k) => k !== key));
    } else {
      setSelected(normalizeMethodList([...selected, key]));
    }
  }

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const next = normalizeMethodList(selected);
    if (next.length === 0) {
      setFeedback({ error: "Deja al menos un método activo en tu equipo." });
      return;
    }
    startTransition(async () => {
      const result = await saveFavoriteMethods(next);
      if (result.error) {
        setFeedback({ error: result.error });
      } else {
        setSavedConfigured(true);
        setFeedback({ success: result.success ?? "Equipo actualizado." });
      }
    });
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="flex flex-col gap-4 rounded-3xl border border-border bg-surface p-5 shadow-[var(--shadow-card)]"
    >
      <div className="flex items-baseline justify-between gap-2">
        <h2 className="text-sm font-semibold">Tu equipo en casa</h2>
        <span className="text-xs text-muted">
          {selected.length} {selected.length === 1 ? "seleccionado" : "seleccionados"}
        </span>
      </div>

      {!savedConfigured && (
        <p className="rounded-2xl border border-accent/20 bg-accent/5 px-3.5 py-2.5 text-xs text-muted">
          Preseleccionamos tus métodos habituales automáticamente. Marca o
          desmarca los que quieras y guarda tu equipo.
        </p>
      )}

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        {BREW_METHODS.map((m) => {
          const active = selected.includes(m.key);
          return (
            <button
              key={m.key}
              type="button"
              aria-pressed={active}
              onClick={() => toggle(m.key)}
              className={cn(
                "selection-tile flex cursor-pointer items-center gap-3 rounded-2xl border px-3.5 py-3 text-left transition-colors",
                active
                  ? "border-primary bg-tint text-primary ring-1 ring-primary"
                  : "border-border bg-background/50 text-foreground hover:border-border-strong",
              )}
            >
              <MethodIcon method={m.key} className="h-5 w-5 shrink-0" />
              <div className="min-w-0 flex-1">
                <div className="truncate text-sm font-medium">{m.name}</div>
                <div
                  className={cn(
                    "truncate text-xs",
                    active ? "text-primary/80" : "text-muted",
                  )}
                >
                  Molienda {m.grindHint.toLowerCase()} · 1:{m.typicalRatio[0]}–
                  {m.typicalRatio[1]}
                </div>
              </div>
              {active && <Check className="h-4 w-4 shrink-0" />}
            </button>
          );
        })}
      </div>

      <p className="text-xs text-muted">
        Los demás métodos seguirán disponibles en cada preparación desde el
        botón <span className="font-medium text-foreground">+ Otro</span>.
      </p>

      {feedback.error && (
        <p role="alert" className="text-sm text-bad">
          {feedback.error}
        </p>
      )}
      {feedback.success && (
        <p role="status" className="text-sm text-primary">
          {feedback.success}
        </p>
      )}

      <Button type="submit" disabled={isPending}>
        {isPending ? "Guardando…" : "Guardar mi equipo"}
      </Button>
    </form>
  );
}
