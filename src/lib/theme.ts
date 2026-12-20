export type ThemePreference = "latte" | "cold-brew" | "auto";
export type ResolvedTheme = "latte" | "cold-brew";

export const THEME_STORAGE_KEY = "coffee-log-theme";
export const THEME_CHANGE_EVENT = "coffee-log-theme-change";

export const THEME_META_COLORS: Record<ResolvedTheme, string> = {
  latte: "#7a4a26",
  "cold-brew": "#120e0c",
};

export const THEME_OPTIONS: ReadonlyArray<{
  value: ThemePreference;
  label: string;
  shortLabel: string;
  description: string;
}> = [
  {
    value: "latte",
    label: "Latte",
    shortLabel: "Latte",
    description: "Claro y cremoso",
  },
  {
    value: "cold-brew",
    label: "Cold Brew",
    shortLabel: "Cold Brew",
    description: "Oscuro y ambarino",
  },
  {
    value: "auto",
    label: "Automático",
    shortLabel: "Auto",
    description: "Según tu sistema",
  },
];

export function isThemePreference(value: unknown): value is ThemePreference {
  return value === "latte" || value === "cold-brew" || value === "auto";
}

export function normalizeThemePreference(value: unknown): ThemePreference {
  return isThemePreference(value) ? value : "auto";
}

export function resolveTheme(
  preference: ThemePreference,
  systemPrefersDark: boolean,
): ResolvedTheme {
  if (preference === "latte") return "latte";
  if (preference === "cold-brew") return "cold-brew";
  return systemPrefersDark ? "cold-brew" : "latte";
}

/**
 * Synchronous pre-paint script injected into `<head>` so the browser applies
 * `data-theme="latte" | "cold-brew"` before the first paint (zero FOUC),
 * keeping pages eligible for static prerendering per Next.js 16 guidelines.
 */
export function buildThemeInitScript(): string {
  return `(function(){try{var k=${JSON.stringify(THEME_STORAGE_KEY)};var raw=localStorage.getItem(k);var p=(raw==="latte"||raw==="cold-brew"||raw==="auto")?raw:"auto";var dark=window.matchMedia&&window.matchMedia("(prefers-color-scheme: dark)").matches;var r=p==="auto"?(dark?"cold-brew":"latte"):p;var d=document.documentElement;d.setAttribute("data-theme",r);d.setAttribute("data-theme-preference",p);var c=r==="cold-brew"?${JSON.stringify(THEME_META_COLORS["cold-brew"])}:${JSON.stringify(THEME_META_COLORS.latte)};var ms=document.querySelectorAll('meta[name="theme-color"]');for(var i=0;i<ms.length;i++)ms[i].setAttribute("content",c)}catch(e){}})();`;
}
