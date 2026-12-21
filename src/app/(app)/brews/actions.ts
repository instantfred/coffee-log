"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { GRIND_SIZES, localInputToIso, METHODS_BY_KEY } from "@/lib/domain";
import type { Brew } from "@/lib/types";
import { createClient } from "@/lib/supabase/server";

const SAFE_ID_REGEX = /^[A-Za-z0-9_-]{1,64}$/;

const emptyToNull = (v: unknown) =>
  v === undefined || (typeof v === "string" && v.trim() === "") ? null : v;

const numberOrNull = z.preprocess((v) => {
  if (typeof v !== "string" || v.trim() === "") return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}, z.number().nullable());

const brewSchema = z.object({
  method: z
    .string()
    .trim()
    .refine((v) => Object.prototype.hasOwnProperty.call(METHODS_BY_KEY, v), {
      message: "Elige un método válido.",
    }),
  coffee_id: z.preprocess(
    emptyToNull,
    z.string().uuid("El café seleccionado no es válido.").nullable(),
  ),
  brewed_at: z
    .preprocess(emptyToNull, z.string().nullable())
    .refine((v) => v === null || localInputToIso(v) !== null, {
      message: "La fecha de preparación no es válida.",
    }),
  dose_g: numberOrNull.refine((v) => v === null || (v > 0 && v <= 1000), {
    message: "Ingresa una dosis válida (0.1 a 1000 g).",
  }),
  water_g: numberOrNull.refine((v) => v === null || (v > 0 && v <= 20000), {
    message: "Ingresa una cantidad de agua válida (1 a 20000 g).",
  }),
  water_temp_c: numberOrNull.refine(
    (v) => v === null || (v >= 0 && v <= 120),
    { message: "La temperatura debe estar entre 0 y 120 °C." },
  ),
  total_time_seconds: numberOrNull.refine(
    (v) => v === null || (Number.isInteger(v) && v >= 0 && v <= 604800),
    { message: "Ingresa un tiempo de extracción válido." },
  ),
  grinder_id: z.preprocess(emptyToNull, z.string().uuid().nullable()),
  grind_size: z.preprocess(emptyToNull, z.enum(GRIND_SIZES).nullable()),
  grind_clicks: z.preprocess(
    emptyToNull,
    z.coerce.number().int().min(0).max(2147483647).nullable(),
  ),
  rating: numberOrNull.refine(
    (v) => v === null || (Number.isInteger(v) && v >= 1 && v <= 10),
    { message: "La calificación debe ser un entero del 1 al 10." },
  ),
  satisfaction: numberOrNull.refine(
    (v) => v === null || (Number.isInteger(v) && v >= 1 && v <= 5),
    { message: "La satisfacción debe estar entre 1 y 5." },
  ),
  flavor_notes: z.preprocess(
    emptyToNull,
    z
      .string()
      .trim()
      .max(1000, "Las notas de sabor no pueden superar 1000 caracteres.")
      .nullable(),
  ),
  comments: z.preprocess(
    emptyToNull,
    z
      .string()
      .trim()
      .max(2000, "Los comentarios no pueden superar 2000 caracteres.")
      .nullable(),
  ),
});

export type BrewFormState = { error?: string };

/** Combine separate minutes/seconds inputs into total seconds before validating. */
function withDerivedFields(formData: FormData): Record<string, unknown> {
  const raw = Object.fromEntries(formData) as Record<string, string>;
  const min = Number(raw.time_minutes ?? "");
  const sec = Number(raw.time_seconds ?? "");
  const hasTime =
    (raw.time_minutes && raw.time_minutes.trim() !== "") ||
    (raw.time_seconds && raw.time_seconds.trim() !== "");
  return {
    ...raw,
    grinder_id: raw.grinder_id ?? "",
    grind_size: raw.grind_size ?? "",
    grind_clicks: raw.grind_clicks ?? "",
    total_time_seconds: hasTime
      ? String(
          (Number.isFinite(min) ? min : 0) * 60 +
            (Number.isFinite(sec) ? sec : 0),
        )
      : "",
  };
}

/** Verify any referenced coffee belongs to the authenticated user. */
async function verifyCoffeeOwnership(
  supabase: Awaited<ReturnType<typeof createClient>>,
  userId: string,
  coffeeId: string | null,
): Promise<string | null> {
  if (!coffeeId) return null;
  const { data: coffee, error } = await supabase
    .from("coffees")
    .select("id")
    .eq("id", coffeeId)
    .eq("user_id", userId)
    .maybeSingle();
  if (error || !coffee) return "El café seleccionado no está disponible.";
  return null;
}

