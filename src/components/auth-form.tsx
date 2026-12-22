"use client";

import { ArrowRight, LogIn, Plus } from "lucide-react";
import Link from "next/link";
import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { type AuthState } from "@/app/auth/actions";
import { AuthShell } from "@/components/auth-shell";
import { Button } from "@/components/ui/button";
import { Field, Input, Label } from "@/components/ui/field";

function SubmitButton({ label }: { label: string }) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" size="lg" className="mt-1 w-full" disabled={pending}>
      {pending ? "Un momento…" : label}
    </Button>
  );
}

export function AuthForm({
  mode,
  action,
  requireInviteCode = false,
  initialError,
  initialMessage,
}: {
  mode: "login" | "signup";
  action: (prev: AuthState, formData: FormData) => Promise<AuthState>;
  requireInviteCode?: boolean;
  initialError?: string;
  initialMessage?: string;
}) {
  const [state, formAction] = useActionState<AuthState, FormData>(action, {});
  const isLogin = mode === "login";
  const errorMessage = state.error ?? (state.message ? undefined : initialError);
  const statusMessage =
    state.message ?? (state.error ? undefined : initialMessage);

  return (
    <AuthShell
      title={isLogin ? "Bienvenido de vuelta" : "Empieza tu diario"}
      subtitle={
        isLogin
          ? "Tu próxima taza empieza donde dejaste la última."
          : "Crea tu espacio para afinar cada extracción."
      }
    >
      <form
        action={formAction}
        className="flex flex-col gap-4 rounded-3xl border border-border bg-surface/80 p-5 shadow-[var(--shadow-card)] backdrop-blur-md sm:p-6"
      >
        <div className="mb-0.5 lg:hidden">
          <h2 className="font-display text-2xl font-medium leading-tight text-foreground">
            {isLogin ? "Bienvenido de vuelta" : "Empieza tu diario"}
          </h2>
          <p className="mt-1 text-xs text-muted">
            {isLogin
              ? "Inicia sesión para continuar tu diario."
              : "Crea tu espacio para afinar cada extracción."}
          </p>
        </div>

        <Field label="Correo" htmlFor="email">
          <Input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            inputMode="email"
            placeholder="tu@correo.com"
            required
          />
        </Field>
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between gap-2">
            <Label htmlFor="password">Contraseña</Label>
            {isLogin && (
              <Link
                href="/forgot-password"
                className="text-xs text-muted transition-colors hover:text-foreground focus-visible:underline focus-visible:outline-none"
              >
                ¿Olvidaste tu contraseña?
              </Link>
            )}
          </div>
          <Input
            id="password"
            name="password"
            type="password"
            autoComplete={isLogin ? "current-password" : "new-password"}
            placeholder="••••••••"
            minLength={isLogin ? undefined : 8}
            maxLength={256}
            required
          />
        </div>
        {!isLogin && requireInviteCode && (
          <Field label="Código de invitación" htmlFor="invite_code">
            <Input
              id="invite_code"
              name="invite_code"
              type="password"
              autoComplete="off"
              placeholder="Código compartido contigo"
              required
            />
          </Field>
        )}

        {errorMessage && (
          <p
            role="alert"
            className="rounded-2xl bg-bad/10 px-4 py-3 text-sm text-bad"
          >
            {errorMessage}
          </p>
        )}
        {statusMessage && (
          <p
            role="status"
            className="rounded-2xl bg-good/10 px-4 py-3 text-sm text-good"
          >
            {statusMessage}
          </p>
        )}

        <SubmitButton label={isLogin ? "Entrar" : "Crear cuenta"} />
      </form>

      {/* Warm Olive-Tinted Invitation Card */}
      <Link
        href={isLogin ? "/signup" : "/login"}
        className="auth-invite-card mt-4 flex w-full items-center justify-between gap-3 rounded-3xl p-4 text-left lg:mt-5"
      >
        <div className="flex min-w-0 items-center gap-3">
          <span
            aria-hidden="true"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#59613E] text-[#F6EACB] shadow-2xs"
          >
            {isLogin ? (
              <Plus className="h-5 w-5" strokeWidth={2.2} />
            ) : (
              <LogIn className="h-4 w-4" strokeWidth={2.2} />
            )}
          </span>
          <span className="min-w-0">
            <span className="block text-sm font-semibold text-foreground">
              {isLogin ? "¿Nuevo en Coffee Log?" : "¿Ya tienes cuenta?"}
            </span>
            <span className="block text-xs text-muted">
              {isLogin
                ? "Crea tu cuenta y guarda tu primera receta"
                : "Inicia sesión para volver a tus tazas"}
            </span>
          </span>
        </div>
        <ArrowRight
          aria-hidden="true"
          className="auth-invite-arrow h-4 w-4 shrink-0 text-[var(--brand-olive)]"
        />
      </Link>
    </AuthShell>
  );
}
