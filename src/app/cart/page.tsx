"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";

/* ────────────────────────────────────────────────────────────
   Types & helpers
────────────────────────────────────────────────────────────── */
type CartLine = {
  id: string;
  title: string;
  sku?: string;
  href: string;
  img: string;
  variant?: string;
  price: number; // unit price UGX
  qty: number;   // 1–99
  subscriptionPrice?: number;
};

const formatUGX = new Intl.NumberFormat("en-UG", {
  style: "currency",
  currency: "UGX",
  maximumFractionDigits: 0,
}).format;

const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));

/* ────────────────────────────────────────────────────────────
   Quantity Stepper (accessible, no layout jank)
────────────────────────────────────────────────────────────── */
type StepperProps = {
  value: number;
  min?: number;
  max?: number;
  label: string;
  onChange: (next: number) => void;
};

function QuantityStepper({ value, min = 1, max = 99, label, onChange }: StepperProps) {
  const atMin = value <= min;
  const atMax = value >= max;

  return (
    <div
      className="inline-flex items-center border border-[var(--border)] rounded-full overflow-hidden"
      role="group"
      aria-label={label}
    >
      <button
        className="px-3 py-1 hover:bg-[var(--bg-soft)] disabled:opacity-40"
        onClick={() => onChange(clamp(value - 1, min, max))}
        disabled={atMin}
        aria-label="Decrease quantity"
        type="button"
      >
        −
      </button>
      <span className="px-3 font-semibold tabular-nums" aria-live="polite" aria-atomic="true">
        {value}
      </span>
      <button
        className="px-3 py-1 hover:bg-[var(--bg-soft)] disabled:opacity-40"
        onClick={() => onChange(clamp(value + 1, min, max))}
        disabled={atMax}
        aria-label="Increase quantity"
        type="button"
      >
        +
      </button>
    </div>
  );
}

/* ────────────────────────────────────────────────────────────
   Line Item (isolated to minimize parent rerenders)
────────────────────────────────────────────────────────────── */
type LineItemProps = {
  line: CartLine;
  onQty: (id: string, nextQty: number) => void;
  onRemove: (id: string) => void;
};

const CartLineItem = React.memo(function CartLineItem({ line, onQty, onRemove }: LineItemProps) {
  const lineTotal = line.price * line.qty;

  return (
    <li>
      <article className="grid grid-cols-[96px_1fr_auto] gap-6 items-center bg-white/65 border border-[var(--border)] rounded-2xl shadow-soft p-4 backdrop-blur-sm hover:shadow-lg transition">
        {/* Image */}
        <Link
          href={line.href}
          className="relative h-24 w-24 overflow-hidden rounded-lg border border-[var(--border)]"
          aria-label={`View ${line.title}`}
        >
          <Image
            src={line.img}
            alt={`${line.title}${line.variant ? ` – ${line.variant}` : ""}`}
            fill
            sizes="96px"
            className="object-cover"
          />
        </Link>

        {/* Details */}
        <div className="min-w-0">
          <Link
            href={line.href}
            className="block font-semibold text-[1.05rem] leading-tight hover:underline"
          >
            {line.title}
          </Link>
          {line.variant && (
            <p className="text-sm text-muted mt-1 truncate">{line.variant}</p>
          )}
        </div>

        {/* Controls */}
        <div className="flex flex-col items-end gap-2">
          <QuantityStepper
            value={line.qty}
            label={`Quantity for ${line.title}`}
            onChange={(q) => onQty(line.id, q)}
          />

          <div className="text-right">
            <p className="font-semibold">{formatUGX(lineTotal)}</p>
            <p className="text-xs text-muted">{formatUGX(line.price)} each</p>
          </div>

          <button
            onClick={() => onRemove(line.id)}
            className="text-xs text-muted hover:text-[var(--brand-primary)] underline mt-1 inline-flex items-center gap-1"
            type="button"
            aria-label={`Remove ${line.title}`}
          >
            <span className="md:inline hidden">Remove</span>
            <svg className="md:hidden" width="12" height="12" aria-hidden="true">
              <path d="M2 2l8 8M10 2L2 10" stroke="currentColor" strokeWidth="2" />
            </svg>
          </button>
        </div>
      </article>
    </li>
  );
});

/* ────────────────────────────────────────────────────────────
   Summary Card
────────────────────────────────────────────────────────────── */
type SummaryProps = {
  subtotal: number;
  shipping: number;
  tax: number;
  total: number;
  liveRef: React.RefObject<HTMLParagraphElement | null>; // ← allow null
};

