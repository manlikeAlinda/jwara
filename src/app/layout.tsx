// src/app/layout.tsx
import type { Metadata } from "next";
import { Bodoni_Moda, Source_Sans_3 } from "next/font/google";
import "./globals.css";

import UiSprite from "@/components/UiSprite";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import SmoothScroll from "@/components/SmoothScroll";
import Providers from "./providers"; // wraps SessionProvider

const bodoni = Bodoni_Moda({
  subsets: ["latin"],
  weight: ["400", "600", "700"],
  variable: "--font-heading",
  display: "swap",
});

const sourceSans = Source_Sans_3({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
  variable: "--font-body",
  display: "swap",
});

export const metadata: Metadata = {
  title: "JWARA.COM",
  description: "Jwara Fashions Uganda - Look Good, Feel Good",
  creator: "Jwara Fashions Uganda",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${bodoni.variable} ${sourceSans.variable}`}>
      <body className="antialiased bg-[var(--bg)] text-[var(--text)]">
        <SmoothScroll
          headerSelector=".site-header"
          duration={550}
          easing="easeInOutCubic"
          offsetExtra={8}
        />

        <a
          href="#content"
          className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:bg-white focus:px-3 focus:py-2 focus:rounded-md"
        >
          Skip to content
        </a>

        <UiSprite />

        <Providers>
          <Header />
          <main id="content" className="min-h-[60vh]">
            {children}
          </main>
          <Footer />
        </Providers>
      </body>
    </html>
  );
}
