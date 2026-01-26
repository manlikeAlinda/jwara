// src/lib/products.ts

// A single stat line on the card (e.g. "Sizes · S–XL")
export type ProductStat = {
  label: string;
  value: string;
};

// Core product model used in shop + featured cards
export type Product = {
  id: string;
  title: string;
  /** Display price, e.g. "UGX 445,000" */
  price: string;
  /** Path/URL to product hero image */
  img: string;
  /** Category / tag slugs for filtering */
  cats: string[];
  /** Used for the little “Prime” / featured badge */
  prime?: boolean;
  /** Up to three stat rows under the card image */
  stats?: ProductStat[];
  /** Small footer/meta line, e.g. "By @jwara" */
  byline?: string;
};
