// src/app/providers.tsx
"use client";

import * as React from "react";
import { SessionProvider } from "next-auth/react";
import { CartProvider } from "@/components/cart/CartProvider";

type Props = {
  children: React.ReactNode;
};

export default function Providers({ children }: Props) {
  return (
    <SessionProvider>
      <CartProvider>{children}</CartProvider>
    </SessionProvider>
  );
}
