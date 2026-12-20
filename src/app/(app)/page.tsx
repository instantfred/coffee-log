import { ArrowUpRight, Award, Coffee, Funnel, LogOut, Plus, Star } from "lucide-react";
import Link from "next/link";
import { signOut } from "@/app/auth/actions";
import { RitualCup } from "@/components/ritual-cup";
import { BrewRow } from "@/components/brew-row";
import { EmptyState } from "@/components/empty-state";
import { Logo } from "@/components/logo";
import { ThemeQuickSwitch } from "@/components/theme-switcher";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { methodName } from "@/lib/domain";
import { createClient } from "@/lib/supabase/server";
import type { BrewWithCoffee } from "@/lib/types";

function StatCard({
  label,
  value,
  sub,
  icon: Icon,
}: {
  label: string;
  value: string;
  sub?: string;
  icon: typeof Coffee;
}) {
  return (
    <Card className="flex flex-col justify-between p-4">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-muted">{label}</span>
        <span
          aria-hidden="true"
          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl bg-tint/80 text-primary"
        >
          <Icon className="h-3.5 w-3.5" />
        </span>
      </div>
      <div className="mt-2 min-w-0">
        <div className="truncate text-2xl font-semibold tracking-tight tabular-nums">
          {value}
        </div>
        {sub && <div className="mt-0.5 truncate text-xs text-muted">{sub}</div>}
      </div>
    </Card>
  );
}

export default async function HomePage() {
  const supabase = await createClient();
  const { data } = await supabase
    .from("brews")
    .select("*, coffee:coffees(id, name, roaster, process)")
    .order("brewed_at", { ascending: false });

  const brews = (data ?? []) as unknown as BrewWithCoffee[];

  const rated = brews.filter((b) => b.rating != null);
  const avg =
    rated.length > 0
      ? (rated.reduce((s, b) => s + (b.rating ?? 0), 0) / rated.length).toFixed(1)
      : "—";

  const methodCounts = brews.reduce<Record<string, number>>((acc, b) => {
    acc[b.method] = (acc[b.method] ?? 0) + 1;
    return acc;
  }, {});
  const topMethod = Object.entries(methodCounts).sort((a, b) => b[1] - a[1])[0];

  const bestBrew = rated.reduce<BrewWithCoffee | null>(
    (best, b) => (!best || (b.rating ?? 0) > (best.rating ?? 0) ? b : best),
    null,
  );

  const latestBrew = brews[0];
  const olderBrews = brews.slice(1, 5);

  return (
    <>
      <header className="mb-6 flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-3">
          <div className="gradient-coffee flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl text-primary-foreground shadow-[var(--shadow-soft)]">
            <Logo className="h-6 w-6" />
          </div>
          <div className="min-w-0">
            <h1 className="truncate text-xl font-semibold tracking-tight">
              Coffee Log
            </h1>
            <p className="truncate text-xs text-muted">Tu diario de café</p>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          <ThemeQuickSwitch />
          <form action={signOut}>
            <button
              type="submit"
              aria-label="Cerrar sesión"
              title="Cerrar sesión"
              className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-transparent text-muted transition-colors hover:border-border hover:bg-surface/80 hover:text-foreground"
            >
              <LogOut className="h-4.5 w-4.5" />
            </button>
          </form>
        </div>
      </header>

      <section className="ritual-hero ritual-invitation reveal mb-6 rounded-[2rem] p-5 text-[#fff8ee] min-[400px]:p-6">
        <div className="flex items-center gap-2">
          <span className="h-1.5 w-1.5 rounded-full bg-[#ebbc87] shadow-[0_0_12px_#ebbc8780]" />
          <span className="text-[10px] font-semibold uppercase tracking-[.22em] text-[#edcbb4]">
            Un momento para ti
          </span>
        </div>
        <div className="relative mt-3 grid grid-cols-[minmax(0,1fr)_96px] items-center min-[400px]:grid-cols-[minmax(0,1fr)_160px]">
          <div className="relative z-10 py-3">
            <h2 className="text-[26px] font-semibold leading-[1.12] tracking-tight min-[400px]:text-[32px]">
              ¿Qué preparamos{" "}
              <span className="font-display text-[1.08em] font-normal italic text-[#f3cf9f]">
                hoy?
              </span>
            </h2>
            <p className="mt-3 max-w-56 text-xs leading-relaxed text-[#edcbb4]">
              El aroma, la pausa, esa primera taza.
              <br />
              Haz de este momento tu ritual.
            </p>
          </div>
          <div className="pointer-events-none relative -mr-3" aria-hidden="true">
            <div className="ritual-glow" />
            <RitualCup />
          </div>
        </div>
        <div className="relative mt-3 border-t border-[#edcbb4]/20 pt-4">
          <Button
            asChild
            variant="outline"
            className="ritual-cta w-full justify-between"
          >
            <Link href="/brews/new">
              <span className="flex items-center gap-2">
                <Plus className="h-4 w-4" /> Preparar una taza
              </span>
              <ArrowUpRight className="h-4 w-4" />
            </Link>
          </Button>
        </div>
      </section>

      {brews.length === 0 ? (
        <EmptyState
          icon="cup"
          title="Bienvenido a Coffee Log"
          description="Registra tu primera preparación y empieza a descubrir cómo te gusta tu café."
          actionLabel="Registrar mi primera taza"
          actionHref="/brews/new"
        />
      ) : (
        <div className="flex flex-col gap-6">
          {latestBrew && (
            <section>
              <div className="mb-2.5 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="h-1.5 w-1.5 rounded-full bg-accent" />
                  <h2 className="text-sm font-semibold tracking-tight">
                    Tu última taza
                  </h2>
                </div>
                {olderBrews.length === 0 && (
                  <Link
                    href="/brews"
                    className="text-xs font-medium text-primary hover:underline"
                  >
                    Ver registros
                  </Link>
                )}
              </div>
              <BrewRow brew={latestBrew} />
            </section>
          )}

          <div className="stagger grid grid-cols-2 gap-3">
            <StatCard
              label="Preparaciones"
              value={String(brews.length)}
              sub={brews.length === 1 ? "taza registrada" : "tazas registradas"}
              icon={Coffee}
            />
            <StatCard
              label="Puntuación media"
              value={avg}
              sub="sobre 10"
              icon={Star}
            />
            <StatCard
              label="Método favorito"
              value={topMethod ? methodName(topMethod[0]) : "—"}
              sub={
                topMethod
                  ? `${topMethod[1]} ${topMethod[1] === 1 ? "preparación" : "preparaciones"}`
                  : undefined
              }
              icon={Funnel}
            />
            <StatCard
              label="Mejor taza"
              value={bestBrew?.rating != null ? `${bestBrew.rating}/10` : "—"}
              sub={bestBrew?.coffee?.name ?? undefined}
              icon={Award}
            />
          </div>

          {olderBrews.length > 0 && (
            <section>
              <div className="mb-2.5 flex items-center justify-between">
                <h2 className="text-sm font-semibold tracking-tight">
                  Preparaciones anteriores
                </h2>
                <Link
                  href="/brews"
                  className="text-xs font-medium text-primary hover:underline"
                >
                  Ver todo ({brews.length})
                </Link>
              </div>
              <div className="stagger flex flex-col gap-2.5">
                {olderBrews.map((b) => (
                  <BrewRow key={b.id} brew={b} />
                ))}
              </div>
            </section>
          )}
        </div>
      )}
    </>
  );
}
