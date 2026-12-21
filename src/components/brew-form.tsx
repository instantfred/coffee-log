"use client";

import { ChevronRight, Coffee, LoaderCircle, Minus, Plus, Timer } from "lucide-react";
import { BrewRating } from "@/components/brew-rating";
import { BrewDateInput } from "@/components/brew-date-input";
import {
  GuidedBrewModal,
  type GuidedBrewResult,
} from "@/components/guided-brew-modal";
import { MethodPicker } from "@/components/method-picker";
import { SavedRecipesSlider } from "@/components/saved-recipes-slider";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useActionState, useState } from "react";
import { useFormStatus } from "react-dom";
import { createBrew, type BrewFormState } from "@/app/(app)/brews/actions";
import { Button } from "@/components/ui/button";
import { Field, Input, Label, Select, Textarea } from "@/components/ui/field";
import {
  computeRatio,
  GRIND_SIZES,
  METHODS_BY_KEY,
  type MethodKey,
} from "@/lib/domain";
import {
  DEFAULT_STARTER_METHODS,
  isMethodKey,
} from "@/lib/favorite-methods";
import {
  filterMatchingRecipesForDraft,
  type SavedRecipe,
} from "@/lib/favorite-recipes";
import { hasGuidedRecipes } from "@/lib/guided-recipes";
import {
  computeWaterFromRatio,
  formatPresetLabel,
  formatRatioInput,
  getDefaultTargetRatio,
  getMethodRatioPresets,
  stepTargetRatio,
} from "@/lib/ratio-calculator";
import { cn } from "@/lib/utils";
import type { BrewRecipe } from "@/lib/brew-recipe";
import type { Brew, Grinder } from "@/lib/types";

type CoffeeOption = {
  id: string;
  name: string;
  roaster: string | null;
  finished?: boolean;
};
type BrewAction = (prev: BrewFormState, formData: FormData) => Promise<BrewFormState>;

const str = (v: number | null | undefined) => (v != null ? String(v) : "");

function SubmitButton({ isEdit }: { isEdit: boolean }) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" size="lg" className="w-full" disabled={pending}>
      {pending ? <><LoaderCircle className="h-4 w-4 animate-spin" /> Guardando tu taza…</> : <><Coffee className="h-4 w-4" /> {isEdit ? "Guardar cambios" : "Guardar preparación"}</>}
    </Button>
  );
}

