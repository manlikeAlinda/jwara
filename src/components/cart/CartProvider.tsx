// src/components/cart/CartProvider.tsx
"use client";

import React, {
  createContext,
  useContext,
  useReducer,
  useMemo,
  ReactNode,
  useCallback,
  useState,
  useEffect,
} from "react";

type CartItem = {
  id: string;
  name: string;
  price: number;
  quantity: number;
  variant?: string | null; // e.g. "Size M"
  sku?: string | null;
};

type CartState = {
  items: CartItem[];
};

type AddToCartPayload = {
  id: string;
  name: string;
  price: number;
  quantity?: number;
  variant?: string | null;
  sku?: string | null;
};

type CartAction =
  | { type: "ADD_ITEM"; payload: AddToCartPayload }
  | { type: "REMOVE_ITEM"; payload: { id: string; variant?: string | null; sku?: string | null } }
  | { type: "CLEAR_CART" }
  | { type: "SET_CART"; payload: CartState }
  | { type: "UPDATE_QTY"; payload: { id: string; quantity: number; variant?: string | null; sku?: string | null } };


type CartContextValue = {
  items: CartItem[];
  totalItems: number;
  addToCart: (payload: AddToCartPayload) => void;
  removeFromCart: (id: string, variant?: string | null, sku?: string | null) => void;
  clearCart: () => void;
  updateQty: (id: string, quantity: number, variant?: string | null, sku?: string | null) => void;
};

const CartContext = createContext<CartContextValue | undefined>(undefined);

const initialState: CartState = {
  items: [],
};

function sameVariant(a?: string | null, b?: string | null) {
  return (a ?? null) === (b ?? null);
}

function sameSku(a?: string | null, b?: string | null) {
  return (a ?? null) === (b ?? null);
}

function cartReducer(state: CartState, action: CartAction): CartState {
  switch (action.type) {
    case "ADD_ITEM": {
      const { id, name, price, variant, sku } = action.payload;
      const quantity = action.payload.quantity ?? 1;

      const existingIndex = state.items.findIndex(
        (item) =>
          item.id === id &&
          sameVariant(item.variant, variant) &&
          sameSku(item.sku, sku)
      );

      if (existingIndex === -1) {
        return {
          ...state,
          items: [
            ...state.items,
            {
              id,
              name,
              price,
              quantity,
              variant: variant ?? null,
              sku: sku ?? null,
            },
          ],
        };
      }

      const items = [...state.items];
      items[existingIndex] = {
        ...items[existingIndex],
        quantity: items[existingIndex].quantity + quantity,
      };
      return { ...state, items };
    }

    case "REMOVE_ITEM": {
      const { id, variant, sku } = action.payload;
      const items = state.items.filter(
        (item) =>
          !(
            item.id === id &&
            sameVariant(item.variant, variant) &&
            sameSku(item.sku, sku)
          )
      );
      return { ...state, items };
    }

    case "UPDATE_QTY": {
      const { id, quantity, variant, sku } = action.payload;
      if (quantity <= 0) {
        return {
          ...state,
          items: state.items.filter(
            (item) =>
              !(
                item.id === id &&
                sameVariant(item.variant, variant) &&
                sameSku(item.sku, sku)
              )
          ),
        };
      }
      return {
        ...state,
        items: state.items.map((item) =>
          item.id === id &&
          sameVariant(item.variant, variant) &&
          sameSku(item.sku, sku)
            ? { ...item, quantity }
            : item
        ),
      };
    }

    // CLEAR_CART, SET_CART unchanged
    default:
      return state;
  }
}


type CartProviderProps = {
  children: ReactNode;
};

type ToastState = {
  id: number;
  message: string;
} | null;

export function CartProvider({ children }: CartProviderProps) {
  const [state, dispatch] = useReducer(cartReducer, initialState);
  const [toast, setToast] = useState<ToastState>(null);

  // Restore cart from localStorage
  useEffect(() => {
    try {
      const raw =
        typeof window !== "undefined" ? localStorage.getItem("cart") : null;
      if (!raw) return;
      const parsed = JSON.parse(raw) as CartState;
      if (parsed && Array.isArray(parsed.items)) {
        dispatch({ type: "SET_CART", payload: parsed });
      }
    } catch {
      // ignore
    }
  }, []);

  // Persist cart to localStorage
  useEffect(() => {
    try {
      if (typeof window === "undefined") return;
      localStorage.setItem("cart", JSON.stringify(state));
    } catch {
      // ignore
    }
  }, [state]);

  const totalItems = useMemo(
    () =>
      state.items.reduce(
        (sum: number, item: CartItem) => sum + item.quantity,
        0
      ),
    [state.items]
  );

  const showToast = useCallback(
    (message: string) => {
      const id = Date.now();
      setToast({ id, message });

      setTimeout(() => {
        setToast((current) => (current && current.id === id ? null : current));
      }, 2500);
    },
    [setToast]
  );

const addToCart = useCallback(
  (payload: AddToCartPayload) => {
    dispatch({ type: "ADD_ITEM", payload });
    const suffix = payload.variant ? ` (${payload.variant})` : "";
    showToast(`Added "${payload.name}${suffix}" to cart`);
  },
  [showToast]
);

const removeFromCart = useCallback(
  (id: string, variant?: string | null, sku?: string | null) => {
    dispatch({ type: "REMOVE_ITEM", payload: { id, variant: variant ?? null, sku: sku ?? null } });
  },
  []
);

  const clearCart = useCallback(() => {
    dispatch({ type: "CLEAR_CART" });
  }, []);

  const updateQty = useCallback(
  (id: string, quantity: number, variant?: string | null, sku?: string | null) => {
    dispatch({
      type: "UPDATE_QTY",
      payload: { id, quantity, variant: variant ?? null, sku: sku ?? null },
    });
  },
  []
);

const value: CartContextValue = useMemo(
  () => ({
    items: state.items,
    totalItems,
    addToCart,
    removeFromCart,
    clearCart,
    updateQty,
  }),
  [state.items, totalItems, addToCart, removeFromCart, clearCart, updateQty]
);


  return (
    <CartContext.Provider value={value}>
      {children}
      {toast && (
        <div
          className="fixed right-4 bottom-4 z-[9999] rounded-md bg-black/90 px-4 py-2 text-sm text-white shadow-lg"
          role="status"
          aria-live="polite"
        >
          {toast.message}
        </div>
      )}
    </CartContext.Provider>
  );
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error("useCart must be used within a CartProvider");
  }
  return ctx;
}
