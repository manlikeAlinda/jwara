"use client";

import Image from "next/image";
import Link from "next/link";
import { Fragment } from "react";

/* ─────────────────── Design Assets ─────────────────── */

// Subtle noise texture for background depth
const FabricTexture = () => (
  <div className="pointer-events-none absolute inset-0 -z-10 opacity-[0.04] mix-blend-multiply">
    <svg className="h-full w-full">
      <filter id="noise">
        <feTurbulence
          type="fractalNoise"
          baseFrequency="0.8"
          numOctaves="4"
          stitchTiles="stitch"
        />
      </filter>
      <rect width="100%" height="100%" filter="url(#noise)" />
    </svg>
  </div>
);

// Geometric Divider (Ndebele / Mud Cloth inspired)
const GeoDivider = () => (
  <div className="flex w-full items-center gap-4 py-8 opacity-20">
    <div className="h-px flex-1 bg-stone-900" />
    <div className="flex gap-1">
      <div className="h-1.5 w-1.5 rotate-45 bg-stone-900" />
      <div className="h-1.5 w-1.5 rotate-45 bg-stone-900" />
      <div className="h-1.5 w-1.5 rotate-45 bg-stone-900" />
    </div>
    <div className="h-px flex-1 bg-stone-900" />
  </div>
);

// Custom "Adinkra-style" Icons
const Icons = {
  Craft: () => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="h-6 w-6">
      <path d="M12 2L2 7L12 12L22 7L12 2Z" />
      <path d="M2 17L12 22L22 17" />
      <path d="M2 12L12 17L22 12" />
    </svg>
  ),
  Materials: () => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="h-6 w-6">
      <circle cx="12" cy="12" r="9" />
      <path d="M12 3V21" />
      <path d="M12 12L20 4" />
      <path d="M12 12L4 20" />
    </svg>
  ),
  Longevity: () => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="h-6 w-6">
      <rect x="3" y="3" width="18" height="18" />
      <rect x="7" y="7" width="10" height="10" />
      <path d="M12 7V17" />
      <path d="M7 12H17" />
    </svg>
  ),
  Trace: () => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="h-6 w-6">
      <path d="M12 22C17.5228 22 22 17.5228 22 12C22 6.47715 17.5228 2 12 2C6.47715 2 2 6.47715 2 12C2 17.5228 6.47715 22 12 22Z" />
      <path d="M2 12H22" />
      <path d="M12 2V22" />
      <path d="M4.92993 4.92993L19.07 19.07" />
      <path d="M19.07 4.92993L4.92993 19.07" />
    </svg>
  ),
  Logistics: () => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="h-6 w-6">
      <path d="M21 16V8H3V16" />
      <path d="M3 12H21" />
      <path d="M7 8V16" />
      <path d="M17 8V16" />
    </svg>
  ),
  Community: () => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="h-6 w-6">
      <circle cx="9" cy="7" r="4" />
      <circle cx="15" cy="7" r="4" />
      <path d="M1 20V18C1 15.7909 2.79086 14 5 14H13" />
      <path d="M11 14H19C21.2091 14 23 15.7909 23 18V20" />
    </svg>
  ),
};

/* ─────────────────── Components ─────────────────── */

function Signature({ name, title }: { name: string; title: string }) {
  return (
    <div className="mt-8 flex items-center gap-4 border-t border-stone-200 pt-6">
      <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full border-2 border-amber-700/20 bg-white text-amber-700 font-serif font-bold italic">
        NJ
      </div>
      <div>
        <div className="font-serif text-lg text-stone-900">{name}</div>
        <div className="text-xs uppercase tracking-widest text-stone-500">{title}</div>
      </div>
    </div>
  );
}

function CodeItem({
  icon: Icon,
  title,
  copy,
  idx,
}: {
  icon: React.ElementType;
  title: string;
  copy: string;
  idx: number;
}) {
  return (
    <div
      className={`
        group relative flex flex-col gap-4 p-8 transition-colors duration-500 hover:bg-stone-100/50
        ${idx % 3 !== 2 ? "lg:border-r lg:border-stone-200" : ""} 
        ${idx < 3 ? "border-b border-stone-200" : ""}
        max-lg:border-b max-lg:border-stone-200 max-lg:last:border-0
      `}
    >
      {/* Floating Number for Indexing (Museum style) */}
      <span className="absolute right-4 top-4 font-mono text-[10px] text-stone-300 group-hover:text-amber-700">
        0{idx + 1}
      </span>

      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-stone-100 text-stone-600 transition-all duration-300 group-hover:bg-amber-700 group-hover:text-white">
        <Icon />
      </div>

      <div>
        <h3 className="mb-2 font-serif text-lg font-medium text-stone-900">
          {title}
        </h3>
        <p className="text-sm leading-relaxed text-stone-600">
          {copy}
        </p>
      </div>
    </div>
  );
}

export default function AboutPage() {
  return (
    <main id="content" className="relative bg-stone-50 text-stone-900 overflow-hidden">
      <FabricTexture />

      {/* ===== HERO: The Foreword ===== */}
      <section className="container-6xl py-16 lg:py-24">
        <div className="grid gap-12 lg:grid-cols-[1fr_1.1fr] lg:gap-20 items-center">

          {/* Image: The "Offset Print" Effect */}
          <div className="relative order-2 lg:order-1">
            <div className="relative z-10 aspect-[4/5] w-full overflow-hidden rounded-sm border-[6px] border-white shadow-xl">
              <Image
                src="/seven.jpg"
                alt="N. Jwara in the Kampala Studio"
                fill
                priority
                sizes="(max-width:768px) 100vw, 50vw"
                className="object-cover grayscale transition-all duration-700 hover:grayscale-0"
              />
            </div>
            {/* Solid geometric block behind image */}
            <div className="absolute -bottom-6 -left-6 z-0 h-full w-full bg-stone-200/80" />
            {/* Accent block */}
            <div className="absolute -right-3 -top-3 z-20 h-16 w-16 bg-amber-700 mix-blend-multiply opacity-80" />
          </div>

          {/* Copy: Editorial Style */}
          <div className="order-1 lg:order-2">
            <div className="mb-6 flex items-center gap-3">
              <span className="h-px w-8 bg-amber-700" />
              <span className="text-xs font-bold uppercase tracking-[0.2em] text-amber-700">
                The Studio
              </span>
            </div>

            <h1 className="font-serif text-5xl lg:text-7xl leading-[0.9] tracking-tight text-stone-900 mb-8">
              A Return to <br />
              <span className="italic text-stone-500">Origin</span>
            </h1>

            <div className="prose prose-stone prose-lg text-stone-600 leading-loose">
              <p>
                Raised between the bustling markets of Kampala and the coastal quiet of Cape Town, Jwara learned pattern-cutting in family shops before cutting her teeth in luxury retail.
              </p>
              <p>
                <strong>Jwara</strong> is her answer to quiet luxury—a philosophy rooted in African craft but engineered for modern life. We reject the ephemeral. We embrace the enduring.
              </p>
              <p>
                We work in small runs with artisan partners across East Africa, prioritising natural fibres, honest construction, and repair over replacement. Each piece is stamped with a batch card—date, workshop, and hands.
              </p>
            </div>

            <Signature name="N. Jwara" title="Founder & Creative Director" />
          </div>
        </div>
      </section>

      {/* ===== VALUES: The House Grid ===== */}
      <section id="values" className="container-6xl py-16 lg:py-24">
        <div className="mb-12 text-center">
          <GeoDivider />
          <h2 className="font-serif text-4xl text-stone-900 mt-8">
            House Codes
          </h2>
          <p className="mt-4 text-stone-500 max-w-2xl mx-auto font-sans text-sm uppercase tracking-widest">
            The principles that guide every stitch
          </p>
        </div>

        {/* The Grid: A "Loom" layout with distinct borders instead of floating cards */}
        <div className="border-t border-l border-r border-stone-200 bg-white shadow-sm rounded-sm overflow-hidden">
          <div className="grid sm:grid-cols-2 lg:grid-cols-3">
            {[
              { icon: Icons.Craft, title: "Craft & Respect", copy: "We work with specialist tailors and weavers across East Africa; pricing is set with our partners, not against them." },
              { icon: Icons.Materials, title: "Material Memory", copy: "Natural fibres first. We up-cycle off-cuts into trims and protective bags so nothing useful goes to waste." },
              { icon: Icons.Longevity, title: "Designed to Last", copy: "Seasonless silhouettes, reinforced stress points, and repair support so pieces live a long, useful life." },
              { icon: Icons.Trace, title: "Full Traceability", copy: "Small batches only. Each garment ships with a batch card—workshop, artisans and date—so provenance is never a mystery." },
              { icon: Icons.Logistics, title: "Low Footprint", copy: "Right-sized boxes, paper tapes, plastic-free cushioning and consolidated routes reduce footprint without theatrics." },
              { icon: Icons.Community, title: "The Collective", copy: "A portion of sales funds apprenticeships for young tailors and weavers in Kampala and beyond." },
            ].map((item, i) => (
              <CodeItem key={i} {...item} idx={i} />
            ))}
          </div>
        </div>
      </section>

      {/* ===== CTA: The Manifesto Block ===== */}
      <section className="container-6xl pb-16 lg:pb-24">
        <div className="relative overflow-hidden rounded-sm bg-stone-900 px-8 py-16 text-center text-stone-50 shadow-2xl lg:px-16 lg:py-20">
          {/* Background Pattern in Dark Mode */}
          <div className="absolute inset-0 opacity-10">
            <svg width="100%" height="100%">
              <pattern id="kente-dark" x="0" y="0" width="40" height="40" patternUnits="userSpaceOnUse">
                <path d="M0 0L20 20M20 0L0 20" stroke="currentColor" strokeWidth="1" />
              </pattern>
              <rect width="100%" height="100%" fill="url(#kente-dark)" />
            </svg>
          </div>

          <div className="relative z-10 mx-auto max-w-2xl">
            <span className="mb-4 block text-xs font-bold uppercase tracking-[0.3em] text-amber-600">
              The Inner Circle
            </span>
            <h2 className="mb-6 font-serif text-3xl lg:text-4xl">
              Join the list for early access drops
            </h2>
            <p className="mb-10 text-stone-400">
              Members hear first and shop limited runs. No spam, just craft.
            </p>

            <form
              className="mx-auto flex max-w-md flex-col gap-4 sm:flex-row"
              onSubmit={(e) => {
                e.preventDefault();
                alert("Subscribed");
              }}
            >
              <input
                type="email"
                required
                placeholder="Enter your email"
                className="w-full flex-1 border-b border-stone-600 bg-transparent px-0 py-3 text-white placeholder-stone-600 focus:border-amber-600 focus:outline-none"
              />
              <button
                type="submit"
                className="group flex items-center justify-center gap-2 whitespace-nowrap bg-white px-8 py-3 text-xs font-bold uppercase tracking-widest text-stone-900 transition-transform hover:bg-amber-50"
              >
                Subscribe
                <span className="transition-transform group-hover:translate-x-1">→</span>
              </button>
            </form>
          </div>
        </div>
      </section>
    </main>
  );
}