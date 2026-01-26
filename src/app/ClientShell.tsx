// src/app/ClientShell.tsx
"use client";
import * as React from "react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import SmoothScroll from "@/components/SmoothScroll";

type Props = {
  children: React.ReactNode;
};

/**
 * Client-only shell:
 * - Runs SmoothScroll (DOM access)
 * - Renders Header, main content, Footer
 */
export default function ClientShell({ children }: Props) {
  return (
    <>
      <SmoothScroll />
      <div className="flex flex-col min-h-screen"> {/* Flex wrapper for sticky footer */}
        <Header />
        <main id="content" className="flex-grow"> {/* Remove min-h-[60vh]; use flex-grow instead */}
          {children}
        </main>
        <Footer />
      </div>
    </>
  );
}