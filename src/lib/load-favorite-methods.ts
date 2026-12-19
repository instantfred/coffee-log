import {
  resolveFavoriteMethods,
  type ResolvedFavoriteMethods,
} from "@/lib/favorite-methods";
import type { createClient } from "@/lib/supabase/server";

/**
 * Server-only helper that loads the authenticated user's configured favorite
 * methods (from `user_metadata.favorite_methods`) and recent brew methods to
 * compute smart defaults and preselection.
 */
export async function loadFavoriteMethods(
  supabase: Awaited<ReturnType<typeof createClient>>,
): Promise<ResolvedFavoriteMethods> {
  const [
    {
      data: { user },
    },
    { data: recentBrews },
  ] = await Promise.all([
    supabase.auth.getUser(),
    supabase
      .from("brews")
      .select("method")
      .order("brewed_at", { ascending: false })
      .limit(50),
  ]);

  const recentMethods = (recentBrews ?? [])
    .map((row) => (typeof row?.method === "string" ? row.method : ""))
    .filter(Boolean);

  return resolveFavoriteMethods({
    stored: user?.user_metadata?.favorite_methods,
    recentMethods,
  });
}
