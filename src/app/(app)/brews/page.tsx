import Link from "next/link";
import { Plus } from "lucide-react";
import { BrewsExplorer } from "@/components/brews-explorer";
import { EmptyState } from "@/components/empty-state";
import { PageHeader } from "@/components/page-header";
import { SaveCelebration } from "@/components/save-celebration";
import { Button } from "@/components/ui/button";
import { resolveFavoriteMethods } from "@/lib/favorite-methods";
import { extractFavoritesFromBrews } from "@/lib/favorite-recipes";
import { createClient } from "@/lib/supabase/server";
import type { BrewWithCoffee } from "@/lib/types";

export default async function BrewsPage({
  searchParams,
}: {
  searchParams: Promise<{ saved?: string; tab?: string }>;
}) {
  const { saved, tab } = await searchParams;
  const supabase = await createClient();
  const [
    { data },
    {
      data: { user },
    },
  ] = await Promise.all([
    supabase
      .from("brews")
      .select("*, coffee:coffees(id, name, roaster, process)")
      .order("brewed_at", { ascending: false })
      .limit(500),
    supabase.auth.getUser(),
  ]);

  const brews = (data ?? []) as unknown as BrewWithCoffee[];
  const favorites = extractFavoritesFromBrews(brews);
  const equipment = resolveFavoriteMethods({
    stored: user?.user_metadata?.favorite_methods,
    recentMethods: brews.map((b) => b.method),
  });

  return (
    <>
      {saved === "created" && <SaveCelebration />}
      <PageHeader
        title="Registros"
        subtitle={
          brews.length
            ? `${brews.length} ${brews.length === 1 ? "preparación" : "preparaciones"}`
            : undefined
        }
        action={
          <Button asChild size="sm">
            <Link href="/brews/new">
              <Plus className="h-4 w-4" /> Nueva
            </Link>
          </Button>
        }
      />

      {brews.length === 0 ? (
        <EmptyState
          icon="notebook"
          title="Aún no hay preparaciones"
          description="Registra tu primera taza para empezar a construir tu historial."
          actionLabel="Registrar preparación"
          actionHref="/brews/new"
        />
      ) : (
        <BrewsExplorer
          brews={brews}
          initialFavorites={favorites}
          favoriteMethods={equipment.methods}
          initialTab={tab === "recipes" ? "recipes" : "history"}
        />
      )}
    </>
  );
}
