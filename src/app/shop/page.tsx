// ===== src/app/shop/page.tsx =====

import type { Metadata } from "next";
import FilterSidebar from "@/components/FilterSidebar";
import SortSelect from "@/components/SortSelect";
import SelectedChips from "@/components/SelectedChips";
import ProductCard from "@/components/ProductCard";
import type { Product as CardProduct } from "@/lib/products";

/* -----------------------------
   Design Assets (Local)
----------------------------- */

// A subtle grain texture to give the page a "paper" feel
const GrainOverlay = () => (
  <div className="pointer-events-none fixed inset-0 z-50 h-full w-full opacity-[0.03] mix-blend-multiply">
    <svg className="h-full w-full">
      <filter id="noiseFilter">
        <feTurbulence type="fractalNoise" baseFrequency="0.8" numOctaves="3" stitchTiles="stitch" />
      </filter>
      <rect width="100%" height="100%" filter="url(#noiseFilter)" />
    </svg>
  </div>
);

// "The Comb" Divider - Based on Adinkra geometry
const CombDivider = () => (
  <div className="flex w-full items-end gap-1 opacity-20 py-6" aria-hidden="true">
    <div className="h-px w-full bg-stone-900" />
    <div className="h-3 w-px bg-stone-900" />
    <div className="h-3 w-px bg-stone-900" />
    <div className="h-3 w-px bg-stone-900" />
    <div className="h-px w-full bg-stone-900" />
  </div>
);

/* -----------------------------
   Types for API → UI mapping
----------------------------- */

type Search = Record<string, string | string[] | undefined>;

type ApiProduct = {
  id: string;
  title: string;
  priceUgx: number;
  heroImage: string | null;
  isFeatured: boolean;
  categorySlug: string | null;
  categoryName: string | null;
  tagSlugs: string[];
};

type ApiResponse = {
  items: ApiProduct[];
};

type CategoryMeta = {
  slug: string;
  name: string;
  count: number;
};

export const metadata: Metadata = {
  title: "The Archive | Jwara",
  description:
    "Explore the Jwara collection — statement pieces, crafted for confidence.",
};

/* -----------------------------
   Helpers
----------------------------- */

function formatPriceUgx(amount: number): string {
  return `UGX ${amount.toLocaleString("en-UG", {
    maximumFractionDigits: 0,
  })}`;
}

function normalizeCatParam(catParam: string | string[] | undefined): string[] {
  if (!catParam) return [];
  const arr = Array.isArray(catParam) ? catParam : [catParam];
  return arr.map((c) => c.trim()).filter((c): c is string => c.length > 0);
}

function buildCategoryMeta(items: ApiProduct[]): CategoryMeta[] {
  const map: Record<string, { name: string; count: number }> = {};

  for (const p of items) {
    if (!p.categorySlug) continue;

    const slug = p.categorySlug;
    const name =
      p.categoryName && p.categoryName.trim().length > 0
        ? p.categoryName.trim()
        : slug;

    if (!map[slug]) {
      map[slug] = { name, count: 0 };
    }
    map[slug].count += 1;
  }

  return Object.entries(map)
    .map(([slug, { name, count }]) => ({ slug, name, count }))
    .sort((a, b) => {
      if (b.count !== a.count) return b.count - a.count;
      return a.name.localeCompare(b.name);
    });
}

function applyFilters(
  items: ApiProduct[],
  q: string,
  cats: string[],
  prime: boolean,
  min?: number,
  max?: number
): ApiProduct[] {
  const qn = q.trim().toLowerCase();

  return items.filter((p) => {
    if (qn && !p.title.toLowerCase().includes(qn)) return false;
    if (cats.length > 0) {
      const slug = p.categorySlug ?? "";
      if (!slug || !cats.includes(slug)) return false;
    }
    if (prime && !p.isFeatured) return false;
    const price = p.priceUgx;
    if (min !== undefined && price < min) return false;
    if (max !== undefined && price > max) return false;
    return true;
  });
}

function applySort(items: ApiProduct[], sort?: string): ApiProduct[] {
  const list = [...items];
  switch (sort) {
    case "price-asc":
      return list.sort((a, b) => a.priceUgx - b.priceUgx);
    case "price-desc":
      return list.sort((a, b) => b.priceUgx - a.priceUgx);
    case "newest":
      return list;
    default:
      return list;
  }
}

function mapToCardProduct(p: ApiProduct): CardProduct {
  const priceText = formatPriceUgx(p.priceUgx);
  const cats: string[] = [
    ...(p.categorySlug ? [p.categorySlug] : []),
    ...p.tagSlugs,
  ];

  return {
    id: p.id,
    title: p.title,
    price: priceText,
    img: p.heroImage ?? "/placeholder-product.jpg",
    cats: cats as CardProduct["cats"],
    prime: p.isFeatured,
    stats: undefined,
    byline: p.categoryName ?? undefined,
  };
}

/* -----------------------------
   Page Component
----------------------------- */

