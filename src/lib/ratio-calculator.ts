import { METHODS_BY_KEY, type MethodKey } from "@/lib/domain";

const MIN_RATIO = 1;
const MAX_RATIO = 30;

/**
 * Three quick-tap ratio presets tailored to each brew method's typical range.
 * Keeps `1:16` accessible on French Press `[15, 18]` and `1:2.2` on Espresso `[2, 2.5]`.
 */
export function getMethodRatioPresets(method: MethodKey): [number, number, number] {
  const [min, max] = METHODS_BY_KEY[method]?.typicalRatio ?? [15, 17];
  const mid =
    min === 15 && max === 18
      ? 16
      : min === 2 && max === 2.5
        ? 2.2
        : Math.round(((min + max) / 2) * 10) / 10;
  return [min, mid, max];
}

export function getDefaultTargetRatio(method: MethodKey): number {
  return getMethodRatioPresets(method)[1];
}

/**
 * Step a target ratio up or down with method-appropriate granularity:
 * `0.1` in the espresso range (< 5), `0.5` for filter / immersion.
 */
export function stepTargetRatio(
  current: number | null | undefined,
  direction: 1 | -1,
  fallbackMethod: MethodKey,
): number {
  const base =
    current != null && Number.isFinite(current) && current > 0
      ? current
      : getDefaultTargetRatio(fallbackMethod);
  const step = base < 5 || (base === 5 && direction === -1) ? 0.1 : 0.5;
  const next = Math.round((base + direction * step) * 10) / 10;
  return Math.min(MAX_RATIO, Math.max(MIN_RATIO, next));
}

/**
 * Calculate target water weight (grams) from coffee dose and ratio.
 * Uses 0.1g precision for concentrated espresso ratios (< 5) and whole grams otherwise.
 */
export function computeWaterFromRatio(
  doseG: number,
  ratio: number,
): number | null {
  if (
    !Number.isFinite(doseG) ||
    doseG <= 0 ||
    !Number.isFinite(ratio) ||
    ratio <= 0
  ) {
    return null;
  }
  const raw = doseG * ratio;
  return ratio < 5 ? Math.round(raw * 10) / 10 : Math.round(raw);
}

/** Format a numeric ratio for the editable input (e.g. `16` -> `"16.0"`, `15.5` -> `"15.5"`). */
export function formatRatioInput(value: number | null | undefined): string {
  if (value == null || !Number.isFinite(value) || value <= 0) return "";
  return (Math.round(value * 10) / 10).toFixed(1);
}

/** Compact label for preset pills (e.g. `16` -> `"1:16"`, `2.2` -> `"1:2.2"`). */
export function formatPresetLabel(preset: number): string {
  return `1:${Number.isInteger(preset) ? preset : preset.toFixed(1)}`;
}
