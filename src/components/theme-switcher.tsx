"use client";

import { Check, Monitor, Moon, Sun } from "lucide-react";
import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import {
  normalizeThemePreference,
  resolveTheme,
  THEME_CHANGE_EVENT,
  THEME_META_COLORS,
  THEME_OPTIONS,
  THEME_STORAGE_KEY,
  type ResolvedTheme,
  type ThemePreference,
} from "@/lib/theme";
import { cn } from "@/lib/utils";

function readStoredPreference(): ThemePreference {
  if (typeof window === "undefined") return "auto";
  try {
    return normalizeThemePreference(localStorage.getItem(THEME_STORAGE_KEY));
  } catch {
    return "auto";
  }
}

function readSystemDark(): boolean {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return false;
  }
  return window.matchMedia("(prefers-color-scheme: dark)").matches;
}

export function applyThemeToDocument(preference: ThemePreference): ResolvedTheme {
  const resolved = resolveTheme(preference, readSystemDark());
  if (typeof document !== "undefined") {
    const root = document.documentElement;
    root.setAttribute("data-theme", resolved);
    root.setAttribute("data-theme-preference", preference);
    const color = THEME_META_COLORS[resolved];
    document
      .querySelectorAll('meta[name="theme-color"]')
      .forEach((meta) => meta.setAttribute("content", color));
  }
  return resolved;
}

export function setThemePreference(next: ThemePreference): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(THEME_STORAGE_KEY, next);
  } catch {
    // Ignore storage quota / private-mode write errors and still apply to DOM.
  }
  applyThemeToDocument(next);
  window.dispatchEvent(new Event(THEME_CHANGE_EVENT));
}

function subscribeTheme(onStoreChange: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const media =
    typeof window.matchMedia === "function"
      ? window.matchMedia("(prefers-color-scheme: dark)")
      : null;

  const handleMedia = () => {
    if (readStoredPreference() === "auto") {
      applyThemeToDocument("auto");
    }
    onStoreChange();
  };
  const handleStorage = (e: StorageEvent) => {
    if (e.key === null || e.key === THEME_STORAGE_KEY) {
      applyThemeToDocument(readStoredPreference());
      onStoreChange();
    }
  };

  window.addEventListener(THEME_CHANGE_EVENT, onStoreChange);
  window.addEventListener("storage", handleStorage);
  media?.addEventListener("change", handleMedia);

  return () => {
    window.removeEventListener(THEME_CHANGE_EVENT, onStoreChange);
    window.removeEventListener("storage", handleStorage);
    media?.removeEventListener("change", handleMedia);
  };
}

type ThemeSnapshot = `${ThemePreference}|${ResolvedTheme}`;
const SERVER_SNAPSHOT: ThemeSnapshot = "auto|latte";

function getClientSnapshot(): ThemeSnapshot {
  const pref = readStoredPreference();
  const resolved = resolveTheme(pref, readSystemDark());
  return `${pref}|${resolved}`;
}

function getServerSnapshot(): ThemeSnapshot {
  return SERVER_SNAPSHOT;
}

export function useTheme() {
  const snapshot = useSyncExternalStore(
    subscribeTheme,
    getClientSnapshot,
    getServerSnapshot,
  );
  const [preference, resolved] = snapshot.split("|") as [
    ThemePreference,
    ResolvedTheme,
  ];
  return {
    preference,
    resolved,
    setPreference: setThemePreference,
  };
}

/**
 * Re-applies `data-theme` on mount (guarding against React Strict Mode dev
 * remounts on `<html>`) and keeps `"auto"` synced with OS appearance changes.
 */
export function ThemeSync() {
  useLayoutEffect(() => {
    applyThemeToDocument(readStoredPreference());
    const media =
      typeof window.matchMedia === "function"
        ? window.matchMedia("(prefers-color-scheme: dark)")
        : null;
    if (!media) return;
    const onMediaChange = () => {
      if (readStoredPreference() === "auto") {
        applyThemeToDocument("auto");
        window.dispatchEvent(new Event(THEME_CHANGE_EVENT));
      }
    };
    media.addEventListener("change", onMediaChange);
    return () => media.removeEventListener("change", onMediaChange);
  }, []);

  return null;
}

function ThemeOptionIcon({
  value,
  className,
}: {
  value: ThemePreference;
  className?: string;
}) {
  if (value === "latte") return <Sun aria-hidden="true" className={className} />;
  if (value === "cold-brew")
    return <Moon aria-hidden="true" className={className} />;
  return <Monitor aria-hidden="true" className={className} />;
}

/**
 * Compact 3-way capsule for headers (Inicio / Acceso): Latte · Cold Brew · Auto.
 */
