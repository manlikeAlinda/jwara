"use client";
import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

/* -------------------------------------------------------------------------- */
/* ASSET CONFIG                                */
/* -------------------------------------------------------------------------- */

const HERO_IMAGES = ["/for.jpg", "/too.jpg", "/wan.jpg", "/tree.jpg"] as const;
/* Adjusted styling for different focal points in portraits */
const POS = ["50% 18%", "50% 22%", "50% 20%", "50% 24%"] as const;

const METRICS = [
  { label: "Artisans", value: "5+" }, // Changed 'Designers' to 'Artisans' for cultural alignment
  { label: "Patrons", value: "105+" }, // Changed 'Clients' to 'Patrons'
  { label: "Silhouettes", value: "212+" }, // Changed 'Masterpieces' to 'Silhouettes'
  { label: "Galas", value: "12+" },
] as const;

/* -------------------------------------------------------------------------- */
/* SUB-COMPONENTS                                  */
/* -------------------------------------------------------------------------- */

/**
 * Bogolan-inspired geometric background pattern
 * Renders subtle triangles/chevrons in a muted color
 */
const AfroGeoPattern = () => (
  <svg
    className="absolute top-0 right-0 -z-10 h-[800px] w-[800px] opacity-[0.03] pointer-events-none"
    viewBox="0 0 400 400"
    xmlns="http://www.w3.org/2000/svg"
  >
    <defs>
      <pattern
        id="bogolan"
        x="0"
        y="0"
        width="40"
        height="40"
        patternUnits="userSpaceOnUse"
      >
        <path
          d="M0 40L20 0L40 40H0Z"
          fill="currentColor"
          className="text-stone-900"
        />
      </pattern>
    </defs>
    <rect width="100%" height="100%" fill="url(#bogolan)" />
  </svg>
);

/* -------------------------------------------------------------------------- */
/* HOOKS                                        */
/* -------------------------------------------------------------------------- */

