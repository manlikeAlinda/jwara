"use client";

import * as React from "react";
import type { CartLine } from "./cartTypes";

const STORAGE_KEY = "jwara-cart-v1";

type CartContextValue = {
  lines: CartLine[];
  addItem: (line: Omit<CartLine, "qty"> & { qty?: number }) => void;
  updateQty: (id: string, qty: number) => void;
  removeLine: (id: string) => void;
  clearCart: () => void;
};

const CartContext = React.createContext<CartContextValue | undefined>(undefined);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [lines, setLines] = React.useState<CartLine[]>([]);

  // Load from localStorage on first client render
  React.useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw) as CartLine[];
      if (Array.isArray(parsed)) {
        setLines(parsed);
      }
    } catch (err) {
      console.error("Failed to load cart from localStorage", err);
    }
  }, []);

  // Persist to localStorage whenever cart changes
  React.useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(lines));
    } catch (err) {
      console.error("Failed to save cart to localStorage", err);
    }
  }, [lines]);

  const addItem = React.useCallback(
    (line: Omit<CartLine, "qty"> & { qty?: number }) => {
      const qty = line.qty ?? 1;

      setLines((prev) => {
        // Merge on product id + variant so adding same variant bumps qty
        const key = `${line.id}::${line.variant ?? ""}`;

        const existingIndex = prev.findIndex(
          (l) => `${l.id}::${l.variant ?? ""}` === key,
        );

        if (existingIndex === -1) {
          return [
            ...prev,
            {
              ...line,
              qty,
            },
          ];
        }

        const next = [...prev];
        next[existingIndex] = {
          ...next[existingIndex],
          qty: Math.min(99, next[existingIndex].qty + qty),
        };
        return next;
      });
    },
    [],
  );

  const updateQty = React.useCallback((id: string, qty: number) => {
    const clamped = Math.min(99, Math.max(1, qty));
    setLines((prev) =>
      prev.map((l) => (l.id === id ? { ...l, qty: clamped } : l)),
    );
  }, []);

  const removeLine = React.useCallback((id: string) => {
    setLines((prev) => prev.filter((l) => l.id !== id));
  }, []);

  const clearCart = React.useCallback(() => {
    setLines([]);
  }, []);

  const value = React.useMemo(
    () => ({
      lines,
      addItem,
      updateQty,
      removeLine,
      clearCart,
    }),
    [lines, addItem, updateQty, removeLine, clearCart],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const ctx = React.useContext(CartContext);
  if (!ctx) {
    throw new Error("useCart must be used within a CartProvider");
  }
  return ctx;
}
