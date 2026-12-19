import Link from "next/link";
import { FavoriteMethodsForm } from "@/components/favorite-methods-form";
import { PageHeader } from "@/components/page-header";
import { loadFavoriteMethods } from "@/lib/load-favorite-methods";
import { createClient } from "@/lib/supabase/server";

export default async function MethodsPage() {
  const supabase = await createClient();
  const equipment = await loadFavoriteMethods(supabase);

  return (
    <>
      <PageHeader
        title="Mis métodos"
        subtitle="Elige los métodos que aparecerán primero al preparar café."
        backHref="/library"
      />
      <div className="flex flex-col gap-5">
        <FavoriteMethodsForm
          initialMethods={equipment.methods}
          isConfigured={equipment.isConfigured}
        />
        <Link
          href="/brews/new"
          className="text-sm font-medium text-primary hover:underline"
        >
          Registrar preparación →
        </Link>
      </div>
    </>
  );
}
