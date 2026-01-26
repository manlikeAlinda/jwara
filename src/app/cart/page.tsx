"use client";

import React from "react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import { motion } from "framer-motion";

import { useCart } from "@/components/cart/CartProvider";
import { PaymentMethodWidget } from "@/components/cart/PaymentMethodWidget";
import { MockCardForm } from "@/components/cart/MockCardForm";

/* -------------------------------------------------------------------------- */
/* Utilities                                                                  */
/* -------------------------------------------------------------------------- */

const formatUGX = new Intl.NumberFormat("en-UG", {
  style: "currency",
  currency: "UGX",
  maximumFractionDigits: 0,
}).format;

function clamp(n: number, min: number, max: number) {
  return Math.min(max, Math.max(min, n));
}

function getProductImage(item: unknown): string | null {
  if (!item || typeof item !== "object") return null;

  const candidate = item as {
    image?: unknown;
    heroImage?: unknown;
    thumbnail?: unknown;
  };

  if (typeof candidate.image === "string") return candidate.image;
  if (typeof candidate.heroImage === "string") return candidate.heroImage;
  if (typeof candidate.thumbnail === "string") return candidate.thumbnail;

  return null;
}

/* -------------------------------------------------------------------------- */
/* Design Components (Afro-Luxe System)                                       */
/* -------------------------------------------------------------------------- */

/**
 * A decorative separator inspired by woven textile patterns.
 */
/**
 * Customized Quantity Stepper
 * Style: Architectural, high contrast, sharp edges.
 */
type QuantityStepperProps = {
  value: number;
  min?: number;
  max?: number;
  label: string;
  onChange: (n: number) => void;
};

