import { Analytics } from "@vercel/analytics/next";
import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono, Newsreader } from "next/font/google";
import { ServiceWorkerRegister } from "@/components/service-worker-register";
import { ThemeSync } from "@/components/theme-switcher";
import { buildThemeInitScript, THEME_META_COLORS } from "@/lib/theme";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });
const newsreader = Newsreader({
  variable: "--font-newsreader",
  subsets: ["latin"],
  style: ["normal", "italic"],
});

const THEME_INIT_SCRIPT = buildThemeInitScript();

export const metadata: Metadata = {
  title: "Coffee Log — tu diario de café",
  description:
    "Registra tus preparaciones, analiza tu historial y reproduce tus mejores tazas.",
  appleWebApp: { capable: true, title: "Coffee Log", statusBarStyle: "default" },
  // Next emits the modern `mobile-web-app-capable`; keep the Apple-prefixed one
  // too so older iOS opens the installed app in standalone mode.
  other: { "apple-mobile-web-app-capable": "yes" },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: THEME_META_COLORS.latte },
    { media: "(prefers-color-scheme: dark)", color: THEME_META_COLORS["cold-brew"] },
  ],
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="es"
      data-theme="latte"
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} ${newsreader.variable} h-full antialiased`}
    >
      <head>
        <script
          dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }}
        />
      </head>
      <body className="min-h-full">
        <ThemeSync />
        {children}
        <ServiceWorkerRegister />
        <Analytics />
      </body>
    </html>
  );
}
