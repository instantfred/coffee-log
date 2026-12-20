"use client";

import { Library, BarChart3, Home, Plus, Sparkles } from "lucide-react";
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
      className="fixed inset-x-0 bottom-0 z-40 border-t border-border/85 bg-surface/88 shadow-[0_-10px_28px_-20px_rgba(42,33,27,0.22)] backdrop-blur-xl"
    >
      <div className="mx-auto flex max-w-lg items-center justify-around px-2 pb-[env(safe-area-inset-bottom)]">
        {items.slice(0, 2).map((item) => (
          <NavLink key={item.href} {...item} pathname={pathname} />
        ))}

        {/* Center action: new brew */}
        <Link
          href="/brews/new"
          aria-label="Nueva preparación"
          className="gradient-accent -mt-6 flex h-14 w-14 shrink-0 items-center justify-center rounded-full text-accent-foreground ring-4 ring-background shadow-[var(--shadow-soft)] transition-all hover:brightness-105 active:scale-95"
        >
          <Plus className="h-7 w-7" strokeWidth={2.5} />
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
        "group flex flex-1 flex-col items-center gap-0.5 py-2 text-[11px] font-medium transition-colors",
        active ? "text-primary" : "text-muted hover:text-foreground",
      )}
    >
      <span
        className={cn(
          "flex h-7 items-center justify-center rounded-full px-3.5 transition-colors",
          active
            ? "bg-tint text-primary"
            : "group-hover:bg-surface-muted/80",
        )}
      >
        <Icon className="h-4.5 w-4.5" strokeWidth={active ? 2.4 : 2} />
      </span>
      <span className={cn(active && "font-semibold")}>{label}</span>
    </Link>
  );
}
