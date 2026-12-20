import { Bean, Funnel, Settings2, ChevronRight } from "lucide-react";
import Link from "next/link";
import { PageHeader } from "@/components/page-header";
import { ThemeAppearanceCard } from "@/components/theme-switcher";

const libraryItems = [
  {
    href: "/coffees",
    label: "Cafés",
    description: "Tu colección de granos, orígenes y frescura de tueste.",
    icon: Bean,
  },
  {
    href: "/methods",
    label: "Métodos",
    description: "Elige los métodos de preparación que usas habitualmente.",
    icon: Funnel,
  },
  {
    href: "/grinders",
    label: "Moledores",
    description: "Administra tus moledores y su sistema de ajuste.",
    icon: Settings2,
  },
];

export default function LibraryPage() {
  return (
    <>
      <PageHeader
        title="Biblioteca"
        subtitle="Tus cafés, equipo de preparación y apariencia."
      />
      <div className="stagger flex flex-col gap-3">
        {libraryItems.map(({ href, label, description, icon: Icon }) => (
          <Link
            key={href}
            href={href}
            className="group interactive-card flex items-center gap-4 rounded-3xl border border-border bg-surface p-5 shadow-[var(--shadow-card)]"
          >
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-primary/10 bg-tint text-primary">
              <Icon className="h-5 w-5" strokeWidth={2} />
            </div>
            <div className="min-w-0 flex-1">
              <div className="font-semibold tracking-tight text-foreground">
                {label}
              </div>
              <p className="mt-0.5 text-sm leading-snug text-muted">
                {description}
              </p>
            </div>
            <ChevronRight className="h-5 w-5 shrink-0 text-muted transition-transform group-hover:translate-x-0.5 group-hover:text-primary" />
          </Link>
        ))}

        <div className="pt-2">
          <ThemeAppearanceCard />
        </div>
      </div>
    </>
  );
}