export default async function ShopPage({
  searchParams,
}: {
  searchParams: Promise<Search>;
}) {
  const initial = await searchParams;

  // Filter Config
  const q = (initial.q as string | undefined)?.toLowerCase() ?? "";
  const cats = normalizeCatParam(initial.cat as string | string[] | undefined);
  const prime = initial.prime === "1";
  const min = initial.min ? Number(initial.min) : undefined;
  const max = initial.max ? Number(initial.max) : undefined;
  const sort = (initial.sort as string | undefined) ?? "";

  // Data Fetching
  const baseUrl = process.env.NEXTAUTH_URL;
  if (!baseUrl) throw new Error("NEXTAUTH_URL is not set.");

  const res = await fetch(
    new URL("/api/storefront/products", baseUrl).toString(),
    { cache: "no-store" }
  );

  if (!res.ok) throw new Error(`Failed to load products (status ${res.status})`);

  const json: ApiResponse = await res.json();
  const allApi = json.items;
  const categoryMeta = buildCategoryMeta(allApi);

  const filteredUnsorted = applyFilters(allApi, q, cats, prime, min, max);
  const filteredApi = applySort(filteredUnsorted, sort);
  const filteredCards: CardProduct[] = filteredApi.map(mapToCardProduct);

  const activeFilterCount =
    (q ? 1 : 0) +
    (cats.length ? 1 : 0) +
    (prime ? 1 : 0) +
    (min !== undefined || max !== undefined ? 1 : 0);

  return (
    <main className="relative min-h-screen bg-stone-50 text-stone-900">
      <GrainOverlay />
      
      {/* Top Accent Bar */}
      <div className="h-1.5 w-full bg-gradient-to-r from-stone-50 to-stone-50 opacity-80" />

      <section className="container-6xl py-12 relative z-10">
        {/* 1. Editorial Header */}
        <header className="mb-10">
          <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4">
            <div className="max-w-2xl">
              <span className="block text-xs font-bold uppercase tracking-[0.25em] text-amber-700 mb-3">
                The Collection
              </span>
            </div>
            
            {/* Metadata Badge - "Stamp" style */}
            <div className="hidden md:flex flex-col items-end border-l-2 border-stone-200 pl-6">
              <span className="text-4xl font-serif font-light text-stone-900">
                {String(filteredCards.length).padStart(2, '0')}
              </span>
              <span className="text-[10px] font-bold uppercase tracking-widest text-stone-400">
                Pieces Found
              </span>
            </div>
          </div>
          
          <CombDivider />
        </header>

        <div className="grid grid-cols-1 items-start gap-10 lg:gap-12 md:grid-cols-[260px_1fr]">
          {/* 2. Sidebar: The "Index Rail" */}
          <aside className="self-start md:sticky md:top-24 border-r border-stone-200 pr-6 hidden md:block">
            <div className="mb-6 flex items-center gap-2">
              <div className="h-1.5 w-1.5 bg-amber-700 rounded-full" />
              <h3 className="text-xs font-bold uppercase tracking-widest text-stone-500">
                Filter Index
              </h3>
            </div>
            <FilterSidebar
              categories={categoryMeta}
              initial={initial}
              activeCount={activeFilterCount}
            />
            {/* Decorative bottom for sidebar */}
            <div className="mt-12 h-px w-12 bg-stone-300" />
          </aside>

          {/* Mobile Filter Trigger (Placeholder for logic inside FilterSidebar if responsive) */}
          <div className="md:hidden">
             <FilterSidebar
              categories={categoryMeta}
              initial={initial}
              activeCount={activeFilterCount}
            />
          </div>

          {/* 3. Results Area */}
          <section aria-label="Results" className="min-h-[50vh]">
            {/* Controls & Active State */}
            <div className="mb-8 flex flex-col gap-6">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between border-b border-stone-100 pb-4">
                <div className="flex items-center gap-2">
                   <span className="md:hidden font-serif text-xl">
                      {filteredCards.length} Items
                   </span>
                   {activeFilterCount > 0 && (
                      <span className="text-xs font-medium text-amber-700 bg-amber-50 px-2 py-1 rounded-sm">
                        {activeFilterCount} Active Filters
                      </span>
                   )}
                </div>
                <SortSelect initialSort={sort} />
              </div>

              <div className="flex flex-wrap gap-2">
                <SelectedChips initial={initial} />
              </div>
            </div>

            {/* 4. The Grid: Gallery Spacing */}
            {filteredCards.length > 0 ? (
              <ul
                className="grid grid-cols-1 gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-3 items-stretch"
                aria-live="polite"
              >
                {filteredCards.map((p: CardProduct, i: number) => (
                  <li key={p.id} className="h-full animate-fade-in-up" style={{ animationDelay: `${i * 50}ms` }}>
                    <ProductCard product={p} priorityImage={i === 0} />
                  </li>
                ))}
              </ul>
            ) : (
              /* Empty State: "Quiet Archive" */
              <div className="flex flex-col items-center justify-center py-24 text-center border border-dashed border-stone-300 bg-stone-50/50 rounded-lg">
                <div className="h-px w-16 bg-stone-300 mb-6" />
                <h3 className="font-serif text-2xl text-stone-400 mb-2">The Archive is Quiet</h3>
                <p className="text-stone-500 max-w-md">
                  No pieces match your current selection. Try adjusting your filters to uncover more of the collection.
                </p>
                <div className="h-px w-16 bg-stone-300 mt-6" />
              </div>
            )}
          </section>
        </div>
      </section>
    </main>
  );
}