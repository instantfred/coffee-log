"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { updatePassword, type AuthState } from "@/app/auth/actions";
import { AuthShell } from "@/components/auth-shell";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" size="lg" className="mt-1 w-full" disabled={pending}>
      {pending ? "Guardando…" : "Actualizar contraseña"}
    </Button>
  );
}

export function ResetPasswordForm() {
  const [state, formAction] = useActionState<AuthState, FormData>(
    updatePassword,
    {},
  );

  return (
    <AuthShell
      title="Nueva contraseña"
      subtitle="Elige una contraseña segura de al menos 8 caracteres."
    >
      <form
        action={formAction}
        className="flex flex-col gap-4 rounded-3xl border border-border bg-surface/80 p-5 shadow-[var(--shadow-card)] backdrop-blur-md sm:p-6"
      >
        <div className="mb-0.5 lg:hidden">
          <h2 className="font-display text-2xl font-medium leading-tight text-foreground">
            Nueva contraseña
          </h2>
          <p className="mt-1 text-xs text-muted">
            Elige una contraseña segura de al menos 8 caracteres.
          </p>
        </div>

        <Field label="Nueva contraseña" htmlFor="password">
          <Input
            id="password"
            name="password"
            type="password"
            autoComplete="new-password"
            placeholder="••••••••"
            minLength={8}
            maxLength={256}
            required
          />
        </Field>

        <Field label="Confirmar contraseña" htmlFor="confirm_password">
          <Input
            id="confirm_password"
            name="confirm_password"
            type="password"
            autoComplete="new-password"
            placeholder="••••••••"
            minLength={8}
            maxLength={256}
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

        <SubmitButton />
      </form>
    </AuthShell>
  );
}
