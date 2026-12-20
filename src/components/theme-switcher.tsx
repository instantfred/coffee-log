"use client";

import { Monitor, Moon, Sun } from "lucide-react";
import { useLayoutEffect, useSyncExternalStore } from "react";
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
 * Rich visual selector card for Biblioteca showing palette previews for
 * Latte, Cold Brew, and Automático.
 */
export function ThemeAppearanceCard() {
  const { preference, resolved, setPreference } = useTheme();

  return (
    <section
      aria-labelledby="appearance-heading"
      className="rounded-3xl border border-border bg-surface p-5 shadow-[var(--shadow-card)]"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h2
            id="appearance-heading"
            className="font-semibold tracking-tight text-foreground"
          >
            Apariencia
          </h2>
          <p className="mt-0.5 text-xs text-muted">
            Elige el ambiente de tu diario de café.
          </p>
        </div>
        <span className="rounded-full border border-primary/15 bg-tint px-2.5 py-0.5 text-xs font-semibold text-primary">
          Activo: {resolved === "cold-brew" ? "Cold Brew" : "Latte"}
        </span>
      </div>

      <div
        role="radiogroup"
        aria-labelledby="appearance-heading"
        className="mt-4 grid grid-cols-3 gap-2.5"
      >
        {THEME_OPTIONS.map((opt) => {
          const active = preference === opt.value;
          return (
            <button
              key={opt.value}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => setPreference(opt.value)}
              className={cn(
                "selection-tile flex cursor-pointer flex-col items-start rounded-2xl border p-3 text-left transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/50",
                active
                  ? "border-primary bg-tint text-primary ring-1 ring-primary"
                  : "border-border bg-background/60 text-foreground hover:border-border-strong",
              )}
            >
              {/* Miniature theme swatch */}
              <span
                aria-hidden="true"
                className="mb-2.5 flex h-9 w-full items-center justify-between overflow-hidden rounded-xl border border-black/10 px-2.5 shadow-2xs"
                style={
                  opt.value === "latte"
                    ? {
                        background:
                          "linear-gradient(135deg, #fbf9f5 0%, #efe4d4 100%)",
                      }
                    : opt.value === "cold-brew"
                      ? {
                          background:
                            "linear-gradient(135deg, #1d1613 0%, #100c0a 100%)",
                        }
                      : {
                          background:
                            "linear-gradient(120deg, #fbf9f5 0%, #f1e6d7 49%, #1d1613 51%, #100c0a 100%)",
                        }
                }
              >
                <span
                  className="h-3.5 w-3.5 rounded-full border border-black/10"
                  style={{
                    backgroundColor:
                      opt.value === "cold-brew" ? "#e2b487" : "#7a4a26",
                  }}
                />
                <span
                  className="h-3.5 w-3.5 rounded-full border border-white/15"
                  style={{
                    backgroundColor:
                      opt.value === "latte" ? "#ae593c" : "#e5855b",
                  }}
                />
              </span>

              <span className="flex items-center gap-1.5 text-xs font-semibold">
                <ThemeOptionIcon value={opt.value} className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">{opt.label}</span>
              </span>
              <span
                className={cn(
                  "mt-0.5 line-clamp-2 text-[11px] leading-tight",
                  active ? "text-primary/85" : "text-muted",
                )}
              >
                {opt.description}
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
