"use client";

import React, { Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useCart } from "@/components/cart/CartProvider";

function SuccessContent() {
  const searchParams = useSearchParams();
  const orderId = searchParams.get("orderId");
  const { clearCart } = useCart();

  React.useEffect(() => {
    if (orderId) {
      clearCart();
    }
  }, [orderId, clearCart]);

  return (
    <div className="mx-auto max-w-lg border border-[#2D2A26]/10 bg-white p-12 text-center shadow-sm">
      <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-full bg-green-100 text-3xl text-green-600">
        ✓
      </div>
      <h1 className="mb-4 font-serif text-3xl text-[#2D2A26]">
        Payment Successful
      </h1>
      <p className="mb-8 text-sm text-[#2D2A26]/70">
        Thank you for your purchase. Your order has been received and is being
        processed.
      </p>

      {orderId && (
        <p className="mb-8 rounded bg-[#F9F7F2] p-4 font-mono text-xs text-[#2D2A26]">
          Order ID: {orderId}
        </p>
      )}

      <div className="flex flex-col gap-4">
        <Link
          href="/shop"
          className="block w-full bg-[#2D2A26] py-4 text-xs font-bold uppercase tracking-widest text-white transition-colors hover:bg-[#C05621]"
        >
          Continue Shopping
        </Link>
        <Link
          href="/dashboard/orders"
          className="block w-full border border-[#2D2A26] py-4 text-xs font-bold uppercase tracking-widest text-[#2D2A26] transition-colors hover:bg-[#F9F7F2]"
        >
          View My Orders
        </Link>
      </div>
    </div>
  );
}

export default function CheckoutSuccessPage() {
  return (
    <main className="min-h-screen bg-[#F9F7F2] px-6 py-24 md:px-12">
      <Suspense fallback={<div>Loading...</div>}>
        <SuccessContent />
      </Suspense>
    </main>
  );
}