function CartSummary({ subtotal, shipping, tax, total, liveRef }: SummaryProps) {
  return (
    <aside className="bg-white/75 border border-[var(--border)] rounded-2xl shadow-soft p-6 backdrop-blur-sm self-start">
      <h2 className="font-serif text-xl font-bold mb-6">Cart Totals</h2>

      <dl className="space-y-2 text-sm">
        <div className="flex justify-between">
          <dt>Shipping (2–5 business days)</dt>
          <dd className="font-medium">{shipping === 0 ? "Free" : formatUGX(shipping)}</dd>
        </div>
        <div className="flex justify-between">
          <dt>TAX (Estimated)</dt>
          <dd className="font-medium">{formatUGX(tax)}</dd>
        </div>
        <div className="flex justify-between border-t border-[var(--border)] pt-3 mt-3">
          <dt>Subtotal</dt>
          <dd className="font-semibold">{formatUGX(subtotal)}</dd>
        </div>
        <div className="flex justify-between font-serif text-lg border-t border-[var(--border)] pt-3 mt-3">
          <dt>Total</dt>
          <dd>{formatUGX(total)}</dd>
        </div>
      </dl>

      {/* live region for SRs */}
      <p ref={liveRef} className="sr-only" aria-live="polite" />

      <button className="btn btn--gold w-full mt-6">Proceed to Checkout</button>
      <p className="text-center text-sm text-muted mt-4">
        or{" "}
        <Link href="/shop" className="underline hover:text-[var(--brand-primary)]">
          Continue Shopping
        </Link>
      </p>
    </aside>
  );
}

/* ────────────────────────────────────────────────────────────
   Empty State
────────────────────────────────────────────────────────────── */
function EmptyCart() {
  return (
    <section className="empty-state">
      <p className="mb-4">Your cart is empty.</p>
      <Link href="/shop" className="btn btn--gold">
        Browse products
      </Link>
    </section>
  );
}

/* ────────────────────────────────────────────────────────────
   Page
────────────────────────────────────────────────────────────── */
export default function CartPage() {
  const [lines, setLines] = React.useState<CartLine[]>([
    {
      id: "1",
      title: "Jwara Signature Bath Bomb",
      href: "/shop/1",
      img: "/nyne.jpg",
      variant: "Medium",
      price: 180_000,
      qty: 1,
    },
    {
      id: "2",
      title: "Water Soluble CBD Powder",
      href: "/shop/2",
      img: "/five.jpg",
      variant: "Extra Large",
      price: 150_000,
      qty: 1,
    },
  ]);

  // derived totals (memoized to avoid recalculations)
  const subtotal = React.useMemo(
    () => lines.reduce((s, l) => s + l.price * l.qty, 0),
    [lines]
  );
  const shipping = 0;
  const tax = 0;
  const total = subtotal + shipping + tax;

  // stable callbacks to keep children memoized
  const updateQty = React.useCallback((id: string, next: number) => {
    setLines((ls) =>
      ls.map((l) => (l.id === id ? { ...l, qty: clamp(next, 1, 99) } : l))
    );
  }, []);

  const removeLine = React.useCallback((id: string) => {
    setLines((ls) => ls.filter((l) => l.id !== id));
  }, []);

  // live region for totals (screen readers)
  const liveRef = React.useRef<HTMLParagraphElement>(null);
  React.useEffect(() => {
    if (liveRef.current) {
      liveRef.current.textContent = `Total updated: ${formatUGX(total)}`;
    }
  }, [total]);

  return (
    <main className="container-6xl py-8 md:py-10">
      <header className="mb-6 md:mb-8">
        <h1 className="font-serif text-[clamp(26px,3vw,36px)] font-bold tracking-tight">
          Your Cart
        </h1>
      </header>

      {lines.length === 0 ? (
        <EmptyCart />
      ) : (
        <section className="grid gap-12 lg:grid-cols-[2fr_1fr]">
          {/* Items */}
          <div>
            <ul className="space-y-6" role="list">
              {lines.map((line) => (
                <CartLineItem
                  key={line.id}
                  line={line}
                  onQty={updateQty}
                  onRemove={removeLine}
                />
              ))}
            </ul>
          </div>

          {/* Summary */}
          <CartSummary
            subtotal={subtotal}
            shipping={shipping}
            tax={tax}
            total={total}
            liveRef={liveRef}
          />
        </section>
      )}

      {/* Mobile sticky summary */}
      {lines.length > 0 && (
        <div className="fixed inset-x-0 bottom-0 z-40 border-t border-[var(--border)] bg-white/90 backdrop-blur md:hidden">
          <div className="container-6xl py-3 flex items-center justify-between gap-3">
            <div>
              <p className="text-xs text-muted leading-tight">Total</p>
              <p className="text-base font-semibold">{formatUGX(total)}</p>
            </div>
            <button
              className="btn btn--gold h-10"
              onClick={() => alert("Go to checkout")}
            >
              Checkout
            </button>
          </div>
        </div>
      )}
    </main>
  );
}
