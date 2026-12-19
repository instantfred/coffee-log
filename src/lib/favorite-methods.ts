import { BREW_METHODS, METHODS_BY_KEY, type MethodKey } from "@/lib/domain";

/** Starter set shown only when a brand-new user has neither saved preferences nor brew history. */
export const DEFAULT_STARTER_METHODS: MethodKey[] = [
  "v60",
  "french_press",
  "aeropress",
];

const MAX_INFERRED_METHODS = 3;

export function isMethodKey(value: unknown): value is MethodKey {
  return typeof value === "string" && Object.prototype.hasOwnProperty.call(METHODS_BY_KEY, value);
}

/** Keep canonical BREW_METHODS order so toggling a method never scrambles pill positions. */
export function normalizeMethodList(keys: Iterable<MethodKey>): MethodKey[] {
  const wanted = new Set(keys);
  return BREW_METHODS.map((m) => m.key).filter((k) => wanted.has(k));
}

/**
 * Parse a persisted `favorite_methods` value (e.g. from `user.user_metadata`).
 * Returns `null` when unset or empty so callers can fall back to history inference.
 */
export function parseFavoriteMethods(raw: unknown): MethodKey[] | null {
  if (!Array.isArray(raw)) return null;
  const valid = raw.filter(isMethodKey);
  const normalized = normalizeMethodList(valid);
  return normalized.length > 0 ? normalized : null;
}

export interface ResolvedFavoriteMethods {
  methods: MethodKey[];
  defaultMethod: MethodKey;
  isConfigured: boolean;
}

/**
 * Resolve the user's active equipment ("Mi equipo") and initial selected method:
 * 1. Explicit `stored` list wins if configured.
 * 2. Otherwise infer up to 3 most-used methods from `recentMethods` (newest-first).
 * 3. Otherwise fall back to `DEFAULT_STARTER_METHODS`.
 *
 * `defaultMethod` prefers the latest brewed method when it belongs to `methods`.
 */
export function resolveFavoriteMethods({
  stored,
  recentMethods = [],
}: {
  stored?: unknown;
  recentMethods?: string[];
}): ResolvedFavoriteMethods {
  const configured = parseFavoriteMethods(stored);
  const validRecent = recentMethods.filter(isMethodKey);

  let methods: MethodKey[];
  let isConfigured = false;

  if (configured) {
    methods = configured;
    isConfigured = true;
  } else if (validRecent.length > 0) {
    const counts = new Map<MethodKey, { count: number; firstIndex: number }>();
    validRecent.forEach((key, index) => {
      const prev = counts.get(key);
      if (prev) {
        prev.count += 1;
      } else {
        counts.set(key, { count: 1, firstIndex: index });
      }
    });
    const topKeys = [...counts.entries()]
      .sort((a, b) => b[1].count - a[1].count || a[1].firstIndex - b[1].firstIndex)
      .slice(0, MAX_INFERRED_METHODS)
      .map(([key]) => key);
    methods = normalizeMethodList(topKeys);
  } else {
    methods = [...DEFAULT_STARTER_METHODS];
  }

  const latest = validRecent[0];
  const defaultMethod =
    latest && methods.includes(latest) ? latest : (methods[0] ?? "v60");

  return { methods, defaultMethod, isConfigured };
}
