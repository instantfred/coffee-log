import type { MethodKey } from "@/lib/domain";

export type GuidedStepKind = "bloom" | "pour" | "wait" | "drawdown";
export type SwitchValveState = "open" | "closed";

export interface GuidedRecipeStepDef {
  id: string;
  kind: GuidedStepKind;
  /** Badge shown inside the circular dial, e.g. "Bloom", "Vertido 2/3". */
  badge: string;
  /** Compact label used in the NEXT preview card. */
  shortLabel: string;
  /** Step duration in seconds. */
  durationSec: number;
  /** Cumulative fraction of total water reached by the end of this step (0..1). */
  targetWaterFraction: number;
  /** Optional valve state for Hario Switch hybrid recipes. */
  valve?: SwitchValveState;
  /** Optional per-step temperature override in °C. */
  tempC?: number;
  /** Brief guidance tip for the step. */
  note?: string;
}

export interface GuidedRecipe {
  id: string;
  method: MethodKey;
  name: string;
  shortName: string;
  tagline: string;
  defaultDoseG: number;
  defaultRatio: number;
  defaultTempC: number;
  usesSwitch?: boolean;
  steps: GuidedRecipeStepDef[];
}

export interface ResolvedGuidedStep extends GuidedRecipeStepDef {
  startSec: number;
  endSec: number;
  startWaterG: number;
  targetWaterG: number;
  pourDeltaG: number;
  resolvedTempC: number;
  instruction: string;
}

export interface GuidedProgressState {
  totalDurationSec: number;
  clampedElapsedSec: number;
  overallProgress: number;
  stepIndex: number;
  currentStep: ResolvedGuidedStep;
  nextStep: ResolvedGuidedStep | null;
  stepElapsedSec: number;
  stepRemainingSec: number;
  liveWaterG: number;
  isFinished: boolean;
  overtimeSec: number;
}

