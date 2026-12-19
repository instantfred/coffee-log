import { copyBrewRecipe } from "@/lib/brew-recipe";
import { methodName } from "@/lib/domain";
import type { BrewWithCoffee, Grinder } from "@/lib/types";

export const MAX_RECIPE_LABEL_LENGTH = 60;

export interface FavoriteRecipeMeta {
  id: string;
  label: string;
}

export interface SavedRecipe {
  id: string;
  label: string;
  method: string;
  coffee_id: string | null;
  coffee_available: boolean;
  coffee_name: string | null;
  coffee_roaster: string | null;
  grinder_id: string | null;
  grinder_name: string | null;
  grind_clicks: number | null;
  grind_size: string | null;
  dose_g: number | null;
  water_g: number | null;
  ratio: number | null;
  water_temp_c: number | null;
  total_time_seconds: number | null;
  rating: number | null;
  flavor_notes: string | null;
  brewed_at: string;
}

export function normalizeRecipeLabel(raw: unknown): string {
  if (typeof raw !== "string") return "";
  return raw.trim().slice(0, MAX_RECIPE_LABEL_LENGTH);
}

/** Extract favorite recipe metadata directly from `public.brews` rows. */
export function extractFavoritesFromBrews(
  brews: Array<
    Pick<BrewWithCoffee, "id"> & {
      is_favorite?: boolean | null;
      recipe_label?: string | null;
    }
  >,
): FavoriteRecipeMeta[] {
  return brews
    .filter((b) => Boolean(b.is_favorite))
    .map((b) => ({
      id: b.id,
      label: normalizeRecipeLabel(b.recipe_label),
    }));
}

export function toFavoriteRecipesMap(
  list: FavoriteRecipeMeta[],
): Record<string, string> {
  const map: Record<string, string> = {};
  for (const item of list) {
    map[item.id] = item.label;
  }
  return map;
}

/**
 * Add or update a brew in local favorite state. Allows multiple distinct brews
 * for the same coffee + method so users can keep alternative recipes.
 */
export function upsertFavoriteRecipe(
  list: FavoriteRecipeMeta[],
  id: string,
  label?: string,
): FavoriteRecipeMeta[] {
  const cleanId = id.trim();
  if (!cleanId) return list;
  const existing = list.find((item) => item.id === cleanId);
  const nextLabel =
    label !== undefined ? normalizeRecipeLabel(label) : (existing?.label ?? "");

  if (existing) {
    return list.map((item) =>
      item.id === cleanId ? { id: cleanId, label: nextLabel } : item,
    );
  }
  return [{ id: cleanId, label: nextLabel }, ...list];
}

export function removeFavoriteRecipe(
  list: FavoriteRecipeMeta[],
  id: string,
): FavoriteRecipeMeta[] {
  const cleanId = id.trim();
  return list.filter((item) => item.id !== cleanId);
}

/**
 * Join favorite metadata with the user's brews into consolidated recipe cards,
 * sorted highest-rated first (tie-broken by newest brew date).
 * When `activeCoffees` and `activeGrinders` are passed (for `/brews/new`),
 * unavailable coffees and archived/changed grinders are safely cleared via `copyBrewRecipe`.
 */
export function consolidateSavedRecipes(
  brews: BrewWithCoffee[],
  favorites: FavoriteRecipeMeta[],
  options?: {
    activeCoffees?: { id: string }[];
    activeGrinders?: Grinder[];
  },
): SavedRecipe[] {
  if (favorites.length === 0 || brews.length === 0) return [];
  const favMap = toFavoriteRecipesMap(favorites);
  const matched = brews.filter((b) =>
    Object.prototype.hasOwnProperty.call(favMap, b.id),
  );

  return matched
    .sort((a, b) => {
      const rA = a.rating ?? -1;
      const rB = b.rating ?? -1;
      if (rB !== rA) return rB - rA;
      return b.brewed_at.localeCompare(a.brewed_at);
    })
    .map((b) => {
      const safeRecipe =
        options?.activeCoffees && options?.activeGrinders
          ? copyBrewRecipe(b, options.activeCoffees, options.activeGrinders)
          : null;

      return {
        id: b.id,
        label: favMap[b.id] ?? "",
        method: b.method,
        coffee_id: b.coffee_id,
        coffee_available: safeRecipe
          ? safeRecipe.coffee_id != null
          : b.coffee_id != null,
        coffee_name: b.coffee?.name ?? null,
        coffee_roaster: b.coffee?.roaster ?? null,
        grinder_id: safeRecipe ? safeRecipe.grinder_id : b.grinder_id,
        grinder_name: b.grinder_name,
        grind_clicks: safeRecipe ? safeRecipe.grind_clicks : b.grind_clicks,
        grind_size: safeRecipe ? safeRecipe.grind_size : b.grind_size,
        dose_g: b.dose_g,
        water_g: b.water_g,
        ratio: b.ratio,
        water_temp_c: b.water_temp_c,
        total_time_seconds: b.total_time_seconds,
        rating: b.rating,
        flavor_notes: b.flavor_notes,
        brewed_at: b.brewed_at,
      };
    });
}

/**
 * Return saved recipes relevant to the current `method` and `coffeeId` selection in `BrewForm`:
 * - When a specific `coffeeId` is chosen: shows recipes for that exact `coffeeId + method`,
 *   followed by any coffee-agnostic base recipes (`coffee_id === null`) for that `method`.
 * - When no `coffeeId` is chosen yet (`""`): shows all saved recipes for that `method`.
 */
export function filterMatchingRecipesForDraft(
  recipes: SavedRecipe[],
  method: string,
  coffeeId: string,
): SavedRecipe[] {
  const byMethod = recipes.filter((r) => r.method === method);
  if (!coffeeId) return byMethod;

  const exactCoffee = byMethod.filter((r) => r.coffee_id === coffeeId);
  const genericMethod = byMethod.filter((r) => r.coffee_id == null);
  return [...exactCoffee, ...genericMethod];
}

export interface BrewFilterCriteria {
  query?: string;
  method?: string; // "all" or method key
  coffeeId?: string; // "all" | "unassigned" | uuid
  quality?: "all" | "top" | "unrated";
  recipeLabelsById?: Record<string, string>;
}

function foldSearchText(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

export function filterBrews(
  brews: BrewWithCoffee[],
  criteria: BrewFilterCriteria,
): BrewWithCoffee[] {
  const {
    query = "",
    method = "all",
    coffeeId = "all",
    quality = "all",
    recipeLabelsById = {},
  } = criteria;
  const q = foldSearchText(query.trim());

  return brews.filter((b) => {
    if (method !== "all" && b.method !== method) return false;
    if (coffeeId === "unassigned") {
      if (b.coffee_id != null) return false;
    } else if (coffeeId !== "all" && b.coffee_id !== coffeeId) {
      return false;
    }
    if (quality === "top" && (b.rating == null || b.rating < 8)) return false;
    if (quality === "unrated" && b.rating != null) return false;

    if (q) {
      const haystack = foldSearchText(
        [
          b.coffee?.name ?? "",
          b.coffee?.roaster ?? "",
          b.coffee?.process ?? "",
          methodName(b.method),
          b.flavor_notes ?? "",
          b.comments ?? "",
          b.grinder_name ?? "",
          recipeLabelsById[b.id] ?? "",
        ].join(" "),
      );
      if (!haystack.includes(q)) return false;
    }
    return true;
  });
}
