// ===== src/app/shop/page.tsx =====
import * as React from "react";
import FilterSidebar from "@/components/FilterSidebar";
import SortSelect from "@/components/SortSelect";
import SelectedChips from "@/components/SelectedChips";
import ProductCard from "@/components/ProductCard";
import { PRODUCTS, type Product } from "@/lib/products";

type Search = { [k: string]: string | string[] | undefined };

function parsePriceToNumber(priceLike: string | number): number {
  if (typeof priceLike === "number") return priceLike;
  const n = Number(String(priceLike).replace(/[^\d.]/g, ""));
  return Number.isFinite(n) ? n : 0;
}

function formatUGX(n: number) {
  try {
    return new Intl.NumberFormat("en-UG", { style: "currency", currency: "UGX", maximumFractionDigits: 0 }).format(n);
  } catch {
    return `UGX ${n.toLocaleString()}`;
  }
}

function tallyCounts(items: Product[]) {
  const counts: Record<string, number> = { dresses: 0, blazers: 0, kente: 0, accessories: 0 };
  for (const p of items) for (const c of p.cats) if (counts[c] !== undefined) counts[c] += 1;
  return counts;
}

function applyFilters(
  items: Product[],
  q: string,
  cats: string[],
  prime: boolean,
  min?: number,
  max?: number
) {
  const qn = q.trim();
  return items.filter((p) => {
    if (qn && !p.title.toLowerCase().includes(qn)) return false;
    if (cats.length && !cats.some((c) => p.cats.includes(c as string))) return false;
    if (prime && !p.prime) return false;
    const price = parsePriceToNumber(p.price);
    if (min !== undefined && price < min) return false;
    if (max !== undefined && price > max) return false;
    return true;
  });
}

function applySort(items: Product[], sort?: string) {
  const list = [...items];
  switch (sort) {
    case "price-asc":
      return list.sort((a, b) => parsePriceToNumber(a.price) - parsePriceToNumber(b.price));
    case "price-desc":
      return list.sort((a, b) => parsePriceToNumber(b.price) - parsePriceToNumber(a.price));
    case "newest":
      // If you later add dates, sort by them; for now keep as-is.
      return list;
    default:
      return list;
  }
}

export default function ShopPage({ searchParams }: { searchParams?: Search }) {
  const initial = (searchParams ?? {}) as Search;

  // normalize params
  const q = (initial.q as string | undefined)?.toLowerCase() ?? "";
  const catParam = initial.cat;
  const cats = Array.isArray(catParam) ? catParam : catParam ? [catParam] : [];
  const prime = initial.prime === "1";
  const min = initial.min ? Number(initial.min) : undefined;
  const max = initial.max ? Number(initial.max) : undefined;
  const sort = (initial.sort as string | undefined) ?? "";

  // data
  const all = PRODUCTS;
  const counts = tallyCounts(all);
  const allCount = all.length;

  // filter + sort
  const filteredUnsorted = applyFilters(all, q, cats as string[], prime, min, max);
  const filtered = applySort(filteredUnsorted, sort);

  // chips meta
  const activeFilterCount =
    (q ? 1 : 0) +
    (cats.length ? 1 : 0) +
    (prime ? 1 : 0) +
    (min !== undefined || max !== undefined ? 1 : 0);

  return (
    <section className="container-6xl py-12" aria-labelledby="shop-title">
      <header className="mb-6 sm:mb-8">
        <h1 id="shop-title" className="font-serif leading-tight text-[clamp(2rem,4.5vw,3rem)]">
          Explore All Products
        </h1>
        <p className="text-sm text-gray-600 mt-2">
          Statement pieces, crafted for confidence.
          <span className="ml-2 text-gray-500">
            · {filtered.length} item{filtered.length !== 1 ? "s" : ""}
          </span>
        </p>
      </header>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-[280px_1fr] items-start">
        {/* Sidebar (sticky on md+) */}
        <aside className="md:sticky md:top-24 self-start">
          <FilterSidebar
            counts={counts}
            allCount={allCount}
            initial={initial}
            activeCount={activeFilterCount}
          />
        </aside>

        {/* Results */}
        <section aria-label="Results">
          {/* Controls row */}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between mb-4">
            <h2 className="text-base font-semibold">{filtered.length} results</h2>
            <SortSelect initialSort={sort} />
          </div>

          {/* Active chips */}
          <SelectedChips initial={initial} />

          {/* Grid */}
          <ul
            className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3"
            aria-live="polite"
          >
            {filtered.map((p) => (
              <li key={p.id}>
                <ProductCard
                  product={p}
                  priceLabel={typeof p.price === "number" ? formatUGX(p.price) : p.price}
                />
              </li>
            ))}
          </ul>
        </section>
      </div>
    </section>
  );
}
