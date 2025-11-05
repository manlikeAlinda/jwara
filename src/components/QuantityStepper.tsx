// ===== src/components/QuantityStepper.tsx =====
"use client";

import * as React from "react";

export default function QuantityStepper({
  id = "qty",
  min = 1,
  max = 99,
  defaultValue = 1,
}: {
  id?: string;
  min?: number;
  max?: number;
  defaultValue?: number;
}) {
  const [qty, setQty] = React.useState<number>(defaultValue);

  function clamp(n: number) {
    return Math.max(min, Math.min(max, n));
  }

  return (
    <div role="group" aria-label="Quantity" className="inline-flex items-center rounded-lg border">
      <button
        type="button"
        aria-label="Decrease quantity"
        className="px-3 py-2"
        onClick={() => setQty((q) => clamp(q - 1))}
      >
        −
      </button>
      <input
        id={id}
        name={id}
        inputMode="numeric"
        pattern="[0-9]*"
        min={min}
        max={max}
        aria-label="Quantity"
        className="w-12 text-center outline-none"
        value={qty}
        onChange={(e) => {
          const n = clamp(Number(e.target.value.replace(/\D/g, "")) || min);
          setQty(n);
        }}
      />
      <button
        type="button"
        aria-label="Increase quantity"
        className="px-3 py-2"
        onClick={() => setQty((q) => clamp(q + 1))}
      >
        +
      </button>
    </div>
  );
}
