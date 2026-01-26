// src/components/ProductPurchasePanel.tsx
"use client";

import * as React from "react";
import VariantGroup from "@/components/VariantGroup";
import { AddToCartPanel } from "@/components/cart/AddToCartPanel";
import SizeChartButton from "@/components/SizeChartButton";

type Props = {
  productId: string;
  title: string;
  priceUgx: number;
  heroImage: string | null;
  sku?: string | null;
  sizes: string[];
};

export function ProductPurchasePanel({
  productId,
  title,
  priceUgx,
  heroImage,
  sku,
  sizes,
}: Props) {
  const [selectedSize, setSelectedSize] = React.useState<string | null>(null);

  return (
    <>
      {/* Size / variants card */}
      <div className="mt-5 rounded-2xl border border-[var(--border)] bg-white/80 p-5 shadow-soft backdrop-blur">
        <div className="mb-2 flex items-center justify-between">
          <span className="font-medium">Size</span>
        </div>

        <VariantGroup
          id="size"
          label=""                  // keep visual behavior as in original
          options={sizes}
          required
          className="mb-2"
          value={selectedSize}      // controlled
          onChange={setSelectedSize}
        />

        <p className="mt-2 text-sm text-muted">
          In stock — delivery in 2–5 days
        </p>
      </div>

      {/* Add-to-cart + quantity with size validation */}
      <AddToCartPanel
        productId={productId}
        title={title}
        priceUgx={priceUgx}
        heroImage={heroImage}
        sku={sku}
        variantLabel={selectedSize}
        requireVariant={true}
      />

      <section className="mt-4">
        <SizeChartButton />
      </section>
    </>
  );
}