export const GUIDED_RECIPES: ReadonlyArray<GuidedRecipe> = [
  {
    id: "v60-classic",
    method: "v60",
    name: "V60 Clásica",
    shortName: "Clásica",
    tagline: "Equilibrada en 3 vertidos · limpia y dulce",
    defaultDoseG: 15,
    defaultRatio: 16,
    defaultTempC: 93,
    steps: [
      {
        id: "bloom",
        kind: "bloom",
        badge: "Bloom",
        shortLabel: "Bloom",
        durationSec: 45,
        targetWaterFraction: 0.2,
        note: "Humedece todo el café y gira suavemente",
      },
      {
        id: "pour-1",
        kind: "pour",
        badge: "Vertido 1/2",
        shortLabel: "Vertido 1/2",
        durationSec: 30,
        targetWaterFraction: 0.6,
        note: "Vertido circular constante al centro",
      },
      {
        id: "pause",
        kind: "wait",
        badge: "Pausa",
        shortLabel: "Pausa",
        durationSec: 15,
        targetWaterFraction: 0.6,
        note: "Deja bajar ligeramente el nivel",
      },
      {
        id: "pour-2",
        kind: "pour",
        badge: "Vertido 2/2",
        shortLabel: "Vertido 2/2",
        durationSec: 30,
        targetWaterFraction: 1,
        note: "Completa el agua de forma suave",
      },
      {
        id: "drawdown",
        kind: "drawdown",
        badge: "Filtrado",
        shortLabel: "Filtrado",
        durationSec: 45,
        targetWaterFraction: 1,
        note: "Giro suave y espera el goteo final",
      },
    ],
  },
  {
    id: "v60-switch",
    method: "v60",
    name: "V60 Switch",
    shortName: "Switch",
    tagline: "Híbrida percolación + inmersión · cuerpo sedoso",
    defaultDoseG: 15,
    defaultRatio: 16,
    defaultTempC: 93,
    usesSwitch: true,
    steps: [
      {
        id: "switch-bloom",
        kind: "bloom",
        badge: "Vertido 1/2",
        shortLabel: "Abierta · Bloom",
        durationSec: 15,
        targetWaterFraction: 0.25,
        valve: "open",
        note: "Válvula abierta, humedece parejo",
      },
      {
        id: "switch-perc",
        kind: "pour",
        badge: "Vertido 2/2",
        shortLabel: "Abierta · Percolación",
        durationSec: 30,
        targetWaterFraction: 0.5,
        valve: "open",
        note: "Percolación continua hasta la mitad",
      },
      {
        id: "switch-immersion-pour",
        kind: "pour",
        badge: "Inmersión",
        shortLabel: "Cerrar válvula",
        durationSec: 30,
        targetWaterFraction: 1,
        valve: "closed",
        note: "Cierra la válvula y completa el agua",
      },
      {
        id: "switch-steep",
        kind: "wait",
        badge: "Reposo",
        shortLabel: "Reposo cerrada",
        durationSec: 45,
        targetWaterFraction: 1,
        valve: "closed",
        note: "Mantén cerrada para dulzor y cuerpo",
      },
      {
        id: "switch-release",
        kind: "drawdown",
        badge: "Filtrado",
        shortLabel: "Abrir válvula",
        durationSec: 45,
        targetWaterFraction: 1,
        valve: "open",
        note: "Abre la válvula y deja drenar",
      },
    ],
  },
  {
    id: "v60-46",
    method: "v60",
    name: "Tetsu Kasuya 4:6",
    shortName: "4:6 Kasuya",
    tagline: "5 vertidos iguales · balance y claridad",
    defaultDoseG: 15,
    defaultRatio: 15,
    defaultTempC: 92,
    steps: [
      {
        id: "46-1",
        kind: "bloom",
        badge: "Vertido 1/5",
        shortLabel: "Vertido 1/5",
        durationSec: 45,
        targetWaterFraction: 0.2,
        note: "Primer pulso del 40% (acidez/dulzor)",
      },
      {
        id: "46-2",
        kind: "pour",
        badge: "Vertido 2/5",
        shortLabel: "Vertido 2/5",
        durationSec: 45,
        targetWaterFraction: 0.4,
        note: "Completa el primer 40%",
      },
      {
        id: "46-3",
        kind: "pour",
        badge: "Vertido 3/5",
        shortLabel: "Vertido 3/5",
        durationSec: 45,
        targetWaterFraction: 0.6,
        note: "Inicia el 60% de cuerpo",
      },
      {
        id: "46-4",
        kind: "pour",
        badge: "Vertido 4/5",
        shortLabel: "Vertido 4/5",
        durationSec: 45,
        targetWaterFraction: 0.8,
        note: "Vierte al bajar la cama",
      },
      {
        id: "46-5",
        kind: "pour",
        badge: "Vertido 5/5",
        shortLabel: "Vertido 5/5",
        durationSec: 30,
        targetWaterFraction: 1,
        note: "Último vertido y drenaje final",
      },
    ],
  },
  {
    id: "v60-quick",
    method: "v60",
    name: "V60 Rápida",
    shortName: "Rápida",
    tagline: "Bloom + vertido continuo · simple y diaria",
    defaultDoseG: 15,
    defaultRatio: 16,
    defaultTempC: 94,
    steps: [
      {
        id: "quick-bloom",
        kind: "bloom",
        badge: "Bloom",
        shortLabel: "Bloom",
        durationSec: 35,
        targetWaterFraction: 0.2,
        note: "Humedece toda la cama de café",
      },
      {
        id: "quick-pour",
        kind: "pour",
        badge: "Vertido único",
        shortLabel: "Vertido único",
        durationSec: 55,
        targetWaterFraction: 1,
        note: "Vertido continuo en espiral suave",
      },
      {
        id: "quick-drawdown",
        kind: "drawdown",
        badge: "Filtrado",
        shortLabel: "Filtrado",
        durationSec: 45,
        targetWaterFraction: 1,
        note: "Espera a que drene por completo",
      },
    ],
  },
];

