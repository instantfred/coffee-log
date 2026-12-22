"use client";

import { ArrowRight, LogIn, Plus, Star } from "lucide-react";
import Link from "next/link";
import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { type AuthState } from "@/app/auth/actions";
import { Logo } from "@/components/logo";
import { MethodIcon } from "@/components/method-icon";
import { ThemeMenuButton, ThemeQuickSwitch } from "@/components/theme-switcher";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";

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
}: {
  mode: "login" | "signup";
  action: (prev: AuthState, formData: FormData) => Promise<AuthState>;
  requireInviteCode?: boolean;
  initialError?: string;
}) {
  const [state, formAction] = useActionState<AuthState, FormData>(action, {});
  const isLogin = mode === "login";
  const errorMessage = state.error ?? initialError;

  return (
    <div className="paper-grain min-h-dvh w-full lg:grid lg:grid-cols-[1.12fr_0.88fr]">
      {/* ==================== DESKTOP EDITORIAL SHOWCASE ==================== */}
      <aside className="auth-showcase hidden flex-col justify-between p-10 text-[#fff8ee] lg:flex xl:p-14">
        {/* Top brand lockup */}
        <div className="relative z-10 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Logo className="h-11 w-11 shrink-0 rounded-[0.75rem] shadow-[0_10px_24px_-10px_rgba(0,0,0,0.6)]" />
            <div>
              <div className="font-display text-2xl font-medium leading-none tracking-tight text-[#fff8ee]">
                Coffee Log
              </div>
              <div className="mt-1 text-xs tracking-wide text-[#dec5ad]">
                Tu diario de café
              </div>
            </div>
          </div>

          <span className="inline-flex items-center gap-2 rounded-full border border-[#a8b382]/35 bg-[#59613E]/45 px-3 py-1 text-xs font-medium text-[#eef2de] backdrop-blur-sm">
            <span className="h-1.5 w-1.5 rounded-full bg-[#c6d496]" />
            Café de especialidad
          </span>
        </div>

        {/* Center editorial headline + floating recipe lab cards */}
        <div className="relative z-10 my-8 space-y-7">
          <div className="max-w-md">
            <h1 className="text-4xl font-semibold leading-[1.08] tracking-tight text-[#fff8ee] xl:text-[42px]">
              Cada gran taza deja una{" "}
              <span className="font-display font-normal italic text-[#f3cf9f]">
                huella.
              </span>
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-[#dec5ad]">
              Registra tus recetas, afina tu molienda y vuelve a reproducir esas
              extracciones memorables.
            </p>
          </div>

          {/* Floating Brew Lab Composition */}
          <div className="relative max-w-md pb-7 pt-1" aria-hidden="true">
            <div className="auth-float-card rounded-3xl border border-[#f5d9b8]/18 bg-[#241712]/80 p-5 shadow-[0_24px_50px_-16px_rgba(0,0,0,0.65)] backdrop-blur-md">
              <div className="flex items-start justify-between gap-3">
                <div className="flex min-w-0 items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-[#b4c08c]/30 bg-[#59613E]/55 text-[#f6eacb]">
                    <MethodIcon method="v60" className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="truncate text-sm font-semibold text-[#fff8ee]">
                      Etiopía Guji · Natural
                    </div>
                    <div className="text-xs text-[#cfb39a]">
                      V60 · Comandante C40
                    </div>
                  </div>
                </div>
                <div className="shrink-0 rounded-xl border border-[#58c989]/35 bg-[#2f8f5b]/25 px-2.5 py-1 text-right">
                  <div className="font-display text-lg font-medium leading-none tabular-nums text-[#8ce8b3]">
                    9.5
                  </div>
                  <div className="mt-0.5 text-[11px] leading-none text-[#b5e4c8]/80">
                    / 10
                  </div>
                </div>
              </div>

              <div className="mt-4 grid grid-cols-4 divide-x divide-[#f5d9b8]/12 rounded-2xl border border-[#f5d9b8]/12 bg-[#160e0b]/60 py-2.5 text-center">
                <div className="px-1.5">
                  <div className="text-[11px] text-[#b89b84]">Ratio</div>
                  <div className="mt-0.5 font-mono text-xs font-semibold tabular-nums text-[#fff5e8]">
                    1:16
                  </div>
                </div>
                <div className="px-1.5">
                  <div className="text-[11px] text-[#b89b84]">Dosis</div>
                  <div className="mt-0.5 font-mono text-xs font-semibold tabular-nums text-[#fff5e8]">
                    15g
                  </div>
                </div>
                <div className="px-1.5">
                  <div className="text-[11px] text-[#b89b84]">Molienda</div>
                  <div className="mt-0.5 font-mono text-xs font-semibold tabular-nums text-[#fff5e8]">
                    22 clics
                  </div>
                </div>
                <div className="px-1.5">
                  <div className="text-[11px] text-[#b89b84]">Tiempo</div>
                  <div className="mt-0.5 font-mono text-xs font-semibold tabular-nums text-[#fff5e8]">
                    2:45
                  </div>
                </div>
              </div>

              <div className="mt-3.5 flex flex-wrap items-center gap-1.5">
                <span className="rounded-full bg-[#f5d9b8]/10 px-2.5 py-0.5 text-xs text-[#efd3b5]">
                  Jazmín
                </span>
                <span className="rounded-full bg-[#f5d9b8]/10 px-2.5 py-0.5 text-xs text-[#efd3b5]">
                  Durazno
                </span>
                <span className="rounded-full bg-[#f5d9b8]/10 px-2.5 py-0.5 text-xs text-[#efd3b5]">
                  Dulzor limpio
                </span>
              </div>
            </div>

            <div className="auth-float-pill absolute -bottom-1 right-2 flex items-center gap-3 rounded-2xl border border-[#e9c39c]/30 bg-[#3a251b]/95 px-4 py-2.5 shadow-xl backdrop-blur-md">
              <div className="flex h-7 w-7 items-center justify-center rounded-full bg-[#f3cf9f]/15 text-[#f3cf9f]">
                <Star className="h-3.5 w-3.5 fill-current" />
              </div>
              <div>
                <div className="text-xs font-semibold text-[#fff8ee]">
                  Receta favorita guardada
                </div>
                <div className="text-xs text-[#8ce8b3]">
                  +0.8 pts vs. extracción anterior
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Footer micro-highlights */}
        <div className="relative z-10 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-[#f5d9b8]/15 pt-5 text-xs text-[#d6bba2]">
          <span className="flex items-center gap-2">
            <span className="h-1.5 w-1.5 rounded-full bg-[#c6d496]" />
            Recetas y ratios
          </span>
          <span className="flex items-center gap-2">
            <span className="h-1.5 w-1.5 rounded-full bg-[#f3cf9f]" />
            Granos y moledores
          </span>
          <span className="flex items-center gap-2">
            <span className="h-1.5 w-1.5 rounded-full bg-[#e5855b]" />
            Evolución de tazas
          </span>
        </div>
      </aside>

      {/* ==================== RIGHT / MOBILE COLUMN ==================== */}
      <main className="flex min-h-dvh flex-col lg:justify-between lg:p-10 xl:p-12">
        {/* Mobile compact immersive hero */}
        <header className="auth-showcase rounded-b-[2.25rem] px-6 pb-11 pt-6 text-[#fff8ee] lg:hidden">
          <div className="relative z-10 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <Logo className="h-10 w-10 shrink-0 rounded-[0.65rem] shadow-[0_8px_20px_-8px_rgba(0,0,0,0.55)]" />
              <span className="font-display text-xl font-medium tracking-tight text-[#fff8ee]">
                Coffee Log
              </span>
            </div>
            <ThemeMenuButton />
          </div>

          <div className="relative z-10 mt-6">
            <h1 className="text-[28px] font-semibold leading-[1.1] tracking-tight text-[#fff8ee]">
              Reproduce tus mejores{" "}
              <span className="font-display font-normal italic text-[#f3cf9f]">
                tazas.
              </span>
            </h1>
            <p className="mt-2 max-w-xs text-xs leading-relaxed text-[#dec5ad]">
              Tu laboratorio personal para recetas, moliendas y notas de cata.
            </p>
          </div>

          {/* Compact visual recipe strip */}
          <div
            className="relative z-10 mt-5 flex items-center justify-between gap-2 rounded-2xl border border-[#f5d9b8]/18 bg-[#221510]/75 px-3.5 py-2.5 backdrop-blur-md"
            aria-hidden="true"
          >
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl border border-[#b4c08c]/30 bg-[#59613E]/65 text-[11px] font-semibold text-[#f6eacb]">
                V60
              </span>
              <div className="min-w-0">
                <div className="truncate text-xs font-semibold text-[#fff8ee]">
                  Etiopía Guji
                </div>
                <div className="font-mono text-[11px] tabular-nums text-[#cfb39a]">
                  1:16 · 22 clics · 2:45
                </div>
              </div>
            </div>
            <span className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-[#58c989]/35 bg-[#2f8f5b]/25 px-2 py-0.5 font-mono text-xs font-semibold tabular-nums text-[#8ce8b3]">
              9.5
              <Star className="h-3 w-3 fill-current" />
            </span>
          </div>
        </header>

        {/* Desktop top-right theme switch */}
        <div className="hidden lg:flex lg:justify-end">
          <ThemeQuickSwitch />
        </div>

        {/* Shared Auth Form + Warm Olive Invitation Card */}
        <div className="reveal relative z-20 mx-auto -mt-6 flex w-full max-w-md flex-1 flex-col px-5 pb-8 lg:my-auto lg:mt-auto lg:max-w-sm lg:flex-none lg:px-0 lg:py-6">
          <div className="mb-5 hidden lg:block">
            <h2 className="font-display text-3xl font-medium tracking-tight text-foreground">
              {isLogin ? "Bienvenido de vuelta" : "Empieza tu diario"}
            </h2>
            <p className="mt-1.5 text-sm text-muted">
              {isLogin
                ? "Tu próxima taza empieza donde dejaste la última."
                : "Crea tu espacio para afinar cada extracción."}
            </p>
          </div>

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
            <Field label="Contraseña" htmlFor="password">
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
            </Field>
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
            {state.message && (
              <p
                role="status"
                className="rounded-2xl bg-good/10 px-4 py-3 text-sm text-good"
              >
                {state.message}
              </p>
            )}

            <SubmitButton label={isLogin ? "Entrar" : "Crear cuenta"} />
          </form>

          {/* Option 2: Warm Olive-Tinted Invitation Card */}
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
        </div>

        {/* Desktop subtle footer */}
        <footer className="hidden text-center text-xs text-muted lg:block">
          Coffee Log · Hecho para disfrutar cada extracción
        </footer>
      </main>
    </div>
  );
}
