"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

const SAFE_ID_REGEX = /^[A-Za-z0-9_-]{1,64}$/;
const ISO_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

const emptyToNull = (v: unknown) =>
  v === undefined || (typeof v === "string" && v.trim() === "") ? null : v;

const optionalDate = z.preprocess(
  emptyToNull,
  z
    .string()
    .trim()
    .regex(ISO_DATE_REGEX, "Ingresa una fecha válida (AAAA-MM-DD).")
    .nullable(),
);

const coffeeSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "El nombre es obligatorio.")
    .max(120, "Usa un máximo de 120 caracteres para el nombre."),
  roaster: z.preprocess(
    emptyToNull,
    z.string().trim().max(120, "Usa un máximo de 120 caracteres.").nullable(),
  ),
  origin_country: z.preprocess(
    emptyToNull,
    z.string().trim().max(80, "Usa un máximo de 80 caracteres.").nullable(),
  ),
  region: z.preprocess(
    emptyToNull,
    z.string().trim().max(120, "Usa un máximo de 120 caracteres.").nullable(),
  ),
  process: z.preprocess(
    emptyToNull,
    z.string().trim().max(60, "Usa un máximo de 60 caracteres.").nullable(),
  ),
  roast_level: z.preprocess(
    emptyToNull,
    z.string().trim().max(60, "Usa un máximo de 60 caracteres.").nullable(),
  ),
  roast_date: optionalDate,
  purchase_date: optionalDate,
  open_date: optionalDate,
  notes: z.preprocess(
    emptyToNull,
    z
      .string()
      .trim()
      .max(2000, "Las notas no pueden superar 2000 caracteres.")
      .nullable(),
  ),
});

export type CoffeeFormState = { error?: string };

export async function createCoffee(
  _prev: CoffeeFormState,
  formData: FormData,
): Promise<CoffeeFormState> {
  const parsed = coffeeSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Datos inválidos." };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { error } = await supabase
    .from("coffees")
    .insert({ ...parsed.data, user_id: user.id });

  if (error) return { error: "No se pudo guardar el café. Intenta de nuevo." };

  revalidatePath("/coffees");
  redirect("/coffees");
}

export async function updateCoffee(
  _prev: CoffeeFormState,
  formData: FormData,
): Promise<CoffeeFormState> {
  const id = String(formData.get("id") ?? "").trim();
  if (!SAFE_ID_REGEX.test(id)) {
    return { error: "Falta el identificador del café." };
  }

  const parsed = coffeeSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Datos inválidos." };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { error } = await supabase
    .from("coffees")
    .update(parsed.data)
    .eq("id", id)
    .eq("user_id", user.id);

  if (error) {
    return { error: "No se pudo actualizar el café. Intenta de nuevo." };
  }

  revalidatePath("/coffees");
  revalidatePath(`/coffees/${id}`);
  redirect(`/coffees/${id}`);
}

export async function setCoffeeFinished(formData: FormData) {
  const id = String(formData.get("id") ?? "").trim();
  const finished = String(formData.get("finished") ?? "") === "true";
  if (!SAFE_ID_REGEX.test(id)) return;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { error } = await supabase
    .from("coffees")
    .update({ finished })
    .eq("id", id)
    .eq("user_id", user.id);
  if (error) return;

  revalidatePath("/coffees");
  revalidatePath(`/coffees/${id}`);
  redirect(`/coffees/${id}`);
}

export async function deleteCoffee(formData: FormData) {
  const id = String(formData.get("id") ?? "").trim();
  if (!SAFE_ID_REGEX.test(id)) return;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { error } = await supabase
    .from("coffees")
    .delete()
    .eq("id", id)
    .eq("user_id", user.id);
  if (error) return;

  revalidatePath("/coffees");
  redirect("/coffees");
}
