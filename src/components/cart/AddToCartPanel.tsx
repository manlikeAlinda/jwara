// src/components/cart/AddToCartPanel.tsx
"use client";

import * as React from "react";
import { useCart } from "@/components/cart/CartProvider";

type AddToCartPanelProps = {
  productId: string;
  title: string;
  priceUgx: number;
  heroImage: string | null;
  sku?: string | null;
  variantLabel?: string | null; // e.g. "Size M"
  requireVariant?: boolean;     // NEW: force size selection
};

function InlineStepper({
  value,
  min = 1,
  max = 10,
  onChange,
}: {
  value: number;
  min?: number;
  max?: number;
  onChange: (next: number) => void;
}) {
  const atMin = value <= min;
  const atMax = value >= max;
  const clamp = (n: number) => Math.min(max, Math.max(min, n));

  return (
    <div
      className="inline-flex items-center border border-[var(--border)] rounded-full overflow-hidden"
      role="group"
      aria-label="Quantity"
    >
      <button
        type="button"
        className="px-3 py-1 hover:bg-[var(--bg-soft)] disabled:opacity-40"
        onClick={() => onChange(clamp(value - 1))}
        disabled={atMin}
        aria-label="Decrease quantity"
      >
        −
      </button>
      <span
        className="px-3 font-semibold tabular-nums"
        aria-live="polite"
        aria-atomic="true"
      >
        {value}
      </span>
      <button
        type="button"
        className="px-3 py-1 hover:bg-[var(--bg-soft)] disabled:opacity-40"
        onClick={() => onChange(clamp(value + 1))}
        disabled={atMax}
        aria-label="Increase quantity"
      >
        +
      </button>
    </div>
  );
}

export function AddToCartPanel(props: AddToCartPanelProps) {
  const { productId, title, priceUgx, sku, variantLabel, requireVariant } = props;
  const { addToCart } = useCart();
  const [qty, setQty] = React.useState(1);

  const handleAdd = React.useCallback(() => {
    if (requireVariant && !variantLabel) {
      alert("Please select a size before adding this item to your cart.");
      return;
    }

    addToCart({
      id: productId,
      name: title,
      price: priceUgx,
      quantity: qty,
      variant: variantLabel ?? null, // size wired in here -> visible in cart UI
      sku: sku ?? null,
    });
  }, [addToCart, productId, title, priceUgx, qty, variantLabel, sku, requireVariant]);

  return (
    <div className="mt-4 flex items-stretch gap-3">
      <InlineStepper value={qty} onChange={setQty} />
      <button
        type="button"
        className="btn btn--gold h-11 flex-1 text-base focus-visible:ring-2 focus-visible:ring-[var(--gold-300)] focus-visible:ring-offset-2"
        onClick={handleAdd}
        aria-label={`Add ${title}${
          variantLabel ? ` (${variantLabel})` : ""
        } to cart`}
      >
        Add to Cart
      </button>
    </div>
  );
}
