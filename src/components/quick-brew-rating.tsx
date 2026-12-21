"use client";

import { Check, ChevronDown, LoaderCircle, Star } from "lucide-react";
import { useEffect, useOptimistic, useRef, useState, useTransition } from "react";
import { rateBrew } from "@/app/(app)/brews/actions";
import { cn } from "@/lib/utils";

export function QuickBrewRating({
  brewId,
  initialRating,
  leading,
}: {
  brewId: string;
  initialRating: number | null;
  /** Left-side content in the hero header row (e.g. method icon + method name). */
  leading: React.ReactNode;
}) {
  const [rating, setOptimisticRating] = useOptimistic<
    number | null,
    number | null
  >(initialRating, (_current, next) => next);
  const [open, setOpen] = useState(false);
  const [justSaved, setJustSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const savedTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        setError(null);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  useEffect(() => {
    return () => {
      if (savedTimer.current) clearTimeout(savedTimer.current);
    };
  }, []);

  function choose(next: number | null) {
    setOpen(false);
    setError(null);

    startTransition(async () => {
      setOptimisticRating(next);
      const result = await rateBrew(brewId, next);
      if (result.error) {
        setError(result.error);
        setJustSaved(false);
      } else {
        setJustSaved(true);
        if (savedTimer.current) clearTimeout(savedTimer.current);
        savedTimer.current = setTimeout(() => setJustSaved(false), 1800);
      }
    });
  }

  return (
    <div>
      <div className="flex items-start justify-between gap-3">
        {leading}

        <button
          type="button"
          aria-expanded={open}
          aria-label={
            rating != null
              ? `Calificación actual ${rating} de 10. Toca para cambiar`
              : "Sin calificar. Toca para calificar esta preparación"
          }
          onClick={() => {
            setOpen((prev) => !prev);
            setError(null);
          }}
          className={cn(
            "shrink-0 cursor-pointer rounded-2xl border px-3 py-2 text-left transition-all active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f3cf9f]",
            rating == null
              ? "border-dashed border-[#f3cf9f]/50 bg-white/10 hover:border-[#f3cf9f]/80 hover:bg-white/15"
              : "border-white/20 bg-white/10 hover:bg-white/15",
          )}
        >
          {rating != null ? (
            <div className="flex items-center gap-1.5">
              <Star
                aria-hidden="true"
                className="h-3.5 w-3.5 text-[#f3cf9f]"
                fill="currentColor"
              />
              <span className="font-display text-[26px] leading-none font-semibold tabular-nums">
                {rating}
                <span className="ml-0.5 font-sans text-xs font-normal text-[#edcbb4]">
                  /10
                </span>
              </span>
              {isPending ? (
                <LoaderCircle
                  aria-hidden="true"
                  className="ml-0.5 h-3.5 w-3.5 animate-spin text-[#edcbb4]"
                />
              ) : justSaved ? (
                <span
                  aria-label="Calificación guardada"
                  className="ml-0.5 inline-flex h-4 w-4 items-center justify-center rounded-full bg-good/85 text-white"
                >
                  <Check className="h-2.5 w-2.5" strokeWidth={3} />
                </span>
              ) : null}
            </div>
          ) : (
            <div className="flex items-center gap-1.5 text-xs font-medium text-[#f3cf9f]">
              {isPending ? (
                <LoaderCircle
                  aria-hidden="true"
                  className="h-3.5 w-3.5 animate-spin"
                />
              ) : (
                <Star aria-hidden="true" className="h-3.5 w-3.5" />
              )}
              <span>Sin calificar</span>
              <ChevronDown
                aria-hidden="true"
                className={cn(
                  "h-3.5 w-3.5 opacity-80 transition-transform",
                  open && "rotate-180",
                )}
              />
            </div>
          )}
        </button>
      </div>

      {open && (
        <div className="reveal mt-4 rounded-2xl border border-white/15 bg-black/25 p-3.5 backdrop-blur-sm">
          <div className="mb-2.5 flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-[#fff8ee]">
              ¿Qué tal estuvo esta taza?
            </span>
            {rating != null ? (
              <button
                type="button"
                onClick={() => choose(null)}
                className="cursor-pointer text-xs text-[#edcbb4] underline underline-offset-4 hover:text-white"
              >
                Quitar calificación
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="cursor-pointer text-xs text-[#edcbb4] hover:text-white hover:underline"
              >
                Cerrar
              </button>
            )}
          </div>

          <div
            role="group"
            aria-label="Calificación de la taza del 1 al 10"
            className="grid grid-cols-5 gap-1.5"
          >
            {Array.from({ length: 10 }, (_, i) => i + 1).map((value) => {
              const active = rating === value;
              return (
                <button
                  key={value}
                  type="button"
                  aria-label={`${value} de 10`}
                  aria-pressed={active}
                  onClick={() => choose(value)}
                  className={cn(
                    "min-h-10 cursor-pointer rounded-xl border text-sm font-semibold transition-all active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f3cf9f]",
                    active
                      ? "border-[#f3cf9f] bg-[#f3cf9f] text-[#2c1b17] shadow-sm"
                      : "border-white/15 bg-white/10 text-[#fff8ee] hover:border-white/30 hover:bg-white/20",
                  )}
                >
                  {value}
                </button>
              );
            })}
          </div>

          <div className="mt-2 flex items-center justify-between text-xs text-[#edcbb4]/85">
            <span>No me gustó</span>
            <span>Mi taza ideal</span>
          </div>
        </div>
      )}

      {error && (
        <p role="alert" className="mt-2 text-xs text-[#ffd2c9]">
          {error}
        </p>
      )}
    </div>
  );
}
