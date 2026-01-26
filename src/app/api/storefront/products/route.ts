// src/app/api/storefront/products/route.ts
import { NextResponse } from "next/server";
import { listStorefrontProducts } from "@/modules/catalog/storefrontProductService";

export async function GET(req: Request) {
  try {
    const url = new URL(req.url);
    const featured = url.searchParams.get("featured");
    const featuredOnly = featured === "true";

    const items = await listStorefrontProducts({ featuredOnly });

    return NextResponse.json({ items });
  } catch (err) {
    console.error("Storefront products error", err);
    return NextResponse.json(
      { error: "Unable to load products" },
      { status: 500 },
    );
  }
}
