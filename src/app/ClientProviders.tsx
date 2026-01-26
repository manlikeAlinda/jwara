"use client";

import * as React from "react";
import { CartProvider } from "@/components/cart/cartStore";

export function ClientProviders({ children }: { children: React.ReactNode }) {
  return <CartProvider>{children}</CartProvider>;
}
