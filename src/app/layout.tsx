// src/app/layout.tsx
import type { Metadata } from "next";
import { Bodoni_Moda, Source_Sans_3 } from "next/font/google";
import "./globals.css";

import UiSprite from "@/components/UiSprite";
import Providers from "./providers";
import ClientShell from "./ClientShell";

const bodoni = Bodoni_Moda({
  subsets: ["latin"],
  weight: ["400"],
  variable: "--font-heading",
  display: "swap",
});

const sans = Source_Sans_3({
  subsets: ["latin"],
  weight: ["400","600"],
  variable: "--font-body",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Jwara",
    template: "%s · Jwara",
  },
  description:
    "Jwara – considered footwear and apparel, crafted for everyday confidence.",
};

/**
 * Root layout:
 * - Server component (no `"use client"`)
 * - Fonts + global CSS
 * - Providers (Session + cart store)
 * - ClientShell for Header/Footer/SmoothScroll
 */
export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={`${bodoni.variable} ${sans.variable}`}>
      <body className="bg-[var(--brand-bg)] text-[var(--text)]">
        <UiSprite />
        <Providers>
          <ClientShell>{children}</ClientShell>
        </Providers>
      </body>
    </html>
  );
}