function QuantityStepper({
  value,
  min = 1,
  max = 99,
  label,
  onChange,
}: QuantityStepperProps) {
  const atMin = value <= min;
  const atMax = value >= max;

  return (
    <div
      aria-label={label}
      className="inline-flex h-10 items-center border border-[#2D2A26] bg-white"
    >
      <button
        type="button"
        disabled={atMin}
        className="flex h-full w-10 items-center justify-center text-lg font-light text-[#2D2A26] transition-colors hover:bg-[#EAE5D8] disabled:opacity-30"
        onClick={() => onChange(clamp(value - 1, min, max))}
      >
        −
      </button>

      <span className="flex h-full w-10 items-center justify-center border-x border-[#2D2A26]/10 bg-[#F9F7F2] text-sm font-medium tabular-nums text-[#2D2A26]">
        {value}
      </span>

      <button
        type="button"
        disabled={atMax}
        className="flex h-full w-10 items-center justify-center text-lg font-light text-[#2D2A26] transition-colors hover:bg-[#EAE5D8] disabled:opacity-30"
        onClick={() => onChange(clamp(value + 1, min, max))}
      >
        +
      </button>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Cart Page Logic                                                            */
/* -------------------------------------------------------------------------- */

export default function CartPage() {
  const { data: session, status } = useSession();
  const { items, updateQty, removeFromCart, clearCart } = useCart();

  const [phone, setPhone] = React.useState("");
  const [notes, setNotes] = React.useState("");
  const [placing, setPlacing] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [successOrderNumber] = React.useState<string | null>(null);

  const resetTimerRef = React.useRef<NodeJS.Timeout | null>(null);
  const lastOrderRef = React.useRef<string | null>(null);

  const hasItems = items.length > 0;

  const subtotal = React.useMemo(() => {
    return items.reduce((sum, i) => {
      const price = Number(i.price) || 0;
      const qty = Number(i.quantity) || 0;
      return sum + price * qty;
    }, 0);
  }, [items]);

  const total = subtotal;

  /* ------------------------------ Effects ------------------------------ */

  React.useEffect(() => {
    if (!successOrderNumber) return;
    if (successOrderNumber === lastOrderRef.current) return;
    lastOrderRef.current = successOrderNumber;

    if (resetTimerRef.current) {
      clearTimeout(resetTimerRef.current);
      resetTimerRef.current = null;
    }

    resetTimerRef.current = setTimeout(() => {
      clearCart();
      setPhone("");
      setNotes("");
      resetTimerRef.current = null;
      void fetch("/api/cart/clear", { method: "POST" }).catch(() => { });
    }, 5000);
  }, [successOrderNumber, clearCart]);

  React.useEffect(() => {
    return () => {
      if (resetTimerRef.current) clearTimeout(resetTimerRef.current);
    };
  }, []);

  /* ------------------------------ Handlers ------------------------------ */

  async function handleCheckout(cardData: { last4: string }) {
    setError(null);

    if (!hasItems) {
      setError("Your cart is empty.");
      return;
    }

    if (!phone || phone.trim().length < 7) {
      setError("Please provide a valid mobile number for delivery coordination.");
      return;
    }

    setPlacing(true);

    try {
      const res = await fetch("/api/checkout/mock", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          phone: phone.trim(),
          notes: notes || null,
          cardLast4: cardData.last4,
          items: items.map((i) => ({
            id: i.id,
            quantity: i.quantity,
            variant: i.variant ?? null,
            sku: i.sku ?? null,
          })),
        }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => null);
        throw new Error(
          data?.error || `Unable to initiate checkout (Code ${res.status}).`
        );
      }

      const data = await res.json();
      // Redirect to success page with order ID
      window.location.href = `/cart/success?orderId=${data.orderId}`;
    } catch (e: unknown) {
      const message =
        e instanceof Error ? e.message : "An unexpected error occurred.";
      setError(message);
    } finally {
      setPlacing(false);
    }
  }

  const isLoadingSession = status === "loading";
  const isAuthenticated = !!session?.user;

  /* ------------------------------- Render -------------------------------------- */

  return (
    <motion.main
      id="content"
      className="min-h-screen bg-[#F9F7F2] text-[#2D2A26]"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.4, ease: "easeOut" }}
    >
      {/* Decorative Top Border mimicking woven fabric */}
      <section className="mx-auto max-w-screen-xl px-6 py-16 md:px-12 md:py-24">
        {/* Header ----------------------------------------------------------- */}
        <header className="mb-16 flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <div className="space-y-2">
            <span className="block text-xs font-bold uppercase tracking-[0.25em] text-[#C05621]">
              Your Selection
            </span>
            <h1 className="font-serif text-5xl font-medium leading-tight tracking-tight text-[#2D2A26] md:text-6xl">
              Shopping Cart
            </h1>
          </div>

          <Link
            href="/shop"
            className="group flex items-center gap-2 border-b border-transparent pb-1 text-xs uppercase tracking-[0.15em] text-[#2D2A26]/70 transition-all hover:border-[#C05621] hover:text-[#C05621]"
          >
            <span>← Continue Browsing</span>
          </Link>
        </header>

        {/* Empty State ----------------------------------------------------------- */}
        {!hasItems && !successOrderNumber && (
          <motion.div
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            className="mx-auto max-w-lg border border-dashed border-[#C05621]/30 bg-[#EAE5D8]/30 px-12 py-20 text-center"
          >
            <div className="mx-auto mb-6 h-12 w-12 rounded-full bg-[#EAE5D8] text-2xl leading-[3rem]">
              ∅
            </div>
            <p className="mb-8 font-serif text-xl text-[#2D2A26]">
              Your basket is currently empty.
            </p>
            <Link
              href="/shop"
              className="inline-block bg-[#2D2A26] px-8 py-4 text-xs uppercase tracking-widest text-[#F9F7F2] transition-transform hover:scale-105 hover:bg-[#C05621]"
            >
              Explore Collection
            </Link>
          </motion.div>
        )}

        {/* Success Notice -------------------------------------------------------- */}
        {successOrderNumber && (
          <div className="mb-12 border-l-4 border-[#C05621] bg-[#EAE5D8]/50 p-8">
            <h3 className="font-serif text-2xl text-[#2D2A26]">
              Order Confirmed
            </h3>
            <p className="mt-2 text-sm text-[#2D2A26]/80">
              Ref: <span className="font-mono">{successOrderNumber}</span>
            </p>
            <p className="mt-4 text-xs uppercase tracking-wider text-[#C05621]">
              We will contact you shortly.
            </p>
          </div>
        )}

        {/* Cart Content ---------------------------------------------------------- */}
        {hasItems && (
          <div className="grid gap-16 lg:grid-cols-[1fr_400px]">
            {/* Items List ------------------------------------------------------- */}
            <div className="space-y-0">
              <div className="mb-4 hidden grid-cols-[1.5fr_1fr_1fr_1fr] border-b border-[#2D2A26] pb-4 text-[10px] uppercase tracking-[0.2em] text-[#2D2A26]/60 md:grid">
                <span>Product</span>
                <span className="text-center">Price</span>
                <span className="text-center">Quantity</span>
                <span className="text-right">Total</span>
              </div>

              <ul className="divide-y divide-[#2D2A26]/10">
                {items.map((item) => {
                  const lineTotal =
                    (Number(item.price) || 0) * (Number(item.quantity) || 0);
                  const productImage = getProductImage(item);

                  return (
                    <li
                      key={`${item.id}-${item.variant ?? "def"}`}
                      className="py-8"
                    >
                      <div className="flex flex-col gap-6 md:grid md:grid-cols-[1.5fr_1fr_1fr_1fr] md:items-center">
                        {/* Product Info */}
                        <div className="flex items-start gap-6">
                          {productImage && (
                            <div className="relative h-24 w-20 shrink-0 overflow-hidden bg-[#EAE5D8]">
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img
                                src={productImage}
                                alt={item.name}
                                className="h-full w-full object-cover mix-blend-multiply"
                              />
                            </div>
                          )}
                          <div>
                            <p className="font-serif text-lg leading-tight text-[#2D2A26]">
                              {item.name}
                            </p>
                            {item.variant && (
                              <p className="mt-1 text-xs uppercase tracking-wider text-[#C05621]">
                                {item.variant}
                              </p>
                            )}
                            {item.sku && (
                              <p className="mt-1 font-mono text-[10px] text-[#2D2A26]/50">
                                {item.sku}
                              </p>
                            )}
                            <button
                              onClick={() =>
                                removeFromCart(
                                  item.id,
                                  item.variant ?? null,
                                  item.sku ?? null
                                )
                              }
                              className="mt-4 text-[10px] uppercase tracking-widest text-[#2D2A26]/50 underline decoration-1 underline-offset-4 transition-colors hover:text-red-700"
                            >
                              Remove
                            </button>
                          </div>
                        </div>

                        {/* Price (Desktop) */}
                        <div className="hidden text-center font-medium text-[#2D2A26]/80 md:block">
                          {formatUGX(item.price)}
                        </div>

                        {/* Quantity */}
                        <div className="flex justify-center">
                          <QuantityStepper
                            value={Number(item.quantity)}
                            label={`Qty ${item.name}`}
                            onChange={(n) =>
                              updateQty(
                                item.id,
                                n,
                                item.variant ?? null,
                                item.sku ?? null
                              )
                            }
                          />
                        </div>

                        {/* Total */}
                        <div className="flex items-center justify-between md:block md:text-right">
                          <span className="text-xs font-bold uppercase md:hidden">
                            Total
                          </span>
                          <span className="font-serif text-lg font-medium text-[#2D2A26]">
                            {formatUGX(lineTotal)}
                          </span>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>

            {/* Summary Panel ----------------------------------------------------- */}
            <aside className="h-fit bg-[#EAE5D8] px-8 py-10">
              <h2 className="mb-8 border-b border-[#2D2A26]/10 pb-4 font-serif text-2xl text-[#2D2A26]">
                Order Summary
              </h2>

              <dl className="space-y-4 text-sm text-[#2D2A26]">
                <div className="flex justify-between">
                  <dt className="text-[#2D2A26]/70">Subtotal</dt>
                  <dd className="font-medium">{formatUGX(subtotal)}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-[#2D2A26]/70">Shipping</dt>
                  <dd className="text-xs uppercase tracking-wider">
                    Calculated at Checkout
                  </dd>
                </div>
                <div className="flex justify-between text-lg font-medium">
                  <dt className="font-serif">Total</dt>
                  <dd>{formatUGX(total)}</dd>
                </div>
              </dl>

              <div className="mt-10 space-y-6">
                {/* Input Fields with "Underline" style rather than boxy style */}
                <div className="group relative">
                  <input
                    id="checkout-phone"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    type="tel"
                    placeholder=" "
                    className="peer w-full border-b-2 border-[#2D2A26]/20 bg-transparent py-2 text-sm text-[#2D2A26] placeholder-transparent focus:border-[#C05621] focus:outline-none"
                  />
                  <label
                    htmlFor="checkout-phone"
                    className="absolute -top-3.5 left-0 text-[10px] uppercase tracking-widest text-[#2D2A26]/60 transition-all peer-placeholder-shown:top-2 peer-placeholder-shown:text-xs peer-placeholder-shown:text-[#2D2A26]/40 peer-focus:-top-3.5 peer-focus:text-[10px] peer-focus:text-[#C05621]"
                  >
                    Mobile Number (Required)
                  </label>
                </div>

                <div className="group relative">
                  <textarea
                    id="checkout-notes"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder=" "
                    rows={2}
                    className="peer w-full resize-none border-b-2 border-[#2D2A26]/20 bg-transparent py-2 text-sm text-[#2D2A26] placeholder-transparent focus:border-[#C05621] focus:outline-none"
                  />
                  <label
                    htmlFor="checkout-notes"
                    className="absolute -top-3.5 left-0 text-[10px] uppercase tracking-widest text-[#2D2A26]/60 transition-all peer-placeholder-shown:top-2 peer-placeholder-shown:text-xs peer-placeholder-shown:text-[#2D2A26]/40 peer-focus:-top-3.5 peer-focus:text-[10px] peer-focus:text-[#C05621]"
                  >
                    Notes (Delivery Instructions)
                  </label>
                </div>

                <div className="pt-4">
                  <PaymentMethodWidget amount={total} currency="UGX" />
                  <p className="mt-2 text-center text-[10px] uppercase tracking-widest text-[#2D2A26]/60">
                    Secured by Jwara Studio
                  </p>
                </div>

                {/* Auth & Error States */}
                <div className="min-h-[1.5rem]">
                  {isLoadingSession && (
                    <p className="animate-pulse text-[10px] uppercase tracking-widest text-[#2D2A26]/50">
                      Verifying Account...
                    </p>
                  )}
                  {!isLoadingSession && !isAuthenticated && (
                    <p className="text-xs text-[#2D2A26]/80">
                      Please{" "}
                      <Link
                        href="/login"
                        className="font-bold text-[#C05621] underline decoration-1 underline-offset-2"
                      >
                        Sign In
                      </Link>{" "}
                      to complete purchase.
                    </p>
                  )}
                  {error && (
                    <p
                      className="border-l-2 border-red-600 pl-3 text-xs font-medium text-red-700"
                      role="alert"
                    >
                      {error}
                    </p>
                  )}
                </div>

                {/* Checkout Form */}
                <div className="mt-8">
                  <MockCardForm
                    onSubmit={handleCheckout}
                    isProcessing={placing}
                  />
                </div>

                <p className="text-center text-[10px] text-[#2D2A26]/50">
                  By proceeding, you agree to our terms of service.
                </p>
              </div>
            </aside>
          </div>
        )}
      </section>
    </motion.main>
  );
}