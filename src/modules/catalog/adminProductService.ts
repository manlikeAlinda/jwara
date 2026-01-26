/* eslint-disable @typescript-eslint/no-explicit-any */

import { prisma } from "@/lib/db";
import {
  adminProductInputSchema,
  type AdminProductInput,
  type AdminProductDTO,
} from "./adminProductDto";
import { slugify } from "./slug";

// Mirror your enum PublishStatus in Prisma
type PrismaStatus = "DRAFT" | "ACTIVE" | "ARCHIVED";

function normalizeText(value: string | undefined | null): string | null {
  if (!value) return null;
  const trimmed = value.trim();
  return trimmed.length ? trimmed : null;
}

function mapStatusToPrisma(status: AdminProductInput["status"]): PrismaStatus {
  switch (status) {
    case "Draft":
      return "DRAFT";
    case "Active":
      return "ACTIVE";
    case "Archived":
      return "ARCHIVED";
  }
}

function mapStatusFromPrisma(status: PrismaStatus): AdminProductDTO["status"] {
  switch (status) {
    case "DRAFT":
      return "Draft";
    case "ACTIVE":
      return "Active";
    case "ARCHIVED":
      return "Archived";
    default:
      return "Draft";
  }
}

/**
 * Central mapping from Prisma Product -> AdminProductDTO.
 * Now includes the three long-form text sections.
 * Also treats legacy `description` as a fallback for `productDetails`.
 */
export function toAdminProductDTO(p: any): AdminProductDTO {
  const primaryVariant = p.variants?.[0];

  const productDetails: string | null =
    p.productDetails ?? p.description ?? null;

  return {
    id: p.id,
    title: p.title,
    status: mapStatusFromPrisma(p.status as PrismaStatus),
    category: p.categories?.[0]?.category?.name ?? undefined,
    tags: (p.tags ?? []).map((pt: any) => pt.tag.label),
    price: primaryVariant?.priceUgx ?? p.priceUgx,
    cost: primaryVariant?.costUgx ?? p.costUgx ?? undefined,
    variants: (p.variants ?? []).map((v: any) => ({
      id: v.id,
      title: v.title,
      sku: v.sku,
      price: v.priceUgx ?? p.priceUgx,
      cost: v.costUgx ?? p.costUgx ?? undefined,
      inventory: {
        track: v.trackInventory,
        qty: v.qtyOnHand,
        reorderPoint: v.reorderPoint ?? undefined,
      },
    })),
    imageUrl: p.heroImage ?? undefined,

    productDetails: productDetails ?? undefined,
    careMaterials: p.careMaterials ?? undefined,
    shippingInformation: p.shippingInformation ?? undefined,

    isFeatured: !!p.isFeatured,


    updatedAt: p.updatedAt.toISOString(),
  };
}

async function applyCategoriesAndTags(
  db: any,
  productId: string,
  category: string | undefined,
  tags: string[],
) {
  // Primary category
  if (category && category.trim()) {
    const slug = slugify(category);
    const name = category.trim();

    const cat = await db.category.upsert({
      where: { slug },
      update: { name },
      create: { slug, name },
    });

    await db.productCategory.deleteMany({ where: { productId } });
    await db.productCategory.create({
      data: { productId, categoryId: cat.id },
    });
  }

  // Tags
  await db.productTag.deleteMany({ where: { productId } });

  for (const raw of tags) {
    const label = raw.trim();
    if (!label) continue;

    const slug = slugify(label);
    const tag = await db.tag.upsert({
      where: { slug },
      update: { label },
      create: { slug, label },
    });

    await db.productTag.create({
      data: { productId, tagId: tag.id },
    });
  }
}

export async function listAdminProducts(): Promise<AdminProductDTO[]> {
  const db = prisma as any;

  const rows = await db.product.findMany({
    include: {
      variants: true,
      categories: { include: { category: true } },
      tags: { include: { tag: true } },
    },
    orderBy: { updatedAt: "desc" },
  });

  return rows.map((p: any) => toAdminProductDTO(p));
}

export async function getAdminProduct(
  id: string,
): Promise<AdminProductDTO | null> {
  const db = prisma as any;

  const p = await db.product.findUnique({
    where: { id },
    include: {
      variants: true,
      categories: { include: { category: true } },
      tags: { include: { tag: true } },
    },
  });

  return p ? toAdminProductDTO(p) : null;
}

