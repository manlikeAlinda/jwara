// src/components/home/ProductsSection.tsx
"use client";

import { useCallback, useMemo, useState } from "react";
import ProductCard from "@/components/ProductCard";
import type { Product as CardProduct } from "@/lib/products";

/* ============================================================================
   Design Elements (Inline SVGs for Atomic Afro-Futurism)
   ========================================================================== */

/**
 * A distinct divider inspired by Ndebele geometric art.
 * Used to separate the header from the filters visually.
 */

/**
 * The "Diamond" marker for active categories, referencing textile nodes.
 */
const ActiveMarker = () => (
  <span className="absolute -bottom-2 left-1/2 -translate-x-1/2 text-amber-700 transition-transform duration-300 animate-fade-in">
    <svg width="8" height="8" viewBox="0 0 8 8" fill="currentColor">
      <path d="M4 0L8 4L4 8L0 4L4 0Z" />
    </svg>
  </span>
);

/* ============================================================================
   Type Definitions
   ========================================================================== */

type CategoryMeta = {
  slug: string;
  name: string;
  count: number;
};

type Cat = "all" | string;

/* ============================================================================
   Constants & Helpers
   ========================================================================== */

const MAX_VISIBLE_CATEGORIES = 8;

function slugToLabel(slug: string): string {
  if (!slug) return "";
  return slug.charAt(0).toUpperCase() + slug.slice(1).replace(/-/g, " ");
}

/* ============================================================================
   Props
   ========================================================================== */

type ProductsSectionProps = {
  initialItems: CardProduct[];
};

/* ============================================================================
   Component
   ========================================================================== */

