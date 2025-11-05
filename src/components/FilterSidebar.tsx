// ===== src/components/FilterSidebar.tsx =====
"use client";

import * as React from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";

type Props = {
  counts: Record<string, number>;
  allCount: number;
  initial: { [k: string]: string | string[] | undefined };
  activeCount?: number;
  className?: string;
};

const CATS = [
  { key: "dresses", label: "Dresses" },
  { key: "blazers", label: "Blazers" },
  { key: "kente", label: "Kente & Ankara" },
  { key: "accessories", label: "Accessories" },
] as const;

export default function FilterSidebar({
  counts,
  initial,
  activeCount = 0,
  className,
}: Props) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const q = (initial.q as string | undefined) ?? "";
  const catParam = initial.cat;
  const cats = Array.isArray(catParam) ? catParam : catParam ? [catParam] : [];
  const min = (initial.min as string | undefined) ?? "";
  const max = (initial.max as string | undefined) ?? "";

  // Debounced search -> URL (shallow)
  const [search, setSearch] = React.useState(q);
  React.useEffect(() => {
    const id = window.setTimeout(() => {
      const sp = new URLSearchParams(searchParams.toString());
      if (search) sp.set("q", search);
      else sp.delete("q");
      router.replace(`/shop?${sp.toString()}`, { scroll: false });
    }, 300);
    return () => window.clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search]);

  return (
    <form
      role="search"
      action="/shop"
      method="get"
      className={[
        "filter-card rounded-2xl border border-[var(--border)]",
        "bg-white/75 backdrop-blur-md shadow-soft",
        "relative overflow-clip",
        "p-4 sm:p-5",
        className ?? "",
      ].join(" ")}
    >
      {/* luxe top hairline */}
      <div aria-hidden className="filter-hairline" />

      <header className="mb-4">
        <h2 className="filter-title">Refine</h2>
        <p className="filter-sub text-muted">
          Curate by style, craft, and price.
        </p>
      </header>

      {/* Search */}
      <fieldset className="filter-field">
        <legend className="sr-only">Search products</legend>
        <label htmlFor="q" className="filter-label">Search</label>
        <div className="filter-input-wrap">
          <svg aria-hidden width="16" height="16" className="filter-input-icon">
            <path d="M11.5 11.5L15 15" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"/>
            <circle cx="7.5" cy="7.5" r="5.5" stroke="currentColor" strokeWidth="1.6" fill="none"/>
          </svg>
          <input
            id="q"
            name="q"
            defaultValue={q}
            placeholder="e.g., kente blazer"
            className="filter-input"
            onChange={(e) => setSearch(e.currentTarget.value)}
          />
        </div>
      </fieldset>

      {/* Categories as chic pills */}
      <fieldset className="filter-field">
        <legend className="filter-label">Categories</legend>
        <div className="mt-2 grid grid-cols-1 gap-2">
          {CATS.map(({ key, label }) => {
            const selected = cats.includes(key);
            return (
              <label key={key} className="chip-cat">
                <input
                  type="checkbox"
                  name="cat"
                  value={key}
                  defaultChecked={selected}
                  className="sr-only peer"
                />
                <span className="chip-dot" aria-hidden />
                <span className="chip-text">{label}</span>
                <span className="chip-count">{counts[key] ?? 0}</span>
              </label>
            );
          })}
        </div>
      </fieldset>

      {/* Price */}
      <fieldset className="filter-field">
        <legend className="filter-label">Price (UGX)</legend>
        <div className="mt-2 grid grid-cols-2 gap-2">
          <div className="filter-input-wrap">
            <input
              name="min"
              inputMode="numeric"
              pattern="[0-9]*"
              placeholder="Min"
              defaultValue={min}
              className="filter-input"
              aria-label="Minimum price in UGX"
            />
          </div>
          <div className="filter-input-wrap">
            <input
              name="max"
              inputMode="numeric"
              pattern="[0-9]*"
              placeholder="Max"
              defaultValue={max}
              className="filter-input"
              aria-label="Maximum price in UGX"
            />
          </div>
        </div>
      </fieldset>

      {/* Sticky apply/reset */}
      <div className="filter-cta">
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs text-muted">
            {activeCount
              ? `${activeCount} filter${activeCount > 1 ? "s" : ""} applied`
              : "No filters applied"}
          </span>
        </div>
        <div className="flex gap-2">
          <button className="btn btn--gold flex-1" type="submit">Apply</button>
          <Link href="/shop" className="btn flex-1 text-gray-700">Reset</Link>
        </div>
      </div>
    </form>
  );
}