export async function createAdminProduct(
  inputRaw: unknown,
): Promise<AdminProductDTO> {
  const input = adminProductInputSchema.parse(inputRaw);
  const primaryVariant = input.variants[0];

  const slugBase = slugify(input.title);
  const slug = `${slugBase}-${Date.now().toString(36)}`;

  const created = await prisma.$transaction(async (tx) => {
    const dbTx = tx as any;

const normalizedProductDetails = normalizeText(input.productDetails);
const normalizedCare = normalizeText(input.careMaterials);
const normalizedShipping = normalizeText(input.shippingInformation);

const product = await dbTx.product.create({
  data: {
    slug,
    title: input.title.trim(),

    description: normalizedProductDetails
      ? normalizedProductDetails.slice(0, 191)
      : null,

    productDetails: normalizedProductDetails,
    careMaterials: normalizedCare,
    // 👇 Correct Prisma field name
    shippingInformation: normalizedShipping,

    priceUgx: input.price,
    costUgx: input.cost ?? null,
    heroImage: input.imageUrl ?? null,

    // 👇 Single, clean assignment
    isFeatured: input.isFeatured ?? false,

    prime: false,
    byline: null,
    status: mapStatusToPrisma(input.status),

    variants: {
      create: {
        title: primaryVariant.title,
        sku: primaryVariant.sku,
        priceUgx: primaryVariant.price,
        costUgx: primaryVariant.cost ?? null,
        trackInventory: primaryVariant.inventory.track,
        qtyOnHand: primaryVariant.inventory.qty,
        reorderPoint: primaryVariant.inventory.reorderPoint ?? 0,
      },
    },
  },
  include: {
    variants: true,
    categories: { include: { category: true } },
    tags: { include: { tag: true } },
  },
});


    await applyCategoriesAndTags(dbTx, product.id, input.category, input.tags);

    const withTaxonomy = await dbTx.product.findUnique({
      where: { id: product.id },
      include: {
        variants: true,
        categories: { include: { category: true } },
        tags: { include: { tag: true } },
      },
    });

    return withTaxonomy!;
  });

  return toAdminProductDTO(created);
}


export async function updateAdminProduct(
  id: string,
  inputRaw: unknown,
): Promise<AdminProductDTO> {
  const parsed = adminProductInputSchema.parse(inputRaw);
  const input: AdminProductInput = { ...parsed, id };
  const primaryVariant = input.variants[0];

  const updated = await prisma.$transaction(async (tx) => {
    const dbTx = tx as any;

    const normalizedProductDetails = normalizeText(input.productDetails);
    const normalizedCare = normalizeText(input.careMaterials);
    const normalizedShipping = normalizeText(input.shippingInformation);

    await dbTx.product.update({
      where: { id },
      data: {
        title: input.title.trim(),

        description: normalizedProductDetails
          ? normalizedProductDetails.slice(0, 191)
          : null,

        productDetails: normalizedProductDetails,
        careMaterials: normalizedCare,
        // 👇 Correct field
        shippingInformation: normalizedShipping,

        priceUgx: input.price,
        costUgx: input.cost ?? null,
        heroImage: input.imageUrl ?? null,
        status: mapStatusToPrisma(input.status),

        isFeatured: input.isFeatured ?? false,
      },
    });


    await dbTx.productVariant.deleteMany({ where: { productId: id } });
    await dbTx.productVariant.create({
      data: {
        productId: id,
        title: primaryVariant.title,
        sku: primaryVariant.sku,
        priceUgx: primaryVariant.price,
        costUgx: primaryVariant.cost ?? null,
        trackInventory: primaryVariant.inventory.track,
        qtyOnHand: primaryVariant.inventory.qty,
        reorderPoint: primaryVariant.inventory.reorderPoint ?? 0,
      },
    });

    await applyCategoriesAndTags(dbTx, id, input.category, input.tags);

    const fresh = await dbTx.product.findUnique({
      where: { id },
      include: {
        variants: true,
        categories: { include: { category: true } },
        tags: { include: { tag: true } },
      },
    });

    return fresh!;
  });

  return toAdminProductDTO(updated);
}


export async function deleteAdminProduct(id: string): Promise<void> {
  const db = prisma as any;
  await db.product.delete({ where: { id } });
}
