import { Pencil, Settings2 } from "lucide-react";
import Link from "next/link";
import { deleteGrinder } from "@/app/(app)/grinders/actions";
import { ConfirmDelete } from "@/components/confirm-delete";
import { GrinderForm } from "@/components/grinder-form";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Badge, Card } from "@/components/ui/card";
import { createClient } from "@/lib/supabase/server";
import type { Grinder } from "@/lib/types";

export default async function GrindersPage() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("grinders")
    .select("*")
    .eq("archived", false)
    .order("name");

  return (
    <>
      <PageHeader
        title="Mis moledores"
        subtitle="Configura cómo registras tu molienda."
        backHref="/library"
      />
      <div className="flex flex-col gap-5">
        {error ? (
          <p
            role="alert"
            className="rounded-2xl border border-bad/20 bg-bad/10 px-4 py-3 text-sm text-bad"
          >
            No se pudieron cargar los moledores. Verifica que la migración de la
            base de datos esté aplicada.
          </p>
        ) : (
          <>
            {data.length ? (
              <div className="stagger flex flex-col gap-3">
                {(data as Grinder[]).map((g) => (
                  <Card
                    key={g.id}
                    className="flex flex-wrap items-center justify-between gap-3 p-4"
                  >
                    <div className="flex min-w-0 items-center gap-3.5">
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-primary/10 bg-tint text-primary">
                        <Settings2 className="h-5 w-5" strokeWidth={1.9} />
                      </div>
                      <div className="min-w-0">
                        <div className="truncate font-semibold tracking-tight text-foreground">
                          {g.name}
                        </div>
                        <div className="mt-1">
                          <Badge tone={g.grind_type === "clicks" ? "tint" : "muted"}>
                            {g.grind_type === "clicks"
                              ? "Ajuste por clics"
                              : "Molienda general"}
                          </Badge>
                        </div>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-1.5">
                      <Button
                        asChild
                        variant="outline"
                        size="sm"
                        className="h-8 px-3 text-xs"
                      >
                        <Link href={`/grinders/${g.id}/edit`}>
                          <Pencil className="h-3.5 w-3.5" /> Editar
                        </Link>
                      </Button>
                      <ConfirmDelete
                        compact
                        action={deleteGrinder}
                        id={g.id}
                        triggerLabel="Eliminar"
                        title={`¿Eliminar ${g.name}?`}
                        description="Dejará de aparecer al registrar preparaciones. Tus registros anteriores conservarán el moledor y la molienda utilizados."
                      />
                    </div>
                  </Card>
                ))}
              </div>
            ) : (
              <div className="rounded-3xl border border-dashed border-border-strong/60 bg-surface/65 px-5 py-7 text-center">
                <p className="text-sm font-medium text-foreground">
                  Todavía no tienes moledores registrados
                </p>
                <p className="mt-1 text-xs text-muted">
                  Registra el primero abajo para elegir clics o molienda general
                  en cada taza.
                </p>
              </div>
            )}
            <GrinderForm />
            <Link
              href="/brews/new"
              className="self-start text-sm font-medium text-primary hover:underline"
            >
              Registrar preparación →
            </Link>
          </>
        )}
      </div>
    </>
  );
}
