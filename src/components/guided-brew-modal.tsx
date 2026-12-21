"use client";

import {
  Check,
  Pause,
  Play,
  RotateCcw,
  SkipForward,
  SlidersHorizontal,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { formatTime, type MethodKey } from "@/lib/domain";
import {
  formatValveLabel,
  getGuidedProgress,
  getGuidedRecipesForMethod,
  getRecipeTotalDuration,
  resolveGuidedSteps,
  type GuidedRecipe,
  type GuidedStepKind,
  type ResolvedGuidedStep,
} from "@/lib/guided-recipes";
import {
  computeWaterFromRatio,
  formatPresetLabel,
  getMethodRatioPresets,
} from "@/lib/ratio-calculator";
import { cn } from "@/lib/utils";

export interface GuidedBrewResult {
  recipeId: string;
  recipeName: string;
  doseG: number;
  waterG: number;
  waterTempC: number;
  totalTimeSeconds: number;
}

interface GuidedBrewModalProps {
  open: boolean;
  method: MethodKey;
  initialDose?: number | null;
  initialWater?: number | null;
  initialTemp?: number | null;
  onClose: () => void;
  onApply: (result: GuidedBrewResult) => void;
}

type ModalPhase = "setup" | "running" | "paused";

const STEP_COLORS: Record<GuidedStepKind, string> = {
  bloom: "var(--color-accent)",
  pour: "var(--color-primary)",
  wait: "var(--color-mid)",
  drawdown: "var(--color-good)",
};

const DIAL_SIZE = 300;
const DIAL_CENTER = DIAL_SIZE / 2;
const RING_RADIUS = 132;
const TICK_OUTER = 120;
const TICK_INNER_MINOR = 114;
const TICK_INNER_MAJOR = 109;

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

function describeArc(
  cx: number,
  cy: number,
  r: number,
  startDeg: number,
  endDeg: number,
): string {
  const clampedEnd = Math.min(endDeg, startDeg + 359.5);
  if (clampedEnd <= startDeg) return "";
  const start = polarToCartesian(cx, cy, r, startDeg);
  const end = polarToCartesian(cx, cy, r, clampedEnd);
  const largeArc = clampedEnd - startDeg > 180 ? 1 : 0;
  return `M ${start.x.toFixed(2)} ${start.y.toFixed(2)} A ${r} ${r} 0 ${largeArc} 1 ${end.x.toFixed(2)} ${end.y.toFixed(2)}`;
}

function playGentleChime(
  ctx: AudioContext | null,
  kind: "tick" | "step" | "finish",
) {
  if (!ctx) return;
  try {
    if (ctx.state === "suspended") {
      void ctx.resume();
    }
    const now = ctx.currentTime;
    const notes =
      kind === "tick"
        ? [{ freq: 520, offset: 0, dur: 0.08, gain: 0.035 }]
        : kind === "step"
          ? [
              { freq: 587.33, offset: 0, dur: 0.14, gain: 0.06 },
              { freq: 880, offset: 0.11, dur: 0.22, gain: 0.055 },
            ]
          : [
              { freq: 523.25, offset: 0, dur: 0.16, gain: 0.055 },
              { freq: 659.25, offset: 0.12, dur: 0.16, gain: 0.055 },
              { freq: 783.99, offset: 0.24, dur: 0.3, gain: 0.06 },
            ];

    for (const n of notes) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(n.freq, now + n.offset);
      gain.gain.setValueAtTime(0.0001, now + n.offset);
      gain.gain.exponentialRampToValueAtTime(n.gain, now + n.offset + 0.015);
      gain.gain.exponentialRampToValueAtTime(
        0.0001,
        now + n.offset + n.dur,
      );
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + n.offset);
      osc.stop(now + n.offset + n.dur + 0.02);
    }
  } catch {
    // Audio playback is best-effort only.
  }
}

function CircularBrewDial({
  steps,
  totalDurationSec,
  elapsedSec,
  currentStep,
  stepRemainingSec,
  isOvertime,
  overtimeSec,
}: {
  steps: ResolvedGuidedStep[];
  totalDurationSec: number;
  elapsedSec: number;
  currentStep: ResolvedGuidedStep;
  stepRemainingSec: number;
  isOvertime: boolean;
  overtimeSec: number;
}) {
  const gapDeg = steps.length > 1 ? 3.5 : 0;
  const activeColor = isOvertime
    ? "var(--color-good)"
    : STEP_COLORS[currentStep.kind];

  const activeAngle =
    totalDurationSec > 0
      ? Math.min(1, elapsedSec / totalDurationSec) * 360
      : 0;
  const tipPos = polarToCartesian(
    DIAL_CENTER,
    DIAL_CENTER,
    RING_RADIUS,
    activeAngle,
  );

  const ticks = useMemo(() => {
    return Array.from({ length: 60 }, (_, i) => {
      const deg = i * 6;
      const major = i % 5 === 0;
      const outer = polarToCartesian(DIAL_CENTER, DIAL_CENTER, TICK_OUTER, deg);
      const inner = polarToCartesian(
        DIAL_CENTER,
        DIAL_CENTER,
        major ? TICK_INNER_MAJOR : TICK_INNER_MINOR,
        deg,
      );
      return { i, major, outer, inner };
    });
  }, []);

  return (
    <div className="relative mx-auto aspect-square w-[min(80vw,308px)] select-none">
      <svg
        viewBox={`0 0 ${DIAL_SIZE} ${DIAL_SIZE}`}
        className="h-full w-full overflow-visible"
        aria-hidden="true"
      >
        {/* Inner dial surface */}
        <circle
          cx={DIAL_CENTER}
          cy={DIAL_CENTER}
          r={RING_RADIUS - 8}
          className="fill-surface/75 stroke-border/60"
          strokeWidth={1}
        />

        {/* 60 subtle clock ticks */}
        {ticks.map(({ i, major, outer, inner }) => (
          <line
            key={i}
            x1={outer.x}
            y1={outer.y}
            x2={inner.x}
            y2={inner.y}
            className={
              major ? "stroke-muted/45" : "stroke-muted/20"
            }
            strokeWidth={major ? 1.8 : 1}
            strokeLinecap="round"
          />
        ))}

        {/* Segmented track & active progress arcs */}
        {steps.map((step) => {
          const startDeg =
            totalDurationSec > 0
              ? (step.startSec / totalDurationSec) * 360 + gapDeg / 2
              : 0;
          const endDeg =
            totalDurationSec > 0
              ? (step.endSec / totalDurationSec) * 360 - gapDeg / 2
              : 360;
          const color = STEP_COLORS[step.kind];
          const trackD = describeArc(
            DIAL_CENTER,
            DIAL_CENTER,
            RING_RADIUS,
            startDeg,
            endDeg,
          );

          const stepFraction =
            elapsedSec <= step.startSec
              ? 0
              : elapsedSec >= step.endSec
                ? 1
                : (elapsedSec - step.startSec) / step.durationSec;

          const fillEndDeg = startDeg + (endDeg - startDeg) * stepFraction;
          const fillD =
            stepFraction > 0.002
              ? describeArc(
                  DIAL_CENTER,
                  DIAL_CENTER,
                  RING_RADIUS,
                  startDeg,
                  fillEndDeg,
                )
              : "";

          return (
            <g key={step.id}>
              {trackD && (
                <path
                  d={trackD}
                  fill="none"
                  stroke={color}
                  strokeOpacity={0.22}
                  strokeWidth={5.5}
                  strokeLinecap="round"
                />
              )}
              {fillD && (
                <path
                  d={fillD}
                  fill="none"
                  stroke={color}
                  strokeWidth={6}
                  strokeLinecap="round"
                />
              )}
            </g>
          );
        })}

        {/* Active tip indicator dot */}
        {elapsedSec > 0 && !isOvertime && (
          <circle
            cx={tipPos.x}
            cy={tipPos.y}
            r={5.5}
            fill="var(--color-background)"
            stroke={activeColor}
            strokeWidth={3}
          />
        )}
      </svg>

      {/* Center readout */}
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-8 text-center">
        <span
          className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-1 text-xs font-semibold tracking-wide text-white shadow-2xs"
          style={{ backgroundColor: activeColor }}
        >
          {isOvertime ? "Tiempo sugerido" : currentStep.badge}
        </span>

        <div className="mt-2 font-sans text-[56px] font-bold leading-none tracking-tight text-foreground tabular-nums">
          {isOvertime
            ? formatTime(Math.floor(elapsedSec))
            : formatTime(stepRemainingSec)}
        </div>

        <p className="mt-2.5 text-base font-semibold leading-snug text-foreground">
          {isOvertime ? "Deja terminar el filtrado" : currentStep.instruction}
        </p>

        {isOvertime ? (
          <p className="mt-1 font-mono text-xs font-medium text-primary tabular-nums">
            +{formatTime(Math.floor(overtimeSec))} sobre sugerido
          </p>
        ) : (
          currentStep.note && (
            <p className="mt-1 line-clamp-2 max-w-[185px] text-[11px] leading-snug text-muted">
              {currentStep.note}
            </p>
          )
        )}
      </div>
    </div>
  );
}

