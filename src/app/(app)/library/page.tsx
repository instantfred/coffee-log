import { Bean, ChevronRight, Settings2 } from "lucide-react";
import Link from "next/link";
import { MethodIcon } from "@/components/method-icon";
import { PageHeader } from "@/components/page-header";
import { Card } from "@/components/ui/card";

const libraryItems = [
  {
    href: "/coffees",
    label: "Cafés",
    description: "Tu colección de granos, orígenes y frescura de tueste.",
    kind: "bean" as const,
  },
  {
    href: "/methods",
    label: "Métodos",
    description: "Elige los métodos de preparación que usas habitualmente.",
    kind: "method" as const,
  },
  {
    href: "/grinders",
    label: "Moledores",
    description: "Administra tus moledores y su sistema de ajuste.",
    kind: "grinder" as const,
  },
];

export default function LibraryPage() {
  return (
    <>
      <PageHeader
        title="Biblioteca"
        subtitle="Tus cafés y equipo de preparación."
      />
      <Card className="reveal divide-y divide-border/75 overflow-hidden p-0">
        {libraryItems.map(({ href, label, description, kind }) => (
          <Link
            key={href}
            href={href}
            className="group flex items-center gap-4 px-5 py-4.5 transition-colors hover:bg-surface-muted/55 active:bg-surface-muted/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
          >
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-primary/15 bg-tint/80 text-primary transition-colors group-hover:bg-tint">
              {kind === "bean" && <Bean className="h-5 w-5" strokeWidth={1.65} />}
              {kind === "method" && <MethodIcon method="v60" />}
              {kind === "grinder" && (
                <Settings2 className="h-5 w-5" strokeWidth={1.65} />
              )}
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-[15px] font-semibold tracking-tight text-foreground">
                {label}
              </div>
              <p className="mt-0.5 text-xs leading-snug text-muted">
                {description}
              </p>
            </div>
            <ChevronRight className="h-4.5 w-4.5 shrink-0 text-muted transition-transform group-hover:translate-x-0.5 group-hover:text-primary" />
          </Link>
        ))}
      </Card>
    </>
  );
}