export function BrewForm({
  coffees,
  grinders,
  favoriteMethods,
  defaultMethod,
  savedRecipes = [],
  initialAppliedRecipeId = null,
  action = createBrew,
  brew,
  recipe,
}: {
  coffees: CoffeeOption[];
  grinders: Grinder[];
  favoriteMethods?: MethodKey[];
  defaultMethod?: MethodKey;
  savedRecipes?: SavedRecipe[];
  initialAppliedRecipeId?: string | null;
  action?: BrewAction;
  brew?: Brew;
  recipe?: BrewRecipe;
}) {
  const router = useRouter();
  const isEdit = !!brew;
  const initial = brew ?? recipe;
  const resolvedFavorites =
    favoriteMethods && favoriteMethods.length > 0
      ? favoriteMethods
      : DEFAULT_STARTER_METHODS;
  const initialMethod: MethodKey = isMethodKey(initial?.method)
    ? initial.method
    : (defaultMethod ?? resolvedFavorites[0] ?? "v60");
  const totalTime = initial?.total_time_seconds ?? null;

  const [state, formAction] = useActionState<BrewFormState, FormData>(action, {});
  const [method, setMethod] = useState<MethodKey>(initialMethod);
  const [coffeeId, setCoffeeId] = useState<string>(initial?.coffee_id ?? "");
  const [dose, setDose] = useState(str(initial?.dose_g));
  const [water, setWater] = useState(str(initial?.water_g));
  const [waterTemp, setWaterTemp] = useState(str(initial?.water_temp_c));
  const [timeMinutes, setTimeMinutes] = useState(
    totalTime != null ? String(Math.floor(totalTime / 60)) : "",
  );
  const [timeSeconds, setTimeSeconds] = useState(
    totalTime != null ? String(totalTime % 60) : "",
  );
  const [appliedRecipeId, setAppliedRecipeId] = useState<string | null>(
    initialAppliedRecipeId,
  );
  const [guidedOpen, setGuidedOpen] = useState(false);
  const [guidedAppliedLabel, setGuidedAppliedLabel] = useState<string | null>(
    null,
  );

  const initialRatio = computeRatio(
    Number(initial?.dose_g),
    Number(initial?.water_g),
  );
  const [ratioText, setRatioText] = useState<string>(() =>
    initialRatio != null
      ? formatRatioInput(initialRatio)
      : formatRatioInput(getDefaultTargetRatio(initialMethod)),
  );
  const [syncMode, setSyncMode] = useState<"ratio" | "water">(
    isEdit ? "water" : "ratio",
  );
  const [ratioCustomized, setRatioCustomized] = useState<boolean>(
    initialRatio != null,
  );

  const [grinderId, setGrinderId] = useState(initial?.grinder_id ?? "");
  const [grindClicks, setGrindClicks] = useState(str(initial?.grind_clicks));
  const [grindSize, setGrindSize] = useState<string>(
    initial?.grind_size ?? METHODS_BY_KEY[initialMethod].grindHint,
  );
  const [grindSizeCustomized, setGrindSizeCustomized] = useState<boolean>(
    initial?.grind_size != null,
  );
  const grinder = grinders.find((g) => g.id === grinderId);
  // Existing recipes retain their original adjustment system after a grinder is edited.
  const grindType = brew?.grinder_id && grinderId === brew.grinder_id
    ? (brew.grind_clicks != null ? "clicks" : "general")
    : grinder?.grind_type;

  const ratio = computeRatio(Number(dose), Number(water));
  const activeRatio = Number(ratioText);
  const displayRatio =
    Number.isFinite(activeRatio) && activeRatio > 0 ? activeRatio : ratio;
  const presets = getMethodRatioPresets(method);
  const hint = METHODS_BY_KEY[method];
  const matchingRecipes = !isEdit
    ? filterMatchingRecipesForDraft(savedRecipes, method, coffeeId)
    : [];

  function handleMethodChange(nextMethod: MethodKey) {
    setMethod(nextMethod);
    setAppliedRecipeId(null);
    if (!isEdit && !grindSizeCustomized) {
      setGrindSize(METHODS_BY_KEY[nextMethod].grindHint);
    }
    if (!isEdit && !ratioCustomized) {
      const nextDefault = getDefaultTargetRatio(nextMethod);
      setRatioText(formatRatioInput(nextDefault));
      setSyncMode("ratio");
      const computedWater = computeWaterFromRatio(Number(dose), nextDefault);
      if (computedWater != null) setWater(String(computedWater));
    }
  }

  function handleGrinderChange(nextGrinderId: string) {
    setGrinderId(nextGrinderId);
    setAppliedRecipeId(null);
    if (nextGrinderId !== grinderId) {
      setGrindClicks("");
    }
  }

  function applySavedRecipe(r: SavedRecipe) {
    setAppliedRecipeId(r.id);
    if (isMethodKey(r.method)) {
      setMethod(r.method);
    }
    if (!coffeeId && r.coffee_available && r.coffee_id) {
      setCoffeeId(r.coffee_id);
    }
    setDose(str(r.dose_g));
    setWater(str(r.water_g));
    const rRatio = computeRatio(Number(r.dose_g), Number(r.water_g));
    if (rRatio != null) {
      setRatioText(formatRatioInput(rRatio));
      setSyncMode("ratio");
      setRatioCustomized(true);
    }
    setWaterTemp(str(r.water_temp_c));
    setGrinderId(r.grinder_id ?? "");
    setGrindClicks(str(r.grind_clicks));
    const nextHint = isMethodKey(r.method)
      ? METHODS_BY_KEY[r.method].grindHint
      : hint.grindHint;
    setGrindSize(r.grind_size ?? nextHint);
    setGrindSizeCustomized(r.grind_size != null);
    const t = r.total_time_seconds;
    setTimeMinutes(t != null ? String(Math.floor(t / 60)) : "");
    setTimeSeconds(t != null ? String(t % 60) : "");
  }

  function applyTargetRatio(nextRatio: number) {
    setRatioText(formatRatioInput(nextRatio));
    setSyncMode("ratio");
    setRatioCustomized(true);
    const computedWater = computeWaterFromRatio(Number(dose), nextRatio);
    if (computedWater != null) setWater(String(computedWater));
  }

  function handleRatioInputChange(raw: string) {
    setRatioText(raw);
    setSyncMode("ratio");
    setRatioCustomized(true);
    const computedWater = computeWaterFromRatio(Number(dose), Number(raw));
    if (computedWater != null) setWater(String(computedWater));
  }

  function handleRatioBlur() {
    const parsed = Number(ratioText);
    if (Number.isFinite(parsed) && parsed > 0) {
      setRatioText(formatRatioInput(parsed));
    } else if (ratio != null) {
      setRatioText(formatRatioInput(ratio));
    }
  }

  function handleDoseChange(raw: string) {
    setDose(raw);
    const doseNum = Number(raw);
    if (raw.trim() === "" || !Number.isFinite(doseNum) || doseNum <= 0) return;

    const targetRatio = Number(ratioText);
    if (
      syncMode === "ratio" &&
      Number.isFinite(targetRatio) &&
      targetRatio > 0
    ) {
      const computedWater = computeWaterFromRatio(doseNum, targetRatio);
      if (computedWater != null) setWater(String(computedWater));
    } else {
      const nextRatio = computeRatio(doseNum, Number(water));
      if (nextRatio != null) setRatioText(formatRatioInput(nextRatio));
    }
  }

  function handleWaterChange(raw: string) {
    setWater(raw);
    setSyncMode("water");
    setRatioCustomized(true);
    const nextRatio = computeRatio(Number(dose), Number(raw));
    if (nextRatio != null) setRatioText(formatRatioInput(nextRatio));
  }

  function applyGuidedResult(result: GuidedBrewResult) {
    setDose(String(result.doseG));
    setWater(String(result.waterG));
    const nextRatio = computeRatio(result.doseG, result.waterG);
    if (nextRatio != null) {
      setRatioText(formatRatioInput(nextRatio));
      setSyncMode("ratio");
      setRatioCustomized(true);
    }
    setWaterTemp(String(result.waterTempC));
    setTimeMinutes(String(Math.floor(result.totalTimeSeconds / 60)));
    setTimeSeconds(String(result.totalTimeSeconds % 60));
    setGuidedAppliedLabel(result.recipeName);
  }

  return (
    <>
    <form action={formAction} className="flex flex-col gap-5">
      {isEdit && <input type="hidden" name="id" value={brew.id} />}

      <section className="flex flex-col gap-4">
        <MethodPicker
          value={method}
          onChange={handleMethodChange}
          initialFavorites={resolvedFavorites}
          preserveNonFavoriteSelection={isEdit}
        />

        {!isEdit && hasGuidedRecipes(method) && (
          <button
            type="button"
            onClick={() => setGuidedOpen(true)}
            className="group flex w-full cursor-pointer items-center justify-between gap-3 rounded-2xl border border-primary/20 bg-tint/70 px-3.5 py-2.5 text-left transition-all hover:border-primary/40 hover:bg-tint active:scale-[0.99]"
          >
            <span className="flex min-w-0 items-center gap-2.5">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-surface text-primary shadow-2xs">
                <Timer className="h-4 w-4" />
              </span>
              <span className="min-w-0">
                <span className="block text-xs font-semibold text-primary">
                  Preparación guiada · {hint.name}
                </span>
                <span className="block truncate text-[11px] text-primary/75">
                  {guidedAppliedLabel
                    ? `Aplicada: ${guidedAppliedLabel} · tocar para repetir`
                    : "Temporizador paso a paso (Clásica, Switch, 4:6, Rápida)"}
                </span>
              </span>
            </span>
            <ChevronRight className="h-4 w-4 shrink-0 text-primary transition-transform group-hover:translate-x-0.5" />
          </button>
        )}

        <Field label="Café" htmlFor="coffee_id" hint="Opcional — elige de tu biblioteca.">
          <Select
            id="coffee_id"
            name="coffee_id"
            value={coffeeId}
            onChange={(e) => {
              setCoffeeId(e.target.value);
              setAppliedRecipeId(null);
            }}
          >
            <option value="">— Sin asignar —</option>
            {coffees.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
                {c.roaster ? ` · ${c.roaster}` : ""}
                {c.finished ? " (acabado)" : ""}
              </option>
            ))}
          </Select>
        </Field>

        {matchingRecipes.length > 0 && (
          <SavedRecipesSlider
            key={`${method}-${coffeeId}`}
            recipes={matchingRecipes}
            appliedId={appliedRecipeId}
            showCoffeeName={!coffeeId}
            onApply={applySavedRecipe}
          />
        )}

        <Field label="Fecha y hora" htmlFor="brewed_at">
          <BrewDateInput brewedAt={brew?.brewed_at} />
        </Field>
      </section>

      {/* Recipe */}
      <section className="rounded-3xl border border-border bg-surface p-5 shadow-[var(--shadow-card)]">
        <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-foreground">Receta</h2>
            <div
              role="group"
              aria-label="Atajos de ratio"
              className="mt-1.5 flex flex-wrap items-center gap-1.5"
            >
              {presets.map((preset) => {
                const isPresetActive =
                  displayRatio != null && Math.abs(displayRatio - preset) < 0.05;
                return (
                  <button
                    key={preset}
                    type="button"
                    aria-pressed={isPresetActive}
                    onClick={() => applyTargetRatio(preset)}
                    className={cn(
                      "cursor-pointer rounded-full border px-2.5 py-0.5 font-mono text-xs tabular-nums transition-all active:scale-95",
                      isPresetActive
                        ? "border-primary bg-tint font-semibold text-primary"
                        : "border-border bg-background/60 text-muted hover:border-border-strong hover:text-foreground",
                    )}
                  >
                    {formatPresetLabel(preset)}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-col items-end">
            <label htmlFor="target_ratio" className="mb-1 text-xs text-muted">
              Ratio objetivo
            </label>
            <div className="flex items-center gap-1 rounded-2xl border border-border bg-background/60 p-1">
              <button
                type="button"
                aria-label="Disminuir ratio"
                onClick={() =>
                  applyTargetRatio(stepTargetRatio(displayRatio, -1, method))
                }
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-xl border border-border bg-surface text-primary transition-all hover:border-border-strong active:scale-95"
              >
                <Minus className="h-3.5 w-3.5" />
              </button>
              <div className="flex items-center px-1.5 font-mono font-semibold text-accent">
                <span className="text-sm">1:</span>
                <input
                  id="target_ratio"
                  type="number"
                  inputMode="decimal"
                  step="0.1"
                  min="1"
                  max="30"
                  aria-label="Partes de agua por gramo de café"
                  value={ratioText}
                  onChange={(e) => handleRatioInputChange(e.target.value)}
                  onBlur={handleRatioBlur}
                  placeholder={formatRatioInput(getDefaultTargetRatio(method))}
                  className="w-12 bg-transparent text-center font-mono text-base font-semibold text-accent tabular-nums focus:outline-none"
                />
              </div>
              <button
                type="button"
                aria-label="Aumentar ratio"
                onClick={() =>
                  applyTargetRatio(stepTargetRatio(displayRatio, 1, method))
                }
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-xl border border-border bg-surface text-primary transition-all hover:border-border-strong active:scale-95"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>

        <div className="mb-4 flex flex-col gap-2">
          <Field label="Moledor" htmlFor="grinder_id">
            <Select id="grinder_id" name="grinder_id" value={grinderId} onChange={(e) => handleGrinderChange(e.target.value)}>
              <option value="">— Sin asignar (molienda general) —</option>
              {grinders.map((g) => {
                const historical = g.id === brew?.grinder_id;
                const type = historical ? (brew.grind_clicks != null ? "clicks" : "general") : g.grind_type;
                return <option key={g.id} value={g.id}>
                  {historical ? brew.grinder_name ?? g.name : g.name}{g.archived ? " (eliminado)" : ""} · {type === "clicks" ? "Clics" : "General"}
                </option>;
              })}
            </Select>
          </Field>
          <Link href="/grinders" className="text-xs text-primary hover:underline">{grinders.filter((g) => !g.archived).length === 0 ? "Agregar mi primer moledor" : "Administrar moledores"}</Link>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <Field label="Café (g)" htmlFor="dose_g" hint="Tu dosis en gramos.">
            <Input
              id="dose_g"
              name="dose_g"
              type="number"
              inputMode="decimal"
              step="0.1"
              placeholder="18"
              value={dose}
              onChange={(e) => handleDoseChange(e.target.value)}
            />
          </Field>
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between gap-1">
              <Label htmlFor="water_g">Agua (g)</Label>
              {syncMode === "ratio" && Number(water) > 0 && (
                <span className="rounded-full bg-accent/10 px-2 py-0.5 text-xs font-medium text-accent">
                  a verter
                </span>
              )}
            </div>
            <Input
              id="water_g"
              name="water_g"
              type="number"
              inputMode="decimal"
              step="any"
              placeholder={String(
                computeWaterFromRatio(
                  18,
                  displayRatio ?? getDefaultTargetRatio(method),
                ) ?? 288,
              )}
              value={water}
              onChange={(e) => handleWaterChange(e.target.value)}
              className={cn(
                syncMode === "ratio" &&
                  Number(water) > 0 &&
                  "border-border-strong bg-surface-elevated",
              )}
            />
            <p className="text-xs text-muted">
              {syncMode === "ratio"
                ? Number(dose) > 0 && Number.isFinite(activeRatio) && activeRatio > 0
                  ? `Auto: ${dose} g × ${activeRatio.toFixed(1)}`
                  : "Escribe el café para calcular el agua."
                : "Ajustado manualmente."}
            </p>
          </div>
          <Field label="Temp. (°C)" htmlFor="water_temp_c" hint="Típico ~93°C">
            <Input
              id="water_temp_c"
              name="water_temp_c"
              type="number"
              inputMode="decimal"
              step="0.5"
              placeholder="93"
              value={waterTemp}
              onChange={(e) => setWaterTemp(e.target.value)}
            />
          </Field>
          {grindType === "clicks" ? (
            <Field key={`clicks-${grinderId}`} className="reveal" label="Molienda (clics)" htmlFor="grind_clicks" hint="Cantidad de clics desde cero.">
              <Input
                id="grind_clicks"
                name="grind_clicks"
                type="number"
                inputMode="numeric"
                min="0"
                max="2147483647"
                step="1"
                required
                value={grindClicks}
                onChange={(e) => setGrindClicks(e.target.value)}
                placeholder="24"
              />
            </Field>
          ) : (
            <Field key={`general-${grinderId}`} className="reveal" label="Molienda" htmlFor="grind_size" hint={hint.grindHint}>
              <Select
                id="grind_size"
                name="grind_size"
                value={grindSize}
                onChange={(e) => {
                  setGrindSize(e.target.value);
                  setGrindSizeCustomized(true);
                }}
              >
                <option value="">—</option>
                {GRIND_SIZES.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </Select>
            </Field>
          )}
        </div>

        <div className="mt-4">
          <Field label="Tiempo de extracción">
            <div className="flex items-center gap-2">
              <Input
                name="time_minutes"
                type="number"
                inputMode="numeric"
                min="0"
                placeholder="min"
                aria-label="Minutos"
                value={timeMinutes}
                onChange={(e) => setTimeMinutes(e.target.value)}
              />
              <span className="text-muted">:</span>
              <Input
                name="time_seconds"
                type="number"
                inputMode="numeric"
                min="0"
                max="59"
                placeholder="seg"
                aria-label="Segundos"
                value={timeSeconds}
                onChange={(e) => setTimeSeconds(e.target.value)}
              />
            </div>
          </Field>
        </div>
      </section>

      {/* Result */}
      <section className="flex flex-col gap-4">
        <h2 className="text-sm font-semibold text-foreground">Resultado</h2>
        <BrewRating initialRating={brew?.rating} />
        <Field label="Notas de sabor" htmlFor="flavor_notes">
          <Textarea
            id="flavor_notes"
            name="flavor_notes"
            placeholder="Chocolate, caramelo, acidez cítrica…"
            defaultValue={brew?.flavor_notes ?? ""}
          />
        </Field>
        <Field label="Comentarios" htmlFor="comments">
          <Textarea
            id="comments"
            name="comments"
            placeholder="¿Qué cambiarías la próxima vez?"
            defaultValue={brew?.comments ?? ""}
          />
        </Field>
      </section>

      {state.error && (
        <p className="rounded-2xl bg-bad/10 px-4 py-3 text-sm text-bad">
          {state.error}
        </p>
      )}

      <div className="flex gap-3">
        <Button
          type="button"
          variant="outline"
          size="lg"
          className="flex-1"
          onClick={() => router.back()}
        >
          Cancelar
        </Button>
        <div className="flex-1">
          <SubmitButton isEdit={isEdit} />
        </div>
      </div>
    </form>

    {guidedOpen && (
      <GuidedBrewModal
        open={guidedOpen}
        method={method}
        initialDose={Number(dose) > 0 ? Number(dose) : null}
        initialWater={Number(water) > 0 ? Number(water) : null}
        initialTemp={Number(waterTemp) > 0 ? Number(waterTemp) : null}
        onClose={() => setGuidedOpen(false)}
        onApply={applyGuidedResult}
      />
    )}
    </>
  );
}