export function ThemeQuickSwitch({ className }: { className?: string }) {
  const { preference, setPreference } = useTheme();

  return (
    <div
      role="radiogroup"
      aria-label="Tema de apariencia"
      className={cn(
        "inline-flex items-center gap-0.5 rounded-full border border-border bg-surface/85 p-1 shadow-[var(--shadow-field)] backdrop-blur-sm",
        className,
      )}
    >
      {THEME_OPTIONS.map((opt) => {
        const active = preference === opt.value;
        return (
          <button
            key={opt.value}
            type="button"
            role="radio"
            aria-checked={active}
            aria-label={`Tema ${opt.label}: ${opt.description}`}
            title={`${opt.label} (${opt.description})`}
            onClick={() => setPreference(opt.value)}
            className={cn(
              "inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full px-2.5 text-xs font-medium transition-all active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/50",
              active
                ? "bg-tint font-semibold text-primary shadow-2xs"
                : "text-muted hover:text-foreground",
            )}
          >
            <ThemeOptionIcon value={opt.value} className="h-3.5 w-3.5 shrink-0" />
            <span className={cn(active ? "inline" : "hidden min-[420px]:inline")}>
              {opt.shortLabel}
            </span>
          </button>
        );
      })}
    </div>
  );
}

/**
 * Compact single-icon button with a floating popover menu for constrained headers
 * (e.g. mobile Home header) so the title never collapses.
 */
export function ThemeMenuButton({ className }: { className?: string }) {
  const { preference, setPreference } = useTheme();
  const [open, setOpen] = useState(false);
  const menuId = useId();
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const itemRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const current =
    THEME_OPTIONS.find((opt) => opt.value === preference) ?? THEME_OPTIONS[2];

  useEffect(() => {
    if (!open) return;

    const handlePointerDown = (event: PointerEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        setOpen(false);
        triggerRef.current?.focus();
      }
    };

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  function handleMenuKeyDown(event: React.KeyboardEvent<HTMLDivElement>) {
    const items = itemRefs.current.filter(
      (el): el is HTMLButtonElement => el !== null,
    );
    if (items.length === 0) return;

    const currentIndex = items.indexOf(
      document.activeElement as HTMLButtonElement,
    );
    if (event.key === "ArrowDown") {
      event.preventDefault();
      items[(currentIndex + 1 + items.length) % items.length]?.focus();
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      items[(currentIndex - 1 + items.length) % items.length]?.focus();
    } else if (event.key === "Home") {
      event.preventDefault();
      items[0]?.focus();
    } else if (event.key === "End") {
      event.preventDefault();
      items[items.length - 1]?.focus();
    }
  }

  return (
    <div ref={containerRef} className={cn("relative", className)}>
      <button
        ref={triggerRef}
        type="button"
        aria-label={`Tema de apariencia: ${current.label}`}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        title={`Tema: ${current.label}`}
        onClick={() => setOpen((prev) => !prev)}
        className={cn(
          "flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-border bg-surface/85 text-foreground shadow-[var(--shadow-field)] backdrop-blur-sm transition-all hover:border-border-strong hover:text-primary active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/50",
          open && "border-primary/40 bg-tint text-primary",
        )}
      >
        <ThemeOptionIcon value={preference} className="h-4.5 w-4.5" />
      </button>

      {open && (
        <div
          id={menuId}
          role="menu"
          aria-label="Seleccionar tema de apariencia"
          onKeyDown={handleMenuKeyDown}
          className="absolute right-0 top-full z-40 mt-2 w-56 origin-top-right rounded-2xl border border-border bg-surface/95 p-1.5 shadow-[var(--shadow-card-hover)] backdrop-blur-md"
        >
          <div className="px-2.5 pb-1 pt-1 text-[10px] font-semibold uppercase tracking-[0.16em] text-muted">
            Apariencia
          </div>
          <div className="flex flex-col gap-0.5">
            {THEME_OPTIONS.map((opt, index) => {
              const active = preference === opt.value;
              return (
                <button
                  key={opt.value}
                  ref={(el) => {
                    itemRefs.current[index] = el;
                  }}
                  type="button"
                  role="menuitemradio"
                  aria-checked={active}
                  onClick={() => {
                    setPreference(opt.value);
                    setOpen(false);
                    triggerRef.current?.focus();
                  }}
                  className={cn(
                    "flex w-full cursor-pointer items-center gap-2.5 rounded-xl px-2.5 py-2 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/50",
                    active
                      ? "bg-tint text-primary"
                      : "text-foreground hover:bg-surface-muted",
                  )}
                >
                  <span
                    aria-hidden="true"
                    className={cn(
                      "flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border shadow-2xs",
                      opt.value === "auto" &&
                        "border-primary/15 bg-tint/80 text-primary",
                    )}
                    style={
                      opt.value === "latte"
                        ? {
                            background:
                              "linear-gradient(135deg, #fbf9f5 0%, #efe4d4 100%)",
                            borderColor: "rgba(42, 33, 27, 0.12)",
                            color: "#7a4a26",
                          }
                        : opt.value === "cold-brew"
                          ? {
                              background:
                                "linear-gradient(135deg, #241b17 0%, #100c0a 100%)",
                              borderColor: "rgba(255, 236, 216, 0.16)",
                              color: "#e2b487",
                            }
                          : undefined
                    }
                  >
                    <ThemeOptionIcon value={opt.value} className="h-4 w-4" />
                  </span>

                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold leading-tight">
                      {opt.label}
                    </span>
                    <span
                      className={cn(
                        "mt-0.5 block truncate text-[11px] leading-tight",
                        active ? "text-primary/80" : "text-muted",
                      )}
                    >
                      {opt.description}
                    </span>
                  </span>

                  {active && (
                    <Check
                      aria-hidden="true"
                      className="h-4 w-4 shrink-0 text-primary"
                    />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
