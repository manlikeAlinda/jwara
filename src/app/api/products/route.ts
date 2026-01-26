// src/app/api/products/route.ts
import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export async function GET() {
  try {
    const rows = await prisma.product.findMany({
      where: {
        status: "ACTIVE",       // Prisma enum
        isFeatured: true,       // only featured products on homepage
      },
      include: {
        categories: { include: { category: true } },
      },
      orderBy: { updatedAt: "desc" },
    });

    // Shape this to what your frontend needs.
    // This is a minimal example:
    const items = rows.map((p) => ({
      id: p.id,
      slug: p.slug,
      title: p.title,
      price: p.priceUgx,
      imageUrl: p.heroImage,
      category: p.categories?.[0]?.category?.name ?? null,
    }));

    return NextResponse.json({ items });
  } catch (err) {
    console.error("Error in /api/products:", err);
    return NextResponse.json(
      { error: "Unable to load products" },
      { status: 500 }
    );
  }
}
