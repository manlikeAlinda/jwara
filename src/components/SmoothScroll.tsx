// src/components/SmoothScroll.tsx
"use client";

import { useEffect } from "react";

type Props = {
  headerSelector?: string;   // defaults to .site-header
  duration?: number;         // ms
  easing?: "linear" | "easeOutQuad" | "easeInOutCubic";
  offsetExtra?: number;      // px
};

const EASING = {
  linear: (t: number) => t,
  easeOutQuad: (t: number) => t * (2 - t),
  easeInOutCubic: (t: number) =>
    t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2,
};

type DocumentWithFonts = Document & {
  fonts?: { ready?: Promise<unknown> };
};

export default function SmoothScroll({
  headerSelector = ".site-header",
  duration = 550,
  easing = "easeInOutCubic",
  offsetExtra = 8,
}: Props) {
  useEffect(() => {
    const docEl = document.documentElement;
    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    // ---- Measure sticky header & set CSS var for scroll-margin-top ----
    const header = document.querySelector<HTMLElement>(headerSelector) || null;

    const setOffsetVar = () => {
      const h = header ? Math.round(header.getBoundingClientRect().height) : 0;
      const offset = h + offsetExtra;
      docEl.style.setProperty("--scroll-offset", `${offset}px`);
      return offset;
    };

    setOffsetVar();

    // Keep offset fresh on resize / header resize / font load
    let ro: ResizeObserver | undefined;
    if (header && "ResizeObserver" in window) {
      ro = new ResizeObserver(() => setOffsetVar());
      ro.observe(header);
    }
    const onResize = () => setOffsetVar();
    window.addEventListener("resize", onResize, { passive: true });

    (document as DocumentWithFonts).fonts?.ready?.then?.(() => setOffsetVar());

    // ---- JS animator (offset-aware, adjustable easing/speed) ----
    const smoothScrollTo = (targetY: number, ms: number, curve: typeof easing) => {
      const startY = window.pageYOffset;
      const distance = targetY - startY;
      const ease = EASING[curve] || EASING.easeInOutCubic;
      let startTime: number | null = null;

      const step = (ts: number) => {
        if (startTime === null) startTime = ts;
        const t = Math.min(1, (ts - startTime) / ms);
        const eased = ease(t);
        window.scrollTo(0, Math.round(startY + distance * eased));
        if (t < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    };

    const getScrollTopFor = (el: HTMLElement) => {
      const rect = el.getBoundingClientRect();
      const current = window.pageYOffset;
      const offset = setOffsetVar();
      return Math.max(0, current + rect.top - offset);
    };

    const isInPageAnchor = (a: HTMLAnchorElement) => {
      try {
        const url = new URL(a.href, location.href);
        return url.pathname === location.pathname && url.hash.length > 1;
      } catch {
        return false;
      }
    };

    const focusAfterScroll = (el: HTMLElement) => {
      const prevTab = el.getAttribute("tabindex");
      el.setAttribute("tabindex", "-1");
      el.focus({ preventScroll: true });
      if (prevTab !== null) el.setAttribute("tabindex", prevTab);
      else el.removeAttribute("tabindex");
    };

    // Typed as EventListener so we can add/remove without casting
    const handleAnchorClick: EventListener = (event) => {
      const e = event as MouseEvent;
      const a = (e.target as HTMLElement | null)?.closest("a[href*='#']") as HTMLAnchorElement | null;
      if (!a || !isInPageAnchor(a)) return;

      const id = a.hash.slice(1);
      const target = document.getElementById(id);
      if (!target) return;

      if (prefersReduced) return; // let browser jump

      e.preventDefault();

      const top = getScrollTopFor(target);
      // Use JS for precise offset & easing across all browsers
      smoothScrollTo(top, duration, easing);
      history.pushState(null, "", `#${id}`);
      window.setTimeout(() => focusAfterScroll(target), duration + 20);
    };

    document.addEventListener("click", handleAnchorClick, { passive: false });

    // Scroll correctly on load when URL has a hash
    const onLoadHash = () => {
      if (prefersReduced) return;
      if (location.hash.length > 1) {
        const target = document.getElementById(location.hash.slice(1));
        if (!target) return;
        const top = getScrollTopFor(target);
        setTimeout(() => {
          smoothScrollTo(top, duration, easing);
          setTimeout(() => focusAfterScroll(target), duration + 20);
        }, 50);
      }
    };
    window.addEventListener("load", onLoadHash, { once: true });

    // Optional: reveal-on-scroll (progressive enhancement)
    let io: IntersectionObserver | undefined;
    if ("IntersectionObserver" in window) {
      io = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (entry.isIntersecting) {
              entry.target.classList.add("is-visible");
              io!.unobserve(entry.target);
            }
          }
        },
        { rootMargin: "0px 0px -10% 0px", threshold: 0.05 }
      );
      document.querySelectorAll<HTMLElement>(".reveal").forEach((el) => io!.observe(el));
    }

    // Cleanup
    return () => {
      document.removeEventListener("click", handleAnchorClick);
      window.removeEventListener("resize", onResize);
      if (ro) ro.disconnect();
      if (io) io.disconnect();
    };
  }, [headerSelector, duration, easing, offsetExtra]);

  return null;
}