/** Resolve settings from the authenticated user's grinder, never a client-supplied type. */
async function resolveGrind(
  supabase: Awaited<ReturnType<typeof createClient>>,
  userId: string,
  values: z.infer<typeof brewSchema>,
  existing?: Brew,
) {
  if (!values.grinder_id) {
    return {
      data: {
        grinder_id: null,
        grinder_name: null,
        grind_clicks: null,
        grind_size: values.grind_size,
      },
    };
  }
  const { data: grinder, error } = await supabase
    .from("grinders")
    .select("id, name, grind_type, archived")
    .eq("id", values.grinder_id)
    .eq("user_id", userId)
    .maybeSingle();
  const sameGrinder =
    !!existing?.grinder_id && existing.grinder_id === values.grinder_id;
  if (error || !grinder || (grinder.archived && !sameGrinder)) {
    return { error: "El moledor seleccionado no está disponible." };
  }
  const grindType = sameGrinder
    ? existing.grind_clicks != null
      ? "clicks"
      : "general"
    : grinder.grind_type;
  if (grindType === "clicks" && values.grind_clicks == null) {
    return { error: "Indica la cantidad de clics del moledor." };
  }
  return {
    data: {
      grinder_id: grinder.id,
      grinder_name: sameGrinder ? existing.grinder_name : grinder.name,
      grind_clicks: grindType === "clicks" ? values.grind_clicks : null,
      grind_size: grindType === "general" ? values.grind_size : null,
    },
  };
}

export async function createBrew(
  _prev: BrewFormState,
  formData: FormData,
): Promise<BrewFormState> {
  const parsed = brewSchema.safeParse(withDerivedFields(formData));
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Datos inválidos." };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const coffeeError = await verifyCoffeeOwnership(
    supabase,
    user.id,
    parsed.data.coffee_id,
  );
  if (coffeeError) return { error: coffeeError };

  const grind = await resolveGrind(supabase, user.id, parsed.data);
  if (grind.error) return { error: grind.error };
  const { brewed_at, ...rest } = parsed.data;
  const isoBrewedAt = brewed_at ? localInputToIso(brewed_at) : null;
  const { error } = await supabase.from("brews").insert({
    ...rest,
    ...grind.data,
    // ratio is a generated column — never written from here.
    brewed_at: isoBrewedAt ?? new Date().toISOString(),
    user_id: user.id,
  });

  if (error) {
    return { error: "No se pudo guardar la preparación. Intenta de nuevo." };
  }

  revalidatePath("/brews");
  revalidatePath("/");
  redirect("/brews?saved=created");
}

export async function updateBrew(
  _prev: BrewFormState,
  formData: FormData,
): Promise<BrewFormState> {
  const id = String(formData.get("id") ?? "").trim();
  if (!SAFE_ID_REGEX.test(id)) {
    return { error: "Falta el identificador de la preparación." };
  }

  const parsed = brewSchema.safeParse(withDerivedFields(formData));
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Datos inválidos." };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: existing, error: existingError } = await supabase
    .from("brews")
    .select("*")
    .eq("id", id)
    .eq("user_id", user.id)
    .maybeSingle();
  if (existingError || !existing) {
    return { error: "La preparación no está disponible." };
  }

  const coffeeError = await verifyCoffeeOwnership(
    supabase,
    user.id,
    parsed.data.coffee_id,
  );
  if (coffeeError) return { error: coffeeError };

  const grind = await resolveGrind(
    supabase,
    user.id,
    parsed.data,
    existing as Brew,
  );
  if (grind.error) return { error: grind.error };
  const { brewed_at, ...rest } = parsed.data;
  const isoBrewedAt = brewed_at ? localInputToIso(brewed_at) : null;
  const { error } = await supabase
    .from("brews")
    .update({
      ...rest,
      ...grind.data,
      // Satisfaction is historical; the simplified form no longer edits it.
      satisfaction: existing.satisfaction,
      // ratio is a generated column — never written from here.
      ...(isoBrewedAt ? { brewed_at: isoBrewedAt } : {}),
    })
    .eq("id", id)
    .eq("user_id", user.id);

  if (error) {
    return {
      error: "No se pudo actualizar la preparación. Intenta de nuevo.",
    };
  }

  revalidatePath("/brews");
  revalidatePath("/");
  revalidatePath(`/brews/${id}`);
  redirect(`/brews/${id}?saved=updated`);
}

export async function deleteBrew(formData: FormData) {
  const id = String(formData.get("id") ?? "").trim();
  if (!SAFE_ID_REGEX.test(id)) return;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { error } = await supabase
    .from("brews")
    .delete()
    .eq("id", id)
    .eq("user_id", user.id);
  if (error) return;

  revalidatePath("/brews");
  revalidatePath("/");
  redirect("/brews");
}

const quickRatingSchema = z.object({
  id: z
    .string()
    .trim()
    .regex(SAFE_ID_REGEX, "Falta el identificador de la preparación."),
  rating: z
    .number()
    .int("Elige una nota entera del 1 al 10.")
    .min(1, "La calificación mínima es 1.")
    .max(10, "La calificación máxima es 10.")
    .nullable(),
});

export async function rateBrew(
  id: string,
  rating: number | null,
): Promise<BrewFormState> {
  const parsed = quickRatingSchema.safeParse({ id, rating });
  if (!parsed.success) {
    return {
      error: parsed.error.issues[0]?.message ?? "Calificación inválida.",
    };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data, error } = await supabase
    .from("brews")
    .update({ rating: parsed.data.rating })
    .eq("id", parsed.data.id)
    .eq("user_id", user.id)
    .select("id")
    .maybeSingle();

  if (error || !data) {
    return { error: "No se pudo guardar la calificación. Intenta de nuevo." };
  }

  revalidatePath(`/brews/${parsed.data.id}`);
  revalidatePath("/brews");
  revalidatePath("/analisis");
  revalidatePath("/");
  return {};
}
