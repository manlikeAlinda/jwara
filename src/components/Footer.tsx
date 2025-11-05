// ===== src/components/Footer.tsx =====
"use client";

import * as React from "react";

export default function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer role="contentinfo" className="site-footer">
      {/* top hairline accent */}
      <div aria-hidden className="footer-hairline" />

      <div className="container-6xl py-6 md:py-8">
        {/* motif ribbon */}
        <div aria-hidden className="footer-motif mx-auto mb-5 h-2 w-16 rounded-full" />

        <div className="flex flex-col items-center justify-between gap-4 text-center sm:flex-row">
          {/* Brand + legal */}
          <p className="text-[12px] md:text-[13px] text-muted leading-tight">
            © {year} <span className="brand font-semibold">Jwara</span> Fashions Uganda — All rights reserved.
          </p>

          {/* Socials */}
          <ul className="flex items-center gap-3" aria-label="Social links">
            <li>
              <a
                href="https://www.instagram.com/"
                aria-label="Instagram"
                className="footer-icon"
              >
                <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor" aria-hidden="true">
                  <path d="M7 2h10a5 5 0 0 1 5 5v10a5 5 0 0 1-5 5H7a5 5 0 0 1-5-5V7a5 5 0 0 1 5-5Zm0 2a3 3 0 0 0-3 3v10a3 3 0 0 0 3 3h10a3 3 0 0 0 3-3V7a3 3 0 0 0-3-3H7Zm5 3a5 5 0 1 1 0 10 5 5 0 0 1 0-10Zm0 2.2a2.8 2.8 0 1 0 0 5.6 2.8 2.8 0 0 0 0-5.6ZM18.5 6.5a1 1 0 1 1-2.001-.002A1 1 0 0 1 18.5 6.5Z"/>
                </svg>
              </a>
            </li>
            <li>
              <a
                href="https://www.facebook.com/"
                aria-label="Facebook"
                className="footer-icon"
              >
                <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor" aria-hidden="true">
                  <path d="M13.5 21v-7h2.4l.4-3h-2.8V9.1c0-.8.2-1.3 1.4-1.3H16V5.1c-.7-.1-1.5-.1-2.2-.1-2.2 0-3.8 1.3-3.8 3.9V11H7.7v3h2.3v7h3.5Z" />
                </svg>
              </a>
            </li>
            <li>
              <a
                href="https://x.com/"
                aria-label="X (Twitter)"
                className="footer-icon"
              >
                <svg viewBox="0 0 24 24" className="h-4 w-4" fill="currentColor" aria-hidden="true">
                  <path d="M14.7 10.3 21.6 3h-1.6l-5.9 6.5L9.1 3H3l7.2 10.3L3 21h1.6l6.1-6.8L14.9 21H21l-6.3-9.1Zm-2.1 2.3-.7-.9L5 4.2h3l4.4 6.1.7.9 6.9 9.6h-3l-4.4-6.2Z"/>
                </svg>
              </a>
            </li>
          </ul>
        </div>
      </div>
    </footer>
  );
}