export default function ProductsSection({ initialItems }: ProductsSectionProps) {
  const [cat, setCat] = useState<Cat>("all");
  const [loading, setLoading] = useState(false);

  const items = initialItems;

  // Compute canonical category metadata
  const categoryMeta: CategoryMeta[] = useMemo(() => {
    const categoryMap: Record<string, { name: string; count: number }> = {};

    for (const product of items) {
      const slug = product.cats?.[0];
      if (!slug) continue;

      const name = slugToLabel(slug);
      if (!categoryMap[slug]) categoryMap[slug] = { name, count: 0 };
      categoryMap[slug].count += 1;
    }

    return Object.entries(categoryMap)
      .map(([slug, { name, count }]) => ({ slug, name, count }))
      .sort((a, b) =>
        b.count !== a.count ? b.count - a.count : a.name.localeCompare(b.name)
      );
  }, [items]);

  const visibleCategories = useMemo(
    () => categoryMeta.slice(0, MAX_VISIBLE_CATEGORIES),
    [categoryMeta]
  );

  const filteredItems = useMemo(
    () => (cat === "all" ? items : items.filter((p) => p.cats?.includes(cat))),
    [items, cat]
  );

  const tally = useMemo(() => {
    const counts: Record<string, number> = { all: items.length };
    for (const c of categoryMeta) counts[c.slug] = c.count;
    return counts;
  }, [items.length, categoryMeta]);

  const loadMore = useCallback(() => {
    setLoading(true);
    setTimeout(() => setLoading(false), 800);
  }, []);

  return (
    <section
      id="shop"
      className="relative bg-stone-50 text-stone-900 py-16 lg:py-24"
      aria-labelledby="shop-title"
    >
      <div className="container-6xl px-4 md:px-8">
        
        {/* HEADER: Editorial Style */}
        <header className="mb-12 md:mb-16 text-center md:text-left">
          <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4">
            <div>
              <span className="block text-xs font-bold uppercase tracking-[0.25em] text-amber-700 mb-2">
                Our Catalog
              </span>
              <h2
                id="shop-title"
                className="font-serif text-4xl md:text-5xl lg:text-6xl text-stone-900 tracking-tight"
              >
                The Collection
              </h2>
            </div>
            
            <p className="max-w-md text-stone-500 text-sm md:text-base leading-relaxed border-l-2 border-stone-200 pl-4 italic font-serif">
              Statement pieces, crafted for confidence. From the loom to your wardrobe.
              <span className="block not-italic font-sans text-xs font-bold uppercase tracking-widest mt-2 text-stone-400">
                {filteredItems.length} Pieces Curated
              </span>
            </p>
          </div>
        </header>

        {/* CATEGORY RAIL: The "Loom" Interface */}
        <div className="sticky top-0 z-10 -mx-4 mb-12 overflow-x-auto bg-stone-50/95 px-4 py-4 backdrop-blur-sm md:static md:mx-0 md:bg-transparent md:p-0 md:overflow-visible scrollbar-hide">
          <div
            role="radiogroup"
            aria-label="Filter by category"
            className="flex min-w-max items-center gap-8 border-b border-stone-200 pb-1"
          >
            <button
              role="radio"
              aria-checked={cat === "all"}
              onClick={() => setCat("all")}
              className={`group relative pb-3 text-sm font-medium uppercase tracking-widest transition-colors duration-300
                ${cat === "all" ? "text-stone-900" : "text-stone-400 hover:text-stone-600"}`}
            >
              <span className="relative z-10">All Items</span>
              <sup className="ml-1 text-[0.65rem] font-bold text-stone-300 group-hover:text-stone-500 transition-colors">
                {tally.all ?? 0}
              </sup>
              {cat === "all" && <ActiveMarker />}
            </button>

            {visibleCategories.map(({ slug, name }) => {
              const selected = slug === cat;
              return (
                <button
                  key={slug}
                  role="radio"
                  aria-checked={selected}
                  onClick={() => setCat(slug)}
                  className={`group relative pb-3 text-sm font-medium uppercase tracking-widest transition-colors duration-300
                    ${selected ? "text-stone-900" : "text-stone-400 hover:text-stone-600"}`}
                >
                  <span className="relative z-10">{name}</span>
                  <sup className="ml-1 text-[0.65rem] font-bold text-stone-300 group-hover:text-stone-500 transition-colors">
                    {tally[slug] ?? 0}
                  </sup>
                  {selected && <ActiveMarker />}
                </button>
              );
            })}
            
            {/* Decorative trailing line to suggest continuation */}
            <div className="flex-grow h-px bg-stone-100" />
          </div>
        </div>

        {/* PRODUCT GRID: Museum Spacing */}
        <ul
          className="grid grid-cols-1 gap-y-12 gap-x-6 sm:grid-cols-2 lg:grid-cols-3 xl:gap-x-10"
          aria-live="polite"
          aria-busy={loading}
        >
          {filteredItems.map((product, i) => (
            <li key={product.id} className="group fade-in-up">
              <ProductCard product={product} priorityImage={i === 0} />
            </li>
          ))}

          {!loading && filteredItems.length === 0 && (
            <li className="col-span-full py-20 text-center">
              <div className="inline-block rounded-full border border-dashed border-stone-300 p-12">
                <p className="font-serif text-xl text-stone-400 italic">
                  Our artisans are still curating this collection.
                </p>
                <button 
                  onClick={() => setCat('all')}
                  className="mt-4 text-xs font-bold uppercase tracking-widest text-amber-700 hover:underline"
                >
                  View all items
                </button>
              </div>
            </li>
          )}
        </ul>

        {/* LOAD MORE: The "Clay Stamp" Button */}
        <div className="mt-20 flex justify-center">
          <button
            type="button"
            className="group relative inline-flex items-center justify-center overflow-hidden rounded-sm bg-stone-900 px-10 py-4 text-stone-50 transition-all duration-300 hover:bg-amber-700 hover:shadow-lg disabled:opacity-50 disabled:hover:bg-stone-900"
            aria-label="Load more products"
            onClick={loadMore}
            disabled={loading}
          >
            {/* Button Texture Overlay */}
            <span className="absolute inset-0 bg-[url('/noise.png')] opacity-10" />
            
            <span className="relative z-10 flex items-center gap-3 text-xs font-bold uppercase tracking-[0.2em]">
              {loading ? (
                <>
                  <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                  </svg>
                  Gathering...
                </>
              ) : (
                <>
                  Explore More
                  <svg width="12" height="12" viewBox="0 0 12 12" fill="none" xmlns="http://www.w3.org/2000/svg" className="transition-transform duration-300 group-hover:translate-y-1">
                     <path d="M6 1L6 11M6 11L1 6M6 11L11 6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="square"/>
                  </svg>
                </>
              )}
            </span>
          </button>
        </div>
        
      </div>
    </section>
  );
}