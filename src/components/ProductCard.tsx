// ===== src/components/ProductCard.tsx =====
"use client";

import * as React from "react";
import Link from "next/link";
import Image from "next/image";
import type { Product as CardProduct } from "@/lib/products";

/* ============================================================================
   Design Tokens & Assets
   ========================================================================== */

/**
 * A subtle geometric separator inspired by scarification patterns 
 * or textile stitching.
 */
const StitchSeparator = () => (
  <svg width="24" height="6" viewBox="0 0 24 6" fill="none" className="text-amber-700/40">
    <path d="M0 3H24" stroke="currentColor" strokeWidth="1" />
    <rect x="10" y="1" width="4" height="4" rotate="45" fill="currentColor" />
  </svg>
);

type ProductCardProps = {
  product: CardProduct;
  priorityImage?: boolean;
};

export default function ProductCard({
  product,
  priorityImage = false,
}: ProductCardProps) {
  const { id, title, price, img, prime, byline } = product;
  const href = `/shop/${id}`;

  return (
    <article className="group relative flex flex-col h-full">
      <Link
        href={href}
        className="flex flex-col gap-4 h-full"
        aria-label={`View details for ${title}`}
      >
        {/* 1. THE ARTIFACT FRAME 
            Diagonally rounded corners create geometric tension common in African design.
            The border acts as a 'mat' for the artwork.
        */}
        <div className="relative aspect-[3/4] w-full overflow-hidden bg-stone-200 
                        rounded-tl-[2rem] rounded-br-[2rem] rounded-tr-none rounded-bl-none
                        border-[1px] border-stone-200 
                        transition-all duration-500 ease-out
                        group-hover:border-amber-700/50 group-hover:shadow-[0_8px_30px_rgba(180,83,9,0.15)]">

          {/* Texture Overlay (Noise) for tactility */}
          <div className="absolute inset-0 z-10 pointer-events-none bg-[url('/noise.png')] opacity-[0.08] mix-blend-overlay" />

          <Image
            src={img}
            alt={title}
            fill
            priority={priorityImage}
            sizes="(min-width: 1024px) 300px, (min-width: 768px) 50vw, 100vw"
            className="object-cover object-top transition-transform duration-700 ease-in-out group-hover:scale-105"
          />

          {/* PRIME BADGE: The "Brass Tag"
              Floats freely, detached from the edge, like a price tag on a garment.
          */}
          {prime && (
            <div className="absolute top-3 right-3 z-20">
              <span className="flex items-center justify-center bg-amber-700 text-white 
                               text-[10px] font-bold uppercase tracking-widest 
                               px-3 py-1.5 shadow-sm backdrop-blur-sm rounded-sm">
                Prime
              </span>
            </div>
          )}

          {/* Hover Veil: Warmth instead of darkness */}
          <div className="absolute inset-0 z-0 bg-amber-900/0 transition-colors duration-500 group-hover:bg-amber-900/10" />
        </div>

        {/* 2. THE LABEL (Editorial Typography) 
            Separated from the image to treat the product as an exhibit.
        */}
        <div className="flex flex-col items-start px-1">
          {/* Metadata Rail */}
          <div className="flex w-full items-center justify-between mb-2">
            {byline ? (
              <span className="text-[10px] uppercase tracking-[0.2em] text-stone-500 font-medium">
                {byline}
              </span>
            ) : (
              <span className="text-[10px] uppercase tracking-[0.2em] text-stone-400 opacity-50">
                Jwara Studio
              </span>
            )}

            {/* Stitch decoration */}
            <div className="hidden sm:block opacity-0 -translate-x-2 transition-all duration-300 group-hover:opacity-100 group-hover:translate-x-0">
              <StitchSeparator />
            </div>
          </div>

          {/* Title */}
          <h3 className="font-serif text-xl text-stone-900 leading-tight group-hover:text-amber-800 transition-colors duration-300">
            {title}
          </h3>

          {/* Price: Utilitarian/Mono contrast */}
          <div className="mt-3 flex items-center gap-2">
            <span className="font-mono text-sm font-medium text-stone-600 border-b border-stone-200 pb-0.5 group-hover:border-amber-700 group-hover:text-amber-700 transition-colors">
              {price}
            </span>
          </div>
        </div>
      </Link>
    </article>
  );
}