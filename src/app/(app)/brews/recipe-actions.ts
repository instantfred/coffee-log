"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import {
  MAX_RECIPE_LABEL_LENGTH,
  normalizeRecipeLabel,
} from "@/lib/favorite-recipes";
import { createClient } from "@/lib/supabase/server";

export type FavoriteRecipeActionResult = {
  error?: string;
  recipe?: {
    id: string;
    is_favorite: boolean;
    recipe_label: string;
  };
};

const SAFE_ID_REGEX = /^[A-Za-z0-9_-]{1,64}$/;

const payloadSchema = z.object({
  brewId: z
    .string()
    .trim()
    .regex(SAFE_ID_REGEX, "Falta el identificador de la preparación."),
  favorite: z.boolean(),
  label: z
    .string()
    .trim()
    .max(MAX_RECIPE_LABEL_LENGTH, "Usa una etiqueta de máximo 60 caracteres.")
    .optional(),
});

export async function setFavoriteRecipe(
  brewId: string,
  favorite: boolean,
  label?: string,
): Promise<FavoriteRecipeActionResult> {
  const parsed = payloadSchema.safeParse({ brewId, favorite, label });
  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? "Datos de receta inválidos.",
    };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const updatePayload: { is_favorite: boolean; recipe_label?: string | null } =
    parsed.data.favorite
      ? {
          is_favorite: true,
          ...(parsed.data.label !== undefined
            ? {
                recipe_label:
                  normalizeRecipeLabel(parsed.data.label) || null,
              }
            : {}),
        }
      : {
          is_favorite: false,
          recipe_label: null,
        };

  const { data, error } = await supabase
    .from("brews")
    .update(updatePayload)
    .eq("id", parsed.data.brewId)
    .eq("user_id", user.id)
    .select("id, is_favorite, recipe_label")
    .maybeSingle();

  if (error) {
    if (error.code === "PGRST204" || error.code === "42703") {
      return {
        error:
          "Falta aplicar la migración 0005_favorite_recipes.sql en el SQL Editor de Supabase.",
      };
    }
    return {
      error: "No se pudo actualizar tus recetas favoritas. Intenta de nuevo.",
    };
  }

  if (!data) {
    return { error: "La preparación seleccionada no está disponible." };
  }

  revalidatePath("/brews");
  revalidatePath(`/brews/${parsed.data.brewId}`);
  revalidatePath("/brews/new");

  return {
    recipe: {
      id: data.id,
      is_favorite: Boolean(data.is_favorite),
      recipe_label: normalizeRecipeLabel(data.recipe_label),
    },
  };
}
