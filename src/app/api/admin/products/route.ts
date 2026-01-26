// src/app/api/admin/products/route.ts
import { NextResponse } from "next/server";
import { ZodError } from "zod";

import { requireCatalogPermission } from "@/modules/identity/server/requireCatalogPermission";
import {
  listAdminProducts,
  createAdminProduct,
} from "@/modules/catalog/adminProductService";

function handlePermissionError(err: unknown) {
  if (err instanceof Error) {
    if (err.message === "UNAUTHENTICATED") {
      return NextResponse.json({ error: "Unauthenticated" }, { status: 401 });
    }
    if (err.message === "FORBIDDEN") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
  }
  return null;
}

function handleUnknownError(context: string, err: unknown) {
  console.error(context, err);
  return NextResponse.json({ error: "Internal error" }, { status: 500 });
}

export async function GET() {
  try {
    await requireCatalogPermission("read");
    const items = await listAdminProducts();
    return NextResponse.json({ items });
  } catch (err: unknown) {
    const permRes = handlePermissionError(err);
    if (permRes) return permRes;
    return handleUnknownError("GET /api/admin/products error", err);
  }
}

export async function POST(req: Request) {
  try {
    await requireCatalogPermission("write");
    const json = await req.json();
    const created = await createAdminProduct(json);
    return NextResponse.json({ item: created }, { status: 201 });
  } catch (err: unknown) {
    if (err instanceof ZodError) {
      return NextResponse.json(
        { error: "Validation failed", issues: err.issues },
        { status: 400 },
      );
    }

    const permRes = handlePermissionError(err);
    if (permRes) return permRes;

    return handleUnknownError("POST /api/admin/products error", err);
  }
}
