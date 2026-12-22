"use client";

import { ArrowRight, LogIn } from "lucide-react";
import Link from "next/link";
import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { requestPasswordReset, type AuthState } from "@/app/auth/actions";
import { AuthShell } from "@/components/auth-shell";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" size="lg" className="mt-1 w-full" disabled={pending}>
      {pending ? "Enviando…" : "Enviar enlace"}
    </Button>
  );
}

export function ForgotPasswordForm() {
  const [state, formAction] = useActionState<AuthState, FormData>(
    requestPasswordReset,
    {},
  );

  return (
    <AuthShell
      title="Recupera tu acceso"
      subtitle="Te enviaremos un enlace seguro para definir una nueva contraseña."
    >
      <form
        action={formAction}
        className="flex flex-col gap-4 rounded-3xl border border-border bg-surface/80 p-5 shadow-[var(--shadow-card)] backdrop-blur-md sm:p-6"
      >
        <div className="mb-0.5 lg:hidden">
          <h2 className="font-display text-2xl font-medium leading-tight text-foreground">
            Recupera tu acceso
          </h2>
          <p className="mt-1 text-xs text-muted">
            Te enviaremos un enlace seguro a tu correo.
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
            maxLength={254}
            required
          />
        </Field>

        {state.error && (
          <p
            role="alert"
            className="rounded-2xl bg-bad/10 px-4 py-3 text-sm text-bad"
          >
            {state.error}
          </p>
        )}
        {state.message && (
          <p
            role="status"
            className="rounded-2xl bg-good/10 px-4 py-3 text-sm text-good"
          >
            {state.message}
          </p>
        )}

        <SubmitButton />
      </form>

      <Link
        href="/login"
        className="auth-invite-card mt-4 flex w-full items-center justify-between gap-3 rounded-3xl p-4 text-left lg:mt-5"
      >
        <div className="flex min-w-0 items-center gap-3">
          <span
            aria-hidden="true"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#59613E] text-[#F6EACB] shadow-2xs"
          >
            <LogIn className="h-4 w-4" strokeWidth={2.2} />
          </span>
          <span className="min-w-0">
            <span className="block text-sm font-semibold text-foreground">
              ¿Recordaste tu contraseña?
            </span>
            <span className="block text-xs text-muted">
              Vuelve a iniciar sesión en tu diario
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
