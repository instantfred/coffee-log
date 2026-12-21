"use client";

import { LogOut } from "lucide-react";
import { signOut } from "@/app/auth/actions";

async function clearLegacyAppCaches() {
  if (typeof window === "undefined" || !("caches" in window)) return;
  try {
    const keys = await caches.keys();
    await Promise.all(
      keys
        .filter((key) => key.startsWith("coffee-log-") && key !== "coffee-log-v3")
        .map((key) => caches.delete(key)),
    );
  } catch {
    // Ignore storage permission errors; server session cookies are still cleared.
  }
}

export function SignOutButton() {
  return (
    <form
      action={signOut}
      onSubmit={() => {
        void clearLegacyAppCaches();
      }}
    >
      <button
        type="submit"
        aria-label="Cerrar sesión"
        title="Cerrar sesión"
        className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-transparent text-muted transition-colors hover:border-border hover:bg-surface/80 hover:text-foreground"
      >
        <LogOut className="h-4.5 w-4.5" />
      </button>
    </form>
  );
}