export function getGuidedRecipesForMethod(method: MethodKey): GuidedRecipe[] {
  return GUIDED_RECIPES.filter((r) => r.method === method);
}

export function hasGuidedRecipes(method: MethodKey): boolean {
  return GUIDED_RECIPES.some((r) => r.method === method);
}

export function getRecipeTotalDuration(recipe: GuidedRecipe): number {
  return recipe.steps.reduce((sum, step) => sum + step.durationSec, 0);
}

export function formatValveLabel(valve: SwitchValveState | undefined): string | null {
  if (valve === "open") return "Abierta";
  if (valve === "closed") return "Cerrada";
  return null;
}

export function resolveGuidedSteps(
  recipe: GuidedRecipe,
  totalWaterG: number,
  baseTempC: number,
): ResolvedGuidedStep[] {
  const safeWater =
    Number.isFinite(totalWaterG) && totalWaterG > 0
      ? totalWaterG
      : Math.round(recipe.defaultDoseG * recipe.defaultRatio);
  const safeTemp =
    Number.isFinite(baseTempC) && baseTempC > 0 ? baseTempC : recipe.defaultTempC;

  let cursorSec = 0;
  let prevWaterG = 0;

  return recipe.steps.map((step) => {
    const startSec = cursorSec;
    const endSec = cursorSec + step.durationSec;
    cursorSec = endSec;

    const targetWaterG = Math.round(safeWater * step.targetWaterFraction);
    const pourDeltaG = Math.max(0, targetWaterG - prevWaterG);
    const startWaterG = prevWaterG;
    prevWaterG = targetWaterG;

    let instruction: string;
    if (pourDeltaG > 0) {
      instruction = `Vierte hasta ${targetWaterG}g`;
    } else if (step.kind === "drawdown") {
      instruction =
        step.valve === "open" ? "Abre válvula y filtra" : "Deja filtrar";
    } else {
      instruction =
        step.valve === "closed" ? "Reposa con válvula cerrada" : "Espera y estabiliza";
    }

    return {
      ...step,
      startSec,
      endSec,
      startWaterG,
      targetWaterG,
      pourDeltaG,
      resolvedTempC: step.tempC ?? safeTemp,
      instruction,
    };
  });
}

export function getGuidedProgress(
  steps: ResolvedGuidedStep[],
  elapsedSec: number,
): GuidedProgressState {
  const totalDurationSec =
    steps.length > 0 ? steps[steps.length - 1].endSec : 0;
  const safeElapsed = Math.max(0, elapsedSec);
  const clampedElapsedSec = Math.min(safeElapsed, totalDurationSec);
  const isFinished = totalDurationSec > 0 && safeElapsed >= totalDurationSec;

  let stepIndex = steps.length - 1;
  for (let i = 0; i < steps.length; i++) {
    if (clampedElapsedSec < steps[i].endSec) {
      stepIndex = i;
      break;
    }
  }

  const currentStep = steps[stepIndex];
  const nextStep = stepIndex + 1 < steps.length ? steps[stepIndex + 1] : null;
  const stepElapsedSec = Math.max(
    0,
    Math.min(currentStep.durationSec, clampedElapsedSec - currentStep.startSec),
  );
  const stepRemainingSec = Math.max(
    0,
    Math.ceil(currentStep.durationSec - stepElapsedSec),
  );

  const stepFraction =
    currentStep.durationSec > 0
      ? Math.min(1, stepElapsedSec / currentStep.durationSec)
      : 1;
  const liveWaterG = Math.round(
    currentStep.startWaterG +
      (currentStep.targetWaterG - currentStep.startWaterG) * stepFraction,
  );

  return {
    totalDurationSec,
    clampedElapsedSec,
    overallProgress:
      totalDurationSec > 0 ? clampedElapsedSec / totalDurationSec : 0,
    stepIndex,
    currentStep,
    nextStep,
    stepElapsedSec,
    stepRemainingSec,
    liveWaterG,
    isFinished,
    overtimeSec: Math.max(0, safeElapsed - totalDurationSec),
  };
}