export function GuidedBrewModal({
  open,
  method,
  initialDose,
  initialWater,
  initialTemp,
  onClose,
  onApply,
}: GuidedBrewModalProps) {
  const recipes = useMemo(() => getGuidedRecipesForMethod(method), [method]);
  const defaultRecipe: GuidedRecipe | undefined = recipes[0];

  const [selectedRecipeId, setSelectedRecipeId] = useState<string>(
    defaultRecipe?.id ?? "",
  );
  const recipe =
    recipes.find((r) => r.id === selectedRecipeId) ?? defaultRecipe;

  const [doseG, setDoseG] = useState<number>(() =>
    initialDose && initialDose > 0
      ? initialDose
      : (defaultRecipe?.defaultDoseG ?? 15),
  );
  const [ratio, setRatio] = useState<number>(() => {
    if (initialDose && initialDose > 0 && initialWater && initialWater > 0) {
      return Math.round((initialWater / initialDose) * 10) / 10;
    }
    return defaultRecipe?.defaultRatio ?? 16;
  });
  const [tempC, setTempC] = useState<number>(() =>
    initialTemp && initialTemp > 0
      ? initialTemp
      : (defaultRecipe?.defaultTempC ?? 93),
  );

  const [phase, setPhase] = useState<ModalPhase>("setup");
  const [elapsedSec, setElapsedSec] = useState<number>(0);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);

  const audioCtxRef = useRef<AudioContext | null>(null);
  const wakeLockRef = useRef<{ release: () => Promise<void> } | null>(null);
  const lastStepIndexRef = useRef<number>(0);
  const lastCountdownSecRef = useRef<number | null>(null);
  const reachedSuggestedRef = useRef<boolean>(false);
  const startAnchorRef = useRef<number>(0);

  const totalWaterG = useMemo(() => {
    const computed = computeWaterFromRatio(doseG, ratio);
    return computed ?? Math.round((recipe?.defaultDoseG ?? 15) * 16);
  }, [doseG, ratio, recipe]);

  const steps = useMemo(() => {
    if (!recipe) return [];
    return resolveGuidedSteps(recipe, totalWaterG, tempC);
  }, [recipe, totalWaterG, tempC]);

  const progress = useMemo(() => {
    if (steps.length === 0) return null;
    return getGuidedProgress(steps, elapsedSec);
  }, [steps, elapsedSec]);

  const releaseWakeLock = useCallback(() => {
    const lock = wakeLockRef.current;
    wakeLockRef.current = null;
    if (lock) {
      void lock.release().catch(() => {});
    }
  }, []);

  const requestWakeLock = useCallback(async () => {
    if (
      typeof navigator === "undefined" ||
      !("wakeLock" in navigator) ||
      wakeLockRef.current
    ) {
      return;
    }
    try {
      const wl = (
        navigator as Navigator & {
          wakeLock?: {
            request: (type: "screen") => Promise<{ release: () => Promise<void> }>;
          };
        }
      ).wakeLock;
      if (wl) {
        wakeLockRef.current = await wl.request("screen");
      }
    } catch {
      // Wake Lock is optional; ignore browser restrictions.
    }
  }, []);

  // Lock body scroll while modal is open.
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
      releaseWakeLock();
    };
  }, [open, releaseWakeLock]);

  // Keep Wake Lock active while running.
  useEffect(() => {
    if (!open || phase !== "running") {
      releaseWakeLock();
      return;
    }
    void requestWakeLock();
    const onVisibility = () => {
      if (document.visibilityState === "visible") {
        void requestWakeLock();
      }
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      releaseWakeLock();
    };
  }, [open, phase, requestWakeLock, releaseWakeLock]);

  // High-precision rAF timer loop (keeps running past suggested time for real drawdown).
  useEffect(() => {
    if (!open || phase !== "running" || steps.length === 0) return;

    const totalDuration = steps[steps.length - 1].endSec;
    startAnchorRef.current = performance.now() - elapsedSec * 1000;
    let frameId = 0;

    const tick = (now: number) => {
      const nextElapsed = Math.max(0, (now - startAnchorRef.current) / 1000);
      if (nextElapsed >= totalDuration && !reachedSuggestedRef.current) {
        reachedSuggestedRef.current = true;
        if (soundEnabled) {
          playGentleChime(audioCtxRef.current, "finish");
          navigator.vibrate?.([60, 50, 80]);
        }
      }
      setElapsedSec(nextElapsed);
      frameId = requestAnimationFrame(tick);
    };

    frameId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, phase, steps, soundEnabled]);

  // Audio / haptic cues on step transitions and final 3-second countdown.
  useEffect(() => {
    if (phase !== "running" || !progress) return;

    if (progress.stepIndex !== lastStepIndexRef.current) {
      lastStepIndexRef.current = progress.stepIndex;
      lastCountdownSecRef.current = null;
      if (soundEnabled) {
        playGentleChime(audioCtxRef.current, "step");
        navigator.vibrate?.(40);
      }
      return;
    }

    if (
      progress.nextStep &&
      progress.stepRemainingSec <= 3 &&
      progress.stepRemainingSec >= 1 &&
      lastCountdownSecRef.current !== progress.stepRemainingSec
    ) {
      lastCountdownSecRef.current = progress.stepRemainingSec;
      if (soundEnabled) {
        playGentleChime(audioCtxRef.current, "tick");
      }
    }
  }, [phase, progress, soundEnabled]);

  function ensureAudioContext() {
    if (typeof window === "undefined") return;
    if (!audioCtxRef.current) {
      const AudioCtx =
        window.AudioContext ||
        (window as Window & { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (AudioCtx) {
        audioCtxRef.current = new AudioCtx();
      }
    }
    if (audioCtxRef.current?.state === "suspended") {
      void audioCtxRef.current.resume();
    }
  }

  function handleSelectRecipe(next: GuidedRecipe) {
    setSelectedRecipeId(next.id);
    if (!initialTemp) {
      setTempC(next.defaultTempC);
    }
  }

  function handleStart() {
    ensureAudioContext();
    lastStepIndexRef.current = 0;
    lastCountdownSecRef.current = null;
    reachedSuggestedRef.current = false;
    setElapsedSec(0);
    setPhase("running");
    if (soundEnabled) {
      playGentleChime(audioCtxRef.current, "step");
    }
  }

  function handleTogglePause() {
    ensureAudioContext();
    setPhase((prev) => (prev === "running" ? "paused" : "running"));
  }

  function handleReset() {
    setElapsedSec(0);
    lastStepIndexRef.current = 0;
    lastCountdownSecRef.current = null;
    reachedSuggestedRef.current = false;
    setPhase("setup");
  }

  function handleSkipStep() {
    if (!progress || !progress.nextStep) return;
    const nextStart = progress.nextStep.startSec;
    lastStepIndexRef.current = progress.stepIndex + 1;
    lastCountdownSecRef.current = null;
    setElapsedSec(nextStart);
    startAnchorRef.current = performance.now() - nextStart * 1000;
    if (soundEnabled) {
      playGentleChime(audioCtxRef.current, "step");
    }
  }

  function handleApplyToForm() {
    if (!recipe) return;
    onApply({
      recipeId: recipe.id,
      recipeName: recipe.name,
      doseG,
      waterG: totalWaterG,
      waterTempC: tempC,
      totalTimeSeconds: Math.max(1, Math.floor(elapsedSec)),
    });
    onClose();
  }

  if (!open || !recipe || !progress) return null;

  const ratioPresets = getMethodRatioPresets(method);
  const currentValve = formatValveLabel(progress.currentStep.valve);
  const nextValve = formatValveLabel(progress.nextStep?.valve);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Preparación guiada ${recipe.name}`}
      className="fixed inset-0 z-50 flex flex-col bg-background"
    >
      {/* Top Bar */}
      <header className="mx-auto flex w-full max-w-lg items-center justify-between gap-2 px-5 pb-2 pt-5">
        <button
          type="button"
          onClick={onClose}
          aria-label="Cerrar preparación guiada"
          className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-border bg-surface/85 text-foreground transition-colors hover:border-border-strong active:scale-95"
        >
          <X className="h-4.5 w-4.5" />
        </button>

        {phase === "setup" ? (
          <div className="text-center">
            <div className="text-sm font-semibold text-foreground">
              Preparación guiada
            </div>
            <div className="text-[11px] text-muted">V60 · Paso a paso</div>
          </div>
        ) : (
          <div className="flex items-baseline gap-1 font-sans text-lg font-bold tracking-tight tabular-nums">
            <span className="text-foreground">
              {formatTime(Math.floor(elapsedSec))}
            </span>
            <span className="text-sm font-medium text-muted">
              / ~{formatTime(progress.totalDurationSec)}
            </span>
          </div>
        )}

        <button
          type="button"
          onClick={() => setSoundEnabled((prev) => !prev)}
          aria-label={soundEnabled ? "Silenciar avisos" : "Activar avisos"}
          aria-pressed={soundEnabled}
          title={soundEnabled ? "Sonido activado" : "Sonido silenciado"}
          className={cn(
            "flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border transition-colors active:scale-95",
            soundEnabled
              ? "border-border bg-surface/85 text-foreground hover:border-border-strong"
              : "border-border/60 bg-surface-muted/70 text-muted",
          )}
        >
          {soundEnabled ? (
            <Volume2 className="h-4.5 w-4.5" />
          ) : (
            <VolumeX className="h-4.5 w-4.5" />
          )}
        </button>
      </header>

      {/* Body */}
      <div className="mx-auto flex w-full max-w-lg flex-1 flex-col overflow-y-auto px-5 pb-8 pt-2">
        {phase === "setup" ? (
          <div className="flex flex-1 flex-col gap-4">
            {/* Recipe selector */}
            <section>
              <div className="mb-2 flex items-center justify-between">
                <h2 className="text-xs font-semibold uppercase tracking-[0.14em] text-muted">
                  Elige una receta
                </h2>
                <span className="text-xs text-muted">
                  {recipes.length} opciones V60
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                {recipes.map((item) => {
                  const active = item.id === recipe.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleSelectRecipe(item)}
                      className={cn(
                        "flex cursor-pointer flex-col items-start rounded-2xl border p-3.5 text-left transition-all active:scale-[0.98]",
                        active
                          ? "border-primary bg-tint text-primary ring-1 ring-primary"
                          : "border-border bg-surface text-foreground hover:border-border-strong",
                      )}
                    >
                      <div className="flex w-full items-center justify-between gap-1">
                        <span className="text-sm font-semibold">
                          {item.shortName}
                        </span>
                        <span
                          className={cn(
                            "font-mono text-[11px] tabular-nums",
                            active ? "text-primary" : "text-muted",
                          )}
                        >
                          ~{formatTime(getRecipeTotalDuration(item))}
                        </span>
                      </div>
                      <p
                        className={cn(
                          "mt-1 line-clamp-2 text-[11px] leading-snug",
                          active ? "text-primary/85" : "text-muted",
                        )}
                      >
                        {item.tagline}
                      </p>
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Quick parameters */}
            <section className="rounded-3xl border border-border bg-surface p-4 shadow-[var(--shadow-card)]">
              <div className="mb-3 flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-foreground">
                  <SlidersHorizontal className="h-3.5 w-3.5 text-primary" />
                  Ajuste rápido
                </span>
                <span className="rounded-full bg-tint px-2.5 py-0.5 font-mono text-xs font-semibold text-primary tabular-nums">
                  {doseG}g → {totalWaterG}g
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <label className="flex flex-col gap-1">
                  <span className="text-[11px] font-medium text-muted">
                    Café (g)
                  </span>
                  <input
                    type="number"
                    inputMode="decimal"
                    min="5"
                    max="100"
                    step="0.5"
                    value={doseG}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      if (Number.isFinite(val) && val > 0) setDoseG(val);
                    }}
                    className="h-10 rounded-xl border border-border bg-background/70 px-3 font-mono text-sm font-semibold text-foreground tabular-nums focus:border-primary focus:outline-none"
                  />
                </label>

                <label className="flex flex-col gap-1">
                  <span className="text-[11px] font-medium text-muted">
                    Temp. (°C)
                  </span>
                  <input
                    type="number"
                    inputMode="decimal"
                    min="60"
                    max="100"
                    step="1"
                    value={tempC}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      if (Number.isFinite(val) && val > 0) setTempC(val);
                    }}
                    className="h-10 rounded-xl border border-border bg-background/70 px-3 font-mono text-sm font-semibold text-foreground tabular-nums focus:border-primary focus:outline-none"
                  />
                </label>
              </div>

              <div className="mt-3 flex items-center justify-between gap-2">
                <span className="text-[11px] font-medium text-muted">
                  Ratio
                </span>
                <div className="flex items-center gap-1.5">
                  {ratioPresets.map((preset) => {
                    const active = Math.abs(ratio - preset) < 0.05;
                    return (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => setRatio(preset)}
                        className={cn(
                          "cursor-pointer rounded-full border px-3 py-1 font-mono text-xs tabular-nums transition-all active:scale-95",
                          active
                            ? "border-primary bg-tint font-semibold text-primary"
                            : "border-border bg-background/60 text-muted hover:text-foreground",
                        )}
                      >
                        {formatPresetLabel(preset)}
                      </button>
                    );
                  })}
                </div>
              </div>
            </section>

            {/* Step preview */}
            <section className="rounded-3xl border border-border bg-surface p-4 shadow-[var(--shadow-card)]">
              <div className="mb-2.5 flex items-center justify-between">
                <h3 className="text-xs font-semibold text-foreground">
                  Pasos · {recipe.name}
                </h3>
                <span className="font-mono text-xs text-muted tabular-nums">
                  ~{formatTime(progress.totalDurationSec)} sugerido
                </span>
              </div>
              <ol className="flex flex-col gap-2">
                {steps.map((s) => {
                  const valve = formatValveLabel(s.valve);
                  return (
                    <li
                      key={s.id}
                      className="flex items-center gap-2.5 text-xs"
                    >
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-full"
                        style={{ backgroundColor: STEP_COLORS[s.kind] }}
                      />
                      <span className="w-9 shrink-0 font-mono text-muted tabular-nums">
                        {formatTime(s.startSec)}
                      </span>
                      <span className="min-w-0 flex-1 truncate font-medium text-foreground">
                        {s.badge} · {s.instruction}
                      </span>
                      {valve && (
                        <span
                          className={cn(
                            "shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold",
                            s.valve === "closed"
                              ? "bg-accent/15 text-accent"
                              : "bg-tint text-primary",
                          )}
                        >
                          {valve}
                        </span>
                      )}
                    </li>
                  );
                })}
              </ol>
            </section>

            <div className="mt-auto pt-2">
              <Button
                type="button"
                size="lg"
                className="w-full"
                onClick={handleStart}
              >
                <Play className="h-4 w-4 fill-current" />
                Comenzar preparación
              </Button>
            </div>
          </div>
        ) : (
          /* Active / Paused / Finished Timer View */
          <div className="flex flex-1 flex-col items-center justify-between gap-4 py-1">
            <div className="text-xs font-medium text-muted">
              {recipe.name} · {doseG}g café
            </div>

            <CircularBrewDial
              steps={steps}
              totalDurationSec={progress.totalDurationSec}
              elapsedSec={elapsedSec}
              currentStep={progress.currentStep}
              stepRemainingSec={progress.stepRemainingSec}
              isOvertime={progress.isFinished}
              overtimeSec={progress.overtimeSec}
            />

            {/* Live water progress */}
            <div className="flex items-baseline gap-1 font-sans text-2xl font-bold tracking-tight tabular-nums">
              <span className="text-foreground">{progress.liveWaterG}g</span>
              <span className="text-base font-medium text-muted">
                / {totalWaterG}g
              </span>
            </div>

            {/* Split CURRENT / NEXT card inspired by reference */}
            <div className="grid w-full grid-cols-2 divide-x divide-border rounded-2xl border-2 border-border-strong bg-surface/95 px-4 py-3 shadow-[var(--shadow-card)]">
              <div className="pr-3">
                <div className="text-[10px] font-semibold uppercase tracking-[0.14em] text-muted">
                  Actual
                </div>
                <div className="mt-1 flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                  <span className="text-base font-bold text-foreground">
                    {currentValve ?? progress.currentStep.badge}
                  </span>
                  <span className="font-mono text-sm font-bold text-accent tabular-nums">
                    {progress.currentStep.resolvedTempC}°C
                  </span>
                </div>
              </div>

              <div className="pl-3">
                <div className="flex items-center justify-between gap-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-muted">
                  <span>Siguiente</span>
                  {progress.nextStep && (
                    <span className="font-mono tabular-nums">
                      {formatTime(progress.nextStep.startSec)}
                    </span>
                  )}
                </div>
                <div className="mt-1 truncate text-base font-bold text-foreground">
                  {progress.nextStep
                    ? nextValve && nextValve !== currentValve
                      ? `${nextValve} · ${progress.nextStep.badge}`
                      : progress.nextStep.shortLabel
                    : "Detener al terminar goteo"}
                </div>
              </div>
            </div>

            {/* Playback & completion controls */}
            <div className="flex w-full flex-col gap-3 pt-1">
              <div className="flex items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={handleReset}
                  aria-label="Reiniciar preparación"
                  className="flex h-12 w-12 cursor-pointer items-center justify-center rounded-full border border-border bg-surface text-muted transition-colors hover:border-border-strong hover:text-foreground active:scale-95"
                >
                  <RotateCcw className="h-4.5 w-4.5" />
                </button>

                <Button
                  type="button"
                  variant={progress.isFinished ? "outline" : "primary"}
                  size="lg"
                  className="min-w-40 rounded-full"
                  onClick={handleTogglePause}
                >
                  {phase === "running" ? (
                    <>
                      <Pause className="h-4 w-4 fill-current" />
                      Pausar
                    </>
                  ) : (
                    <>
                      <Play className="h-4 w-4 fill-current" />
                      Reanudar
                    </>
                  )}
                </Button>

                <button
                  type="button"
                  onClick={handleSkipStep}
                  disabled={!progress.nextStep}
                  aria-label="Saltar al siguiente paso"
                  className="flex h-12 w-12 cursor-pointer items-center justify-center rounded-full border border-border bg-surface text-muted transition-colors hover:border-border-strong hover:text-foreground active:scale-95 disabled:cursor-not-allowed disabled:opacity-35"
                >
                  <SkipForward className="h-4.5 w-4.5" />
                </button>
              </div>

              {progress.isFinished ? (
                <Button
                  type="button"
                  size="lg"
                  className="w-full"
                  onClick={handleApplyToForm}
                >
                  <Check className="h-4 w-4" />
                  Terminar y aplicar al registro
                </Button>
              ) : (
                elapsedSec >= 5 && (
                  <button
                    type="button"
                    onClick={handleApplyToForm}
                    className="mx-auto cursor-pointer rounded-full px-3 py-1.5 text-xs font-medium text-primary transition-colors hover:bg-tint/70"
                  >
                    Terminar ahora y aplicar al registro
                  </button>
                )
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
