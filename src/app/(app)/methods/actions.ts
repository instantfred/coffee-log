"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import type { MethodKey } from "@/lib/domain";
import { isMethodKey, normalizeMethodList } from "@/lib/favorite-methods";
import { createClient } from "@/lib/supabase/server";

export type FavoriteMethodsActionState = {
  error?: string;
  success?: string;
  methods?: MethodKey[];
};

const methodsSchema = z
  .array(z.string())
  .transform((items) => normalizeMethodList(items.filter(isMethodKey)))
  .refine((items) => items.length >= 1, {
    message: "Selecciona al menos un método para tu equipo.",
  });

export async function saveFavoriteMethods(
  methods: string[],
): Promise<FavoriteMethodsActionState> {
  const parsed = methodsSchema.safeParse(methods);
  if (!parsed.success) {
    return {
      error:
        parsed.error.issues[0]?.message ??
        "Selecciona al menos un método válido.",
    };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { error } = await supabase.auth.updateUser({
    data: { favorite_methods: parsed.data },
  });

  if (error) {
    return { error: "No se pudo guardar tu equipo. Intenta de nuevo." };
  }

  revalidatePath("/methods");
  revalidatePath("/library");
  revalidatePath("/brews", "layout");

  return {
    success: "Equipo actualizado.",
    methods: parsed.data,
  };
}
