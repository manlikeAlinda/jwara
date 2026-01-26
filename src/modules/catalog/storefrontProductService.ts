import { prisma } from "@/lib/db";

/**
 * Lightweight output for listing products on the storefront (cards, grids, etc.).
 */
export type StorefrontProduct = {
  id: string;
  title: string;
  priceUgx: number;
  heroImage: string | null;
  isFeatured: boolean;
  categorySlug: string | null;
  categoryName: string | null;
  tagSlugs: string[];
};

/**
 * Richer output for a single product detail page.
 */
export type StorefrontProductDetail = {
  id: string;
  title: string;
  priceUgx: number;
  heroImage: string | null;
  isFeatured: boolean;
  productDetails: string | null;
  careMaterials: string | null;
  shippingInformation: string | null;
  galleryImages: string[] | null;
  byline: string | null;
  createdAt: string | null;
};

/**
 * List products for the storefront (home / shop grid).
 * - Only ACTIVE products.
 * - Optional featured-only filter.
 * - Minimal select, no heavy joins.
 */
export async function listStorefrontProducts(opts?: {
  featuredOnly?: boolean;
}): Promise<StorefrontProduct[]> {
  const featuredOnly = !!opts?.featuredOnly;

  const rows = await prisma.product.findMany({
    where: {
      status: "ACTIVE",
      ...(featuredOnly ? { isFeatured: true } : {}),
    },
    select: {
      id: true,
      title: true,
      priceUgx: true,
      heroImage: true,
      isFeatured: true,
      byline: true,
      categories: {
        select: {
          category: {
            select: {
              slug: true,
              name: true,
            },
          },
        },
        take: 1, // one primary category is enough for filtering / label
      },
      tags: {
        select: {
          tag: {
            select: {
              slug: true,
            },
          },
        },
      },
    },
    orderBy: {
      updatedAt: "desc",
    },
  });

  return rows.map((p) => {
    const primaryCategory = p.categories[0]?.category;
    const tagSlugs = p.tags.map((t) => t.tag.slug);

    return {
      id: p.id,
      title: p.title,
      priceUgx: p.priceUgx,
      heroImage: p.heroImage,
      isFeatured: !!p.isFeatured,
      categorySlug: primaryCategory?.slug ?? null,
      categoryName: primaryCategory?.name ?? null,
      tagSlugs,
    };
  });
}

/**
 * Get a single product suitable for the product detail page.
 * - Only ACTIVE products.
 * - Pulls a sorted gallery from ProductImage.
 */
export async function getStorefrontProductById(
  id: string,
): Promise<StorefrontProductDetail | null> {
  const p = await prisma.product.findFirst({
    where: {
      id,
      status: "ACTIVE",
    },
    select: {
      id: true,
      title: true,
      priceUgx: true,
      heroImage: true,
      isFeatured: true,
      productDetails: true,
      careMaterials: true,
      shippingInformation: true,
      byline: true,
      createdAt: true,
      images: {
        select: {
          url: true,
        },
        orderBy: {
          sortOrder: "asc",
        },
      },
    },
  });

  if (!p) return null;

  const galleryImages =
    p.images && p.images.length > 0 ? p.images.map((img) => img.url) : null;

  return {
    id: p.id,
    title: p.title,
    priceUgx: p.priceUgx,
    heroImage: p.heroImage,
    isFeatured: !!p.isFeatured,
    productDetails: p.productDetails ?? null,
    careMaterials: p.careMaterials ?? null,
    shippingInformation: p.shippingInformation ?? null,
    galleryImages,
    byline: p.byline ?? null,
    createdAt: p.createdAt ? p.createdAt.toISOString() : null,
  };
}
