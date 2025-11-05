"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

/** Local images in /public (optimised by Next Image) */
const HERO_IMAGES = ["/for.jpg", "/too.jpg", "/wan.jpg", "/tree.jpg"] as const;

function useAutoplay(
  enabled: boolean,
  total: number,
  setIdx: (fn: (n: number) => number) => void
) {
  useEffect(() => {
    if (!enabled) return;
    const id = setInterval(() => setIdx((i) => (i + 1) % total), 6000);
    const onVis = () =>
      document.visibilityState === "hidden" && clearInterval(id);
    document.addEventListener("visibilitychange", onVis);
    return () => {
      clearInterval(id);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [enabled, total, setIdx]);
}

export default function Hero() {
  const [idx, setIdx] = useState(0);
  const [paused, setPaused] = useState(false);

  const total = HERO_IMAGES.length;
  const clamp = useCallback((i: number) => (i + total) % total, [total]);
  const go = useCallback((i: number) => setIdx(clamp(i)), [clamp]);

  // Keyboard navigation
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowDown" || e.key === "ArrowRight") go(idx + 1);
      if (e.key === "ArrowUp" || e.key === "ArrowLeft") go(idx - 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [idx, go]);

  // Autoplay (pause on hover & when tab is hidden)
  useAutoplay(!paused, total, setIdx);

  // Per-image focal points to avoid head crops
  const POS = ["50% 18%", "50% 22%", "50% 20%", "50% 24%"] as const;

  return (
    <section
      className="container-6xl relative grid grid-cols-1 gap-8 px-0 py-10 md:grid-cols-[80px_minmax(0,1fr)_460px]"
      role="region"
      aria-label="Hero"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      {/* LEFT: Number rail (vertically centered relative to content) */}
      <aside className="hidden md:flex hero-aside md:order-first md:items-center">
        <div
          className="rail-nums"
          role="tablist"
          aria-orientation="vertical"
          aria-label="Slides"
        >
          <span className="rail-line" aria-hidden="true" />
          {HERO_IMAGES.map((_, i) => (
            <button
              key={i}
              className="rail-num"
              role="tab"
              aria-selected={i === idx}
              data-active={i === idx}
              onClick={() => go(i)}
            >
              {i + 1}
            </button>
          ))}
          <span className="rail-line" aria-hidden="true" />
        </div>
      </aside>

      {/* CENTER: Framed image with crossfade + Ken Burns and gold tag */}
      <div className="photo-frame md:min-h-[560px]">
        <div className="photo-mat hero-stage" style={{ aspectRatio: "4 / 5" }}>
          {HERO_IMAGES.map((src, i) => (
            <div key={src} className="hero-slide" data-active={i === idx}>
              <Image
                src={src}
                alt="Editorial fashion portrait featuring African luxe textures"
                fill
                priority={i === idx}
                sizes="(min-width: 1024px) 52vw, (min-width: 768px) 62vw, 100vw"
                className="object-cover hero-img-zoom hero-vignette"
                style={{ objectPosition: POS[i] ?? "50% 22%" }}
              />
            </div>
          ))}
        </div>

        {/* Gold step index overlapping into the white gutter */}
        <div aria-hidden className="hero-step hero-step--gold">
          {String(idx + 1).padStart(2, "0")}
        </div>
      </div>

      {/* RIGHT: Copy (vertically centered) */}
      <div className="hero-content md:min-h-[560px] md:flex md:flex-col md:justify-center px-4 md:px-0 md:pl-6">
        <p className="hero-eyebrow">African Centered Designs</p>

        {/* Force re-animate title/paragraph on index change using key */}
        <h1
          key={`t-${idx}`}
          className="mt-2 font-serif text-[var(--fs-display)] leading-[var(--lh-tight)] fade-up-in"
        >
          Look Good
          <br />
          Feel Good
        </h1>
        <div className="hero-underline mt-3" aria-hidden="true" />
        <p
          key={`p-${idx}`}
          className="mt-5 max-w-prose text-gray-700 fade-up-in"
        >
          Step into confidence with Jwara Fashions Uganda. Discover chic office
          wear, bold casual styles, and timeless vintage pieces — crafted to
          make every moment unforgettable.
        </p>

        <div className="mt-6 flex flex-wrap gap-3">
          <Link className="btn btn--ghost hover:bg-gray-100" href="/shop">
            Shop With Us
          </Link>
        </div>

        {/* soft watermark for depth on lg+ */}
        <div className="wm wm--xl wm--br wm--fade hidden lg:block">Jwara</div>
      </div>
    </section>
  );
}
