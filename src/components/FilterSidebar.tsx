// ===== src/components/FilterSidebar.tsx =====
"use client";

import * as React from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";

/* -----------------------------
   Design Assets
----------------------------- */

// "Bead" Icon for Search
const BeadSearchIcon = () => (
  <svg
    width="18"
    height="18"
    viewBox="0 0 24 24"
    className="text-stone-400 transition-colors group-focus-within:text-amber-700"
  >
    <circle cx="10" cy="10" r="7" stroke="currentColor" strokeWidth="1.5" fill="none" />
    <line x1="16" y1="16" x2="21" y2="21" stroke="currentColor" strokeWidth="1.5" />
    {/* Decorative bead dot inside */}
    <circle cx="10" cy="10" r="2" fill="currentColor" className="opacity-40" />
  </svg>
);

// "Block Print" Checkbox Icon
const BlockCheck = ({ checked }: { checked: boolean }) => (
  <div
    className={`
      flex h-4 w-4 items-center justify-center border transition-all duration-300
      ${checked ? "border-amber-700 bg-amber-700" : "border-stone-300 bg-transparent"}
    `}
  >
    {checked && (
      <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="3">
        <path d="M20 6L9 17L4 12" />
      </svg>
    )}
  </div>
);

/* -----------------------------
   Types
----------------------------- */

type CategoryMeta = {
  slug: string;
  name: string;
  count: number;
};

type Props = {
  categories: CategoryMeta[];
  initial: { [k: string]: string | string[] | undefined };
  activeCount?: number;
  className?: string;
};

export default function FilterSidebar({
  categories,
  initial,
  activeCount = 0,
  className,
}: Props) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const q = (initial.q as string | undefined) ?? "";
  const catParam = initial.cat;
  const cats = Array.isArray(catParam) ? catParam : catParam ? [catParam] : [];

  const [search, setSearch] = React.useState(q);

  // Debounced search effect
  React.useEffect(() => {
    const id = window.setTimeout(() => {
      const sp = new URLSearchParams(searchParams.toString());
      if (search) sp.set("q", search);
      else sp.delete("q");
      router.replace(`/shop?${sp.toString()}`, { scroll: false });
    }, 300);
    return () => window.clearTimeout(id);
  }, [search, router, searchParams]);

  const hasFilters = activeCount > 0;

  return (
    <form
      role="search"
      action="/shop"
      method="get"
      className={[
        "relative flex flex-col gap-8 border-l border-stone-200 pl-6", // The "Spine" border
        className ?? "",
      ].join(" ")}
    >
      {/* SEARCH: The "Lens" Input */}
      <fieldset className="group relative">
        <div className="relative flex items-center">
          <div className="absolute left-0 top-1/2 -translate-y-1/2">
            <BeadSearchIcon />
          </div>
          <input
            id="q"
            name="q"
            defaultValue={q}
            placeholder="Search the archive..."
            className="
              w-full bg-transparent py-2 pl-8 pr-0 
              font-sans text-sm text-stone-900 placeholder-stone-400
              border-b border-stone-200
              focus:border-amber-700 focus:outline-none
              transition-colors duration-300
            "
            autoComplete="off"
            onChange={(e) => setSearch(e.currentTarget.value)}
          />
        </div>
      </fieldset>

      {/* CATEGORIES: The "Ledger" List */}
      <fieldset>
        <div className="flex flex-col gap-1">
          {categories.map(({ slug, name, count }) => {
            const selected = cats.includes(slug);
            return (
              <label
                key={slug}
                className={`
                  group flex cursor-pointer items-center justify-between py-2 transition-colors
                  ${selected ? "text-stone-900" : "text-stone-500 hover:text-stone-800"}
                `}
              >
                <div className="flex items-center gap-3">
                  <input
                    type="checkbox"
                    name="cat"
                    value={slug}
                    defaultChecked={selected}
                    className="peer sr-only"
                  />
                  <BlockCheck checked={selected} />
                  
                  <span className={`text-xs uppercase tracking-widest transition-colors ${selected ? "font-bold" : "font-medium"}`}>
                    {name}
                  </span>
                </div>

                <span className="font-mono text-[10px] text-stone-400">
                  {String(count).padStart(2, "0")}
                </span>
              </label>
            );
          })}

          {categories.length === 0 && (
            <div className="py-4 text-center border border-dashed border-stone-200">
              <p className="text-xs text-stone-400 italic">Collection updating...</p>
            </div>
          )}
        </div>
      </fieldset>

      {/* CONTROL PANEL: The "Seal" */}
      <div className="mt-4 pt-6 border-t border-stone-200">
        <div className="mb-4 flex items-center justify-between text-[10px] uppercase tracking-widest text-stone-400">
          <span>{hasFilters ? "Active Filters" : "Viewing All"}</span>
          {hasFilters && <span>({activeCount})</span>}
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Link
            href="/shop"
            className="
              flex items-center justify-center border border-stone-300 bg-transparent py-3
              text-[10px] font-bold uppercase tracking-widest text-stone-500
              transition-colors hover:border-stone-900 hover:text-stone-900
            "
          >
            Reset
          </Link>
          <button
            type="submit"
            className="
              flex items-center justify-center bg-stone-900 py-3
              text-[10px] font-bold uppercase tracking-widest text-white
              transition-all hover:bg-amber-700 hover:shadow-md
            "
          >
            Refine
          </button>
        </div>
      </div>
    </form>
  );
}