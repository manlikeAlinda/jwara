// ===== src/components/Footer.tsx =====
"use client";

import * as React from "react";

/* ============================================================================
   Design Assets
   ========================================================================== */

/**
 * "Nkyinkyim" (Twisting) Pattern Divider
 * Represents versatility and initiative in Adinkra symbology.
 */
const HeritageDivider = () => (
  <div className="w-full overflow-hidden text-stone-800 opacity-20">
    <svg
      className="h-4 w-full"
      viewBox="0 0 100 10"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <pattern
        id="nkyinkyim"
        x="0"
        y="0"
        width="20"
        height="10"
        patternUnits="userSpaceOnUse"
      >
        <path
          d="M0 5 Q 5 0, 10 5 T 20 5"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
        />
      </pattern>
      <rect x="0" y="0" width="100%" height="10" fill="url(#nkyinkyim)" />
    </svg>
  </div>
);

/**
 * Custom Social Icon Wrapper
 * Simulates a bead or coin with a metallic hover state.
 */
const SocialBead = ({
  href,
  label,
  children,
}: {
  href: string;
  label: string;
  children: React.ReactNode;
}) => (
  <a
    href={href}
    aria-label={label}
    className="group relative flex h-8 w-8 items-center justify-center rounded-full border border-stone-700 bg-stone-800 text-stone-400 transition-all duration-300 hover:border-amber-600 hover:bg-amber-700 hover:text-white hover:shadow-[0_0_12px_rgba(217,119,6,0.4)]"
  >
    {children}
  </a>
);

export default function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer
      role="contentinfo"
      className="bg-stone-950 text-stone-400 relative border-t border-stone-900"
    >
      <div className="container-6xl py-8 md:py-10">
        <div className="flex flex-col items-center justify-between gap-6 md:flex-row md:gap-8">

          {/* 2. Brand Mark: Treated as an 'Studio' signature */}
          <div className="flex flex-col items-center md:items-start gap-2 text-center md:text-left">
            {/* Decorative 'Stamp' */}

            <div className="mb-1 h-1 w-8 bg-amber-700/60 rounded-full" aria-hidden="true" />

            <p className="font-sans text-[11px] uppercase tracking-[0.15em] leading-relaxed text-stone-500">
              © {year} <span className="font-serif text-stone-200 font-medium text-sm mx-1">Jwara</span> Fashions Uganda
            </p>
            <p className="text-[10px] text-stone-600">
              Kampala, Central Region · All rights reserved.
            </p>
          </div>

          {/* 3. Socials: The 'Bead' Layout */}
          <ul className="flex items-center gap-4" aria-label="Social links">
            <li>
              <SocialBead href="https://www.instagram.com/" label="Instagram">
                <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor" aria-hidden="true">
                  <path d="M7 2h10a5 5 0 0 1 5 5v10a5 5 0 0 1-5 5H7a5 5 0 0 1-5-5V7a5 5 0 0 1 5-5Zm0 2a3 3 0 0 0-3 3v10a3 3 0 0 0 3 3h10a3 3 0 0 0 3-3V7a3 3 0 0 0-3-3H7Zm5 3a5 5 0 1 1 0 10 5 5 0 0 1 0-10Zm0 2.2a2.8 2.8 0 1 0 0 5.6 2.8 2.8 0 0 0 0-5.6ZM18.5 6.5a1 1 0 1 1-2.001-.002A1 1 0 0 1 18.5 6.5Z" />
                </svg>
              </SocialBead>
            </li>
            <li>
              <SocialBead href="https://www.facebook.com/" label="Facebook">
                <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor" aria-hidden="true">
                  <path d="M13.5 21v-7h2.4l.4-3h-2.8V9.1c0-.8.2-1.3 1.4-1.3H16V5.1c-.7-.1-1.5-.1-2.2-.1-2.2 0-3.8 1.3-3.8 3.9V11H7.7v3h2.3v7h3.5Z" />
                </svg>
              </SocialBead>
            </li>
            <li>
              <SocialBead href="https://x.com/" label="X (Twitter)">
                <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor" aria-hidden="true">
                  <path d="M14.7 10.3 21.6 3h-1.6l-5.9 6.5L9.1 3H3l7.2 10.3L3 21h1.6l6.1-6.8L14.9 21H21l-6.3-9.1Zm-2.1 2.3-.7-.9L5 4.2h3l4.4 6.1.7.9 6.9 9.6h-3l-4.4-6.2Z" />
                </svg>
              </SocialBead>
            </li>
          </ul>
        </div>

        {/* Bottom decorative texture */}
        <div className="absolute bottom-0 left-0 w-full h-1 bg-gradient-to-r from-stone-900 via-white-800 to-stone-900" />
      </div>
    </footer>
  );
}