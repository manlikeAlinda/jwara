// src/app/page.tsx

import Hero from "@/components/Hero";
import ProductsSection from "@/components/home/ProductsSection";
import type { Product as CardProduct } from "@/lib/products";
import {
  listStorefrontProducts,
  type StorefrontProduct,
} from "@/modules/catalog/storefrontProductService";

/* =============================================================================
   Helpers
   ========================================================================== */

/**
 * Format UGX price for display.
 */
function formatPriceUgx(amount: number): string {
  return `UGX ${amount.toLocaleString("en-UG", { maximumFractionDigits: 0 })}`;
}

/**
 * Map the storefront service shape into the card view model used
 * by the home page product grid.
 */
function mapStorefrontToCard(p: StorefrontProduct): CardProduct {
  return {
    id: p.id,
    title: p.title,
    price: formatPriceUgx(p.priceUgx),
    img: p.heroImage ?? "/placeholder-product.jpg",
    cats: p.categorySlug ? [p.categorySlug] : [],
    prime: p.isFeatured,
    stats: undefined,
    byline: p.categoryName ?? undefined,
  };
}

/* =============================================================================
   Data loading
   ========================================================================== */

/**
 * Load featured products directly from the catalog service.
 * No internal HTTP hop; this runs on the server.
 */
async function loadFeaturedProducts(): Promise<CardProduct[]> {
  const items = await listStorefrontProducts({ featuredOnly: true });
  return items.map(mapStorefrontToCard);
}

// Uncomment and tune once you’re ready to cache the homepage.
// export const revalidate = 60;

/* =============================================================================
   Page (server component)
   ========================================================================== */

export default async function HomePage() {
  const items = await loadFeaturedProducts();

  return (
    <main className="bg-[var(--brand-bg)]">
      {/* Hero / above-the-fold */}
      <section aria-label="Jwara hero">
        <Hero />
      </section>

      {/* Featured products grid */}
      <section aria-label="Featured products">
        <ProductsSection initialItems={items} />
      </section>
    </main>
  );
}
