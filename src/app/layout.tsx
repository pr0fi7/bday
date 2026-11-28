import type { Metadata, Viewport } from "next";
import "./globals.css";
import { SessionSync } from "@/components/game/SessionSync";

// Fonts are system stacks (see globals.css) so builds and the party work fully offline.

export const metadata: Metadata = {
  title: "WHO MADE ME WHO I AM?",
  description: "The Identity Reconstruction Protocol",
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#07090d" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className="antialiased">
        <SessionSync />
        {children}
      </body>
    </html>
  );
}
