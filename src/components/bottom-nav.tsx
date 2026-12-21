"use client";

import { BarChart3, Home, Library, Plus, Sparkles } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const items = [
  { href: "/", label: "Inicio", icon: Home },
  { href: "/analisis", label: "Análisis", icon: Sparkles },
  { href: "/brews", label: "Registros", icon: BarChart3 },
  { href: "/library", label: "Biblioteca", icon: Library },
];

export function BottomNav() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Navegación principal"
      className="pointer-events-none fixed inset-x-0 bottom-0 z-40 px-4 pb-[max(0.85rem,env(safe-area-inset-bottom))]"
    >
      <div className="pointer-events-auto mx-auto flex max-w-md items-center justify-between gap-1 rounded-full border border-[var(--dock-border)] bg-[var(--dock-bg)] p-1.5 shadow-[var(--dock-shadow)] backdrop-blur-xl">
        {items.slice(0, 2).map((item) => (
          <NavLink key={item.href} {...item} pathname={pathname} />
        ))}

        {/* Integrated center action: new brew */}
        <Link
          href="/brews/new"
          aria-label="Nueva preparación"
          className="gradient-accent mx-0.5 flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-accent-foreground shadow-[var(--shadow-soft)] transition-all hover:brightness-105 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/60"
        >
          <Plus className="h-5 w-5" strokeWidth={2.5} />
        </Link>

        {items.slice(2).map((item) => (
          <NavLink key={item.href} {...item} pathname={pathname} />
        ))}
      </div>
    </nav>
  );
}

function NavLink({
  href,
  label,
  icon: Icon,
  pathname,
}: {
  href: string;
  label: string;
  icon: typeof Home;
  pathname: string;
}) {
  const active =
    href === "/"
      ? pathname === "/"
      : href === "/library"
        ? ["/library", "/coffees", "/grinders", "/methods"].some((path) =>
            pathname.startsWith(path),
          )
        : pathname.startsWith(href);

  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={cn(
        "flex flex-1 flex-col items-center justify-center gap-0.5 rounded-full px-2 py-1.5 text-[10px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50",
        active
          ? "bg-tint text-primary font-semibold"
          : "text-muted hover:bg-surface-muted/70 hover:text-foreground",
      )}
    >
      <Icon className="h-4 w-4" strokeWidth={active ? 2.3 : 1.9} />
      <span className="leading-none">{label}</span>
    </Link>
  );
}