function useAutoplay(
  enabled: boolean,
  total: number,
  setIdx: (fn: (n: number) => number) => void
) {
  useEffect(() => {
    if (!enabled || total <= 1) return;
    const id = setInterval(
      () => setIdx((i) => (i + 1) % total),
      6000 // 6s per frame
    );
    const onVis = () => {
      if (document.visibilityState === "hidden") clearInterval(id);
    };
    document.addEventListener("visibilitychange", onVis);
    return () => {
      clearInterval(id);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [enabled, total, setIdx]);
}

/* -------------------------------------------------------------------------- */
/* MAIN COMPONENT                                  */
/* -------------------------------------------------------------------------- */

export default function AfricanLuxeHero() {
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

  useAutoplay(!paused, total, setIdx);

  return (
    // Main Wrapper: Stone-50 provides a "Raw Cotton/Paper" feel, warmer than pure white
    <main className="relative w-full overflow-hidden bg-stone-50 text-stone-900">
      <AfroGeoPattern />

      {/* HERO SECTION */}
      <section
        className="container-6xl relative grid grid-cols-1 gap-8 px-4 py-12
                   md:grid-cols-[80px_minmax(0,1fr)_380px] 
                   lg:grid-cols-[100px_minmax(0,1fr)_480px] 
                   xl:grid-cols-[120px_minmax(0,1fr)_560px]"
        role="region"
        aria-label="Hero showcase"
        onMouseEnter={() => setPaused(true)}
        onMouseLeave={() => setPaused(false)}
      >
        {/* 1. NAVIGATION RAIL (Left) 
            Esthetics: Minimalist totem. Replaces standard dots with geometric dashes.
        */}
        <aside className="hidden md:flex flex-col items-center justify-center h-full">
          <div
            className="flex flex-col items-center gap-6"
            role="tablist"
            aria-orientation="vertical"
          >
            {/* Decorative Top Line */}
            <span className="h-12 w-px bg-gradient-to-b from-stone-200 to-stone-400" />

            {HERO_IMAGES.map((_, i) => {
              const active = i === idx;
              return (
                <button
                  key={i}
                  type="button"
                  onClick={() => go(i)}
                  className="group relative flex items-center justify-center py-2"
                  role="tab"
                  aria-selected={active}
                  aria-label={`View look ${i + 1}`}
                >
                  {/* Label number floating left of the rail */}
                  <span
                    className={`absolute right-full mr-4 font-serif text-xs transition-all duration-500 ${active
                        ? "opacity-100 -translate-x-0 text-amber-700"
                        : "opacity-0 translate-x-2"
                      }`}
                  >
                    0{i + 1}
                  </span>

                  {/* The Marker: A Rhombus/Diamond shape common in African textiles */}
                  <div
                    className={`h-3 w-3 rotate-45 transition-all duration-500 border border-stone-400 
                    ${active
                        ? "bg-amber-700 border-amber-700 scale-125"
                        : "bg-transparent group-hover:border-amber-700"
                      }`}
                  />
                </button>
              );
            })}

            {/* Decorative Bottom Line */}
            <span className="h-12 w-px bg-gradient-to-t from-stone-200 to-stone-400" />
          </div>
        </aside>

        {/* 2. IMAGE STAGE (Center)
            Esthetics: Double-matted frame effect. Not just rounded, but "framed".
        */}
        <div className="relative flex flex-col justify-center">
          {/* The Outer Frame Border - reminiscent of tiered architecture */}
          <div className="relative z-10 overflow-hidden rounded-t-[100px] rounded-b-none md:rounded-none 
                          border-[8px] border-double border-stone-200/60 shadow-2xl 
                          md:min-h-[500px] lg:min-h-[600px] bg-stone-200">

            <div className="relative h-full w-full aspect-[4/5] md:aspect-auto">
              {HERO_IMAGES.map((src, i) => (
                <div
                  key={src}
                  className="absolute inset-0 transition-opacity duration-1000 ease-in-out"
                  style={{
                    opacity: i === idx ? 1 : 0,
                    zIndex: i === idx ? 10 : 0,
                  }}
                >
                  <Image
                    src={src}
                    alt="Jwara Fashion Collection"
                    fill
                    priority={i === 0}
                    sizes="(min-width: 1024px) 50vw, 100vw"
                    className="object-cover scale-105 duration-[10s] ease-linear"
                    style={{
                      objectPosition: POS[i] ?? "50% 20%",
                      transform: i === idx && !paused ? "scale(1.1)" : "scale(1.0)",
                    }}
                  />
                  {/* Vignette overlay for mood */}
                  <div className="absolute inset-0 bg-gradient-to-t from-stone-900/40 via-transparent to-transparent" />
                </div>
              ))}
            </div>

            {/* Floating Badge - "The Tag" */}
            <div className="absolute bottom-0 left-0 z-20 bg-stone-50 p-4 pr-6 rounded-tr-3xl shadow-[4px_-4px_20px_rgba(0,0,0,0.05)]">
              <span className="block text-[10px] uppercase tracking-widest text-stone-400 mb-1">
                Collection
              </span>
              <span className="font-serif text-2xl text-amber-700">
                Vol. {String(idx + 1).padStart(2, "0")}
              </span>
            </div>
          </div>
        </div>

        {/* 3. TYPOGRAPHY & CONTENT (Right)
            Esthetics: High editorial. 
        */}
        <div className="relative flex flex-col justify-center px-2 md:pl-8 lg:pl-12">

          {/* Decorative geometric divider */}
          <div className="mb-8 hidden md:block">
            <div className="flex gap-1">
              <div className="h-2 w-2 bg-amber-700" />
              <div className="h-2 w-2 bg-stone-300" />
              <div className="h-2 w-2 bg-stone-200" />
            </div>
          </div>

          {/* Eyebrow */}
          <p className="mb-4 inline-flex items-center gap-3 text-xs font-bold uppercase tracking-[0.25em] text-amber-700">
            <span className="h-px w-8 bg-amber-700" />
            Pan-African Luxury
          </p>

          {/* Headline - Serif Display */}
          <h1 className="font-serif text-5xl xs:text-6xl lg:text-7xl leading-[0.95] tracking-tight text-stone-900">
            <span className="block overflow-hidden">
              <span className="block animate-fade-in-up delay-100">
                Heritage
              </span>
            </span>
            <span className="block overflow-hidden text-stone-400">
              <span className="block animate-fade-in-up delay-200">
                Reimagined
              </span>
            </span>
          </h1>

          {/* Body */}
          <p className="mt-6 max-w-md text-lg leading-relaxed text-stone-600">
            Jwara Fashions fuses ancient textile traditions with contemporary
            silhouettes. Designed in Kampala, worn by the world.
          </p>

          {/* CTA Button - "The Clay Button" */}
          <div className="mt-8 flex items-center gap-6">
            <Link
              href="/shop"
              className="group relative inline-flex items-center gap-3 overflow-hidden rounded-sm bg-stone-900 px-8 py-4 text-stone-50 transition-all hover:bg-amber-700"
            >
              <span className="relative z-10 text-sm font-bold uppercase tracking-widest">
                Explore Studio
              </span>
              {/* Arrow Icon */}
              <svg
                className="relative z-10 h-4 w-4 transition-transform duration-300 group-hover:translate-x-1"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="square"
                  strokeLinejoin="miter"
                  strokeWidth="1.5"
                  d="M17.25 8.25L21 12m0 0l-3.75 3.75M21 12H3"
                />
              </svg>
            </Link>
          </div>
        </div>
      </section>

      {/* METRICS STRIP 
          Esthetics: Textured paper strip, clean typography. 
      */}
      <section className="border-t border-stone-200 bg-stone-100/50 backdrop-blur-sm">
        <div className="container-6xl grid grid-cols-2 md:grid-cols-4 divide-x divide-stone-200/50 border-b border-stone-200">
          {METRICS.map((item) => (
            <div
              key={item.label}
              className="group flex flex-col items-center justify-center py-10 transition-colors hover:bg-stone-50"
            >
              <span className="font-serif text-3xl md:text-4xl text-stone-900 group-hover:text-amber-700 transition-colors">
                {item.value}
              </span>
              <span className="mt-2 text-[10px] uppercase tracking-[0.2em] text-stone-500">
                {item.label}
              </span>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}