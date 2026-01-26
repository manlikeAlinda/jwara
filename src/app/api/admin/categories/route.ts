// src/app/api/admin/categories/route.ts
import { NextResponse } from "next/server";
import { ZodError } from "zod";

import { requireCatalogPermission } from "@/modules/identity/server/requireCatalogPermission";
import {
  listAdminCategories,
  createAdminCategory,
} from "@/modules/catalog/adminCategoryService";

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
    const items = await listAdminCategories();
    return NextResponse.json({ items });
  } catch (err: unknown) {
    const perm = handlePermissionError(err);
    if (perm) return perm;
    return handleUnknownError("GET /api/admin/categories error", err);
  }
}

export async function POST(req: Request) {
  try {
    await requireCatalogPermission("write");
    const body = await req.json();
    const created = await createAdminCategory(body);
    return NextResponse.json({ item: created }, { status: 201 });
  } catch (err: unknown) {
    if (err instanceof ZodError) {
      return NextResponse.json(
        { error: "Validation failed", issues: err.issues },
        { status: 400 },
      );
    }
    const perm = handlePermissionError(err);
    if (perm) return perm;
    return handleUnknownError("POST /api/admin/categories error", err);
  }
}
