import type { Metadata, Viewport } from "next";
// Fonts are bundled locally (no network at build or party time).
import "@fontsource-variable/fraunces/full.css";
import "@fontsource-variable/fraunces/full-italic.css";
import "@fontsource/ibm-plex-sans/400.css";
import "@fontsource/ibm-plex-sans/400-italic.css";
import "@fontsource/ibm-plex-sans/500.css";
import "@fontsource/ibm-plex-sans/600.css";
import "@fontsource/ibm-plex-sans/700.css";
import "@fontsource/ibm-plex-mono/400.css";
import "@fontsource/ibm-plex-mono/500.css";
import "@fontsource/ibm-plex-mono/600.css";
import "@fontsource/ibm-plex-mono/700.css";
import "@fontsource/vt323/400.css";
import "@fontsource/silkscreen/400.css";
import "./globals.css";
import { SessionSync } from "@/components/game/SessionSync";
import { EasterEggs } from "@/components/pixel/EasterEggs";

export const metadata: Metadata = {
  title: "WHO MADE ME WHO I AM?",
  description: "The Identity Reconstruction Protocol — a birthday archive in nine exhibits.",
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: "#15110c" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className="antialiased">
        <SessionSync />
        {children}
        <EasterEggs />
      </body>
    </html>
  );
}
