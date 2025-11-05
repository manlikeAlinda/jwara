// ===== src/app/page.tsx =====
"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useMemo, useState } from "react";
import { PRODUCTS, type Product } from "@/lib/products";
import Hero from "@/components/Hero";

/* ---- Local hero images from /public ---- */

/* =========================================
   Products
========================================= */
const ALL_CATS = ["all", "dresses", "blazers", "kente", "accessories"] as const;
type Cat = (typeof ALL_CATS)[number];

function Products() {
  const [cat, setCat] = useState<Cat>("all");
  const [loading, setLoading] = useState(false);

  // Placeholder for loadMore functionality
  const loadMore = useCallback(() => {
    setLoading(true);
    // Simulate loading delay
    setTimeout(() => {
      setLoading(false);
      // Add logic to actually load more products if needed
    }, 1000);
  }, []);

  const items = useMemo(
    () =>
      PRODUCTS.filter((p: Product) =>
        cat === "all" ? true : p.cats.includes(cat)
      ),
    [cat]
  );
  const tally = useMemo(() => {
    const t: Record<string, number> = { all: PRODUCTS.length };
    for (const p of PRODUCTS) for (const c of p.cats) t[c] = (t[c] || 0) + 1;
    return t;
  }, []);

  return (
    <section
      id="shop"
      className="container-6xl py-12 cards--tall"
      aria-labelledby="shop-title"
    >
      <header className="section-head mb-8">
        <h2 id="shop-title">Featured Products</h2>
        <p className="sub">
          Statement pieces, crafted for confidence.
          <span className="ml-2 text-gray-500">· {items.length} items</span>
        </p>
      </header>

      {/* Category pills */}
      <div
        role="radiogroup"
        aria-label="Filter by category"
        className="cat-bar"
      >
        {ALL_CATS.map((c) => {
          const selected = c === cat;
          return (
            <button
              key={c}
              role="radio"
              aria-checked={selected}
              onClick={() => setCat(c)}
              className={`cat-pill ${selected ? "is-active" : ""}`}
            >
              <span className="cat-pill__label">
                {c === "kente"
                  ? "Kente & Ankara"
                  : c[0].toUpperCase() + c.slice(1)}
              </span>
              <span className="cat-pill__count" aria-hidden="true">
                {tally[c] ?? 0}
              </span>
            </button>
          );
        })}
      </div>

      <ul
        className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3"
        aria-live="polite"
        aria-busy={loading}
      >
        {items.map((p, i) => (
          <li key={p.id}>
            <article className="product-card card-overlay relative">
              <div className="media">
                <Image
                  src={p.img}
                  alt={p.title}
                  fill
                  priority={i === 0}
                  className="object-cover transition-transform duration-300 hover:scale-[1.02] transform-gpu will-change-transform"
                  sizes="(min-width:1024px) 33vw, (min-width:640px) 50vw, 100vw"
                  style={{ objectPosition: "50% 18%" }} // 👈 nudges focus toward the top
                />
              </div>

              {/* badges */}
              <div className="absolute right-3 top-3 z-10 flex gap-2">
                <button
                  className="icon-btn focus-visible:ring-2 focus-visible:ring-white/70 min-w-11 min-h-11"
                  aria-label="Add to wishlist"
                  aria-pressed={false}
                >
                  <svg width="18" height="18" aria-hidden="true">
                    <use href="#icon-heart" />
                  </svg>
                </button>
              </div>

              {/* content */}
              <div className="overlay-panel">
                <div className="overlay-price">
                  <data value={p.price}>{p.price}</data>
                </div>
                <p className="overlay-title"> {p.title} </p>
                {p.stats && (
                  <dl
                    className="overlay-stats"
                    aria-label="Key product attributes"
                  >
                    <div>
                      <dt className="sr-only">{p.stats.k1}</dt>
                      <dd>
                        <strong>{p.stats.v1}</strong>
                      </dd>
                    </div>
                    <div>
                      <dt className="sr-only">{p.stats.k2}</dt>
                      <dd>
                        <strong>{p.stats.v2}</strong>
                      </dd>
                    </div>
                    <div>
                      <dt className="sr-only">{p.stats.k3}</dt>
                      <dd>
                        <strong>{p.stats.v3}</strong>
                      </dd>
                    </div>
                  </dl>
                )}
                {p.byline && <p className="overlay-byline">{p.byline}</p>}
              </div>

              {/* stretched link */}
              <Link
                href={`/shop/${p.id}`}
                className="absolute inset-0 rounded-xl-soft focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--gold-300)]"
                aria-label={`${p.title} — view product`}
              />
            </article>
          </li>
        ))}
      </ul>

      <div className="mt-10 text-center">
        <button
          type="button"
          className="btn btn--ghost"
          aria-label="Load more products"
          onClick={loadMore}
          disabled={loading}
        >
          {loading ? "Loading…" : "Load More Products"}
        </button>
      </div>
    </section>
  );
}

export default function Page() {
  return (
    <>
      <Hero />
      <Products />
    </>
  );
}
