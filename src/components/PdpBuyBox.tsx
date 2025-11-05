"use client";

import * as React from "react";
import SizeChart from "@/components/SizeChartButton";

type Props = {
  id: string;
  price: string;
  sizes: string[];
  colors: string[];
  inStockCount: number; // for "Only X left" microcopy
};

export default function PdpBuyBox({
  id,
  price,
  sizes,
  colors,
  inStockCount,
}: Props) {
  const [size, setSize] = React.useState<string | null>(null);
  const [color, setColor] = React.useState<string | null>(null);
  const [qty, setQty] = React.useState(1);

  const canAdd = Boolean(size && color);

  function announce(msg: string) {
    const el = document.getElementById("pdp-live");
    if (el) el.textContent = msg;
  }

  function addToCart() {
    announce(`Added ${qty} item(s) of ${id} - ${size ?? "?"} / ${color ?? "?"} to cart`);
    // Wire up to your real cart action or form submit
  }

  return (
    <>
      {/* SR-only live region (add once per page if not already present) */}
      <p id="pdp-live" className="sr-only" aria-live="polite" />

      {/* Options card */}
      <div className="mt-5 rounded-lg border border-[var(--border)] bg-white p-4">
        {/* Size */}
        <div className="mb-4">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <label className="font-medium">Size</label>

            {/* Right utilities: link + modal button */}
            <div className="flex items-center gap-2">
              <a
                className="text-sm text-red-600 underline-offset-2 hover:underline"
                href="/size-guide"
              >
                Size guide
              </a>

              {/* Inline Size Chart trigger (opens dialog) */}
              <SizeChart />
            </div>
          </div>

          <fieldset
            aria-label="Choose size"
            role="radiogroup"
            className="grid grid-cols-5 gap-2"
          >
            {sizes.map((sz) => (
              <label key={sz} className="group relative">
                <input
                  type="radio"
                  name="size"
                  value={sz}
                  className="sr-only peer"
                  onChange={() => {
                    setSize(sz);
                    announce(`Size ${sz} selected`);
                  }}
                />
                <span
                  className="inline-flex h-11 w-full items-center justify-center rounded-md border border-[var(--border)]
                             bg-white text-sm peer-checked:border-[var(--gold-600)]
                             peer-checked:shadow-[0_0_0_3px] peer-checked:shadow-[color-mix(in_srgb,var(--gold-600)_25%,transparent)]
                             group-hover:bg-black/5 transition"
                >
                  {sz}
                </span>
              </label>
            ))}
          </fieldset>
        </div>

        {/* Color */}
        <div className="mb-4">
          <label className="mb-2 block font-medium">Color</label>
          <fieldset
            aria-label="Choose color"
            role="radiogroup"
            className="flex flex-wrap gap-2"
          >
            {colors.map((c) => (
              <label key={c} className="group relative">
                <input
                  type="radio"
                  name="color"
                  value={c}
                  className="sr-only peer"
                  onChange={() => {
                    setColor(c);
                    announce(`Color ${c} selected`);
                  }}
                />
                <span
                  className="inline-flex items-center gap-2 rounded-full border border-[var(--border)] bg-white px-3 py-2 text-sm
                             peer-checked:border-[var(--gold-600)]
                             peer-checked:shadow-[0_0_0_3px] peer-checked:shadow-[color-mix(in_srgb,var(--gold-600)_25%,transparent)]
                             group-hover:bg-black/5 transition"
                >
                  <i
                    aria-hidden
                    className="inline-block h-3.5 w-3.5 rounded-full border"
                    style={{ background: swatch(c) }}
                  />
                  {c}
                </span>
              </label>
            ))}
          </fieldset>
        </div>

        {/* Stock & delivery confidence */}
        <div className="mb-4 text-sm text-gray-700">
          {inStockCount <= 3 ? (
            <span className="font-medium text-red-600">
              Only {inStockCount} left — don’t miss out
            </span>
          ) : (
            <span className="text-gray-700">In stock • Delivery in 2–5 days</span>
          )}
        </div>

        {/* Quantity + CTA */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex items-center rounded-md border border-[var(--border)] bg-white">
            <button
              type="button"
              className="px-3 py-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--gold-300)]"
              aria-label="Decrease quantity"
              onClick={() => setQty((q) => Math.max(1, q - 1))}
            >
              –
            </button>
            <input
              aria-label="Quantity"
              inputMode="numeric"
              value={qty}
              onChange={(e) => {
                const v = Number.parseInt(e.target.value || "1", 10);
                setQty(Number.isFinite(v) && v > 0 ? v : 1);
              }}
              className="w-10 border-0 bg-transparent text-center outline-none"
            />
            <button
              type="button"
              className="px-3 py-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--gold-300)]"
              aria-label="Increase quantity"
              onClick={() => setQty((q) => q + 1)}
            >
              +
            </button>
          </div>

          <button
            type="button"
            disabled={!canAdd}
            onClick={addToCart}
            className="btn btn--gold disabled:opacity-60 disabled:cursor-not-allowed"
          >
            Add to Cart
          </button>
        </div>
      </div>

      {/* Sticky mobile bar */}
      <div className="lg:hidden pdp-stickybar mt-6">
        <div className="font-serif text-lg font-bold">{price}</div>
        <button
          type="button"
          onClick={addToCart}
          disabled={!canAdd}
          className="btn btn--gold disabled:opacity-60 disabled:cursor-not-allowed"
        >
          Add to Cart
        </button>
      </div>
    </>
  );
}

function swatch(name: string) {
  const n = name.toLowerCase();
  if (n.includes("gold")) return "#d6b55d";
  if (n.includes("emerald")) return "#3f7f5a";
  if (n.includes("indigo")) return "#2d3e8b";
  return "#bbb";
}
