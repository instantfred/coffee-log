"use server";

import { createHash, timingSafeEqual } from "node:crypto";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type AuthState = { error?: string; message?: string };

const MIN_PASSWORD_LENGTH = 8;
const MAX_PASSWORD_LENGTH = 256;
const MAX_EMAIL_LENGTH = 254;

function matchesInviteCode(provided: string, expected: string): boolean {
  const a = createHash("sha256").update(provided).digest();
  const b = createHash("sha256").update(expected).digest();
  return timingSafeEqual(a, b);
}

async function resolveCallbackUrl(): Promise<string | undefined> {
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (configured) {
    try {
      return new URL("/auth/callback", configured).toString();
    } catch {
      // Fall back to request headers below if misconfigured.
    }
  }
  const h = await headers();
  const origin = h.get("origin");
  if (origin) {
    try {
      const parsed = new URL(origin);
      if (parsed.protocol === "https:" || parsed.protocol === "http:") {
        return new URL("/auth/callback", parsed.origin).toString();
      }
    } catch {
      return undefined;
    }
  }
  return undefined;
}

export async function signIn(
  _prev: AuthState,
  formData: FormData,
): Promise<AuthState> {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");

  if (!email || !password) return { error: "Ingresa tu correo y contraseña." };
  if (email.length > MAX_EMAIL_LENGTH || password.length > MAX_PASSWORD_LENGTH) {
    return { error: "Correo o contraseña incorrectos." };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });

  if (error) {
    if (error.status === 429) {
      return { error: "Demasiados intentos. Espera unos minutos e intenta de nuevo." };
    }
    return { error: "Correo o contraseña incorrectos." };
  }

  revalidatePath("/", "layout");
  redirect("/");
}

export async function signUp(
  _prev: AuthState,
  formData: FormData,
): Promise<AuthState> {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");

  const expectedInvite = process.env.SIGNUP_INVITE_CODE?.trim();
  if (expectedInvite) {
    const inviteCode = String(formData.get("invite_code") ?? "").trim();
    if (!inviteCode || !matchesInviteCode(inviteCode, expectedInvite)) {
      return { error: "Código de invitación inválido." };
    }
  }

  if (!email || !password) return { error: "Ingresa tu correo y contraseña." };
  if (email.length > MAX_EMAIL_LENGTH) {
    return { error: "Ingresa un correo válido." };
  }
  if (password.length < MIN_PASSWORD_LENGTH) {
    return {
      error: `La contraseña debe tener al menos ${MIN_PASSWORD_LENGTH} caracteres.`,
    };
  }
  if (password.length > MAX_PASSWORD_LENGTH) {
    return { error: "La contraseña es demasiado larga." };
  }

  const supabase = await createClient();
  const emailRedirectTo = await resolveCallbackUrl();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    ...(emailRedirectTo ? { options: { emailRedirectTo } } : {}),
  });

  if (error) {
    if (
      error.code === "signup_disabled" ||
      /signups not allowed/i.test(error.message)
    ) {
      return {
        error:
          "El registro está cerrado en este momento. Pide una invitación para acceder.",
      };
    }
    if (error.status === 429 || /rate limit/i.test(error.message)) {
      return {
        error: "Demasiados intentos. Espera unos minutos e intenta de nuevo.",
      };
    }
    if (error.code === "weak_password") {
      return {
        error: `Elige una contraseña más segura (mínimo ${MIN_PASSWORD_LENGTH} caracteres).`,
      };
    }
    return {
      error: "No se pudo crear la cuenta. Verifica tus datos e intenta de nuevo.",
    };
  }

  // If email confirmation is disabled in Supabase, we get a session right away.
  if (data.session) {
    revalidatePath("/", "layout");
    redirect("/");
  }

  return {
    message:
      "Cuenta creada. Revisa tu correo para confirmar y luego inicia sesión.",
  };
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  revalidatePath("/", "layout");
  redirect("/login");
}
