// src/app/api/storefront/products/[id]/route.ts
import { NextResponse } from "next/server";
import {
  getStorefrontProductById,
  type StorefrontProductDetail,
} from "@/modules/catalog/storefrontProductService";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function GET(
  _req: Request,
  context: RouteContext,
): Promise<NextResponse> {
  // ✅ await params before using id
  const { id } = await context.params;

  try {
    const item: StorefrontProductDetail | null = await getStorefrontProductById(
      id,
    );

    if (!item) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }

    return NextResponse.json({ item });
  } catch (err) {
    console.error("Storefront product detail error", err);
    return NextResponse.json(
      { error: "Unable to load product" },
      { status: 500 },
    );
  }
}
