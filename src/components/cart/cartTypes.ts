// src/components/cart/cartTypes.ts

export type CartLine = {
  id: string;          // product id
  title: string;
  sku?: string;
  href: string;        // link to PDP
  img: string;
  variant?: string;    // e.g. "Size M / Gold"
  price: number;       // unit price in UGX
  qty: number;         // 1–99
  subscriptionPrice?: number;
};
