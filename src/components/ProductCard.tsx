// ===== src/components/ProductCard.tsx =====
"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import type { Product } from "@/lib/products";

export default function ProductCard({
  product,
  priceLabel,
}: {
  product: Product;
  priceLabel: string;
}) {
  const [wish, setWish] = React.useState(false);

  return (
    <article className="product-card card-overlay">
      <Link
        href={`/shop/${product.id}`}
        className="block rounded-xl-soft focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--gold-300)]"
      >
        <div className="media">
          <Image
            src={product.img}
            alt={product.title}
            fill
            sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
            placeholder="empty"
            className="object-cover transition duration-300 hover:scale-105"
            style={{ objectPosition: "50% 20%" }}
          />
        </div>
      </Link>

      {/* Top-right actions */}
      <div className="absolute right-2 top-2 z-10 flex gap-2">
        <button
          className="icon-btn"
          aria-label={wish ? "Remove from wishlist" : "Add to wishlist"}
          aria-pressed={wish}
          onClick={() => setWish((v) => !v)}
          type="button"
        >
          <svg width="18" height="18" aria-hidden="true">
            <use href="#icon-heart" />
          </svg>
        </button>
      </div>

      <div className="overlay-panel">
        <div className="overlay-price">{priceLabel}</div>
        <p className="overlay-title line-clamp-2">{product.title}</p>
        {product.byline && (
          <div className="overlay-byline">{product.byline}</div>
        )}
      </div>
    </article>
  );
}
