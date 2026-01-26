// src/app/api/admin/products/[id]/route.ts
import { NextResponse } from "next/server";
import { ZodError } from "zod";

import { requireCatalogPermission } from "@/modules/identity/server/requireCatalogPermission";
import {
  getAdminProduct,
  updateAdminProduct,
  deleteAdminProduct,
} from "@/modules/catalog/adminProductService";

type RouteParams = { params: Promise<{ id: string }> };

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

export async function GET(_req: Request, { params }: RouteParams) {
  const { id } = await params;
  try {
    await requireCatalogPermission("read");
    const item = await getAdminProduct(id);
    if (!item) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }
    return NextResponse.json({ item });
  } catch (err: unknown) {
    const permRes = handlePermissionError(err);
    if (permRes) return permRes;
    return handleUnknownError(
      `GET /api/admin/products/${id} error`,
      err,
    );
  }
}

export async function PUT(req: Request, { params }: RouteParams) {
  const { id } = await params;
  try {
    await requireCatalogPermission("write");
    const json = await req.json();
    const updated = await updateAdminProduct(id, json);
    // Your client just reloads products and ignores this body,
    // but we return it for completeness.
    return NextResponse.json({ item: updated });
  } catch (err: unknown) {
    if (err instanceof ZodError) {
      return NextResponse.json(
        { error: "Validation failed", issues: err.issues },
        { status: 400 },
      );
    }

    const permRes = handlePermissionError(err);
    if (permRes) return permRes;

    return handleUnknownError(
      `PUT /api/admin/products/${id} error`,
      err,
    );
  }
}

export async function DELETE(_req: Request, { params }: RouteParams) {
  const { id } = await params;
  try {
    await requireCatalogPermission("write");
    await deleteAdminProduct(id);
    return new NextResponse(null, { status: 204 });
  } catch (err: unknown) {
    const permRes = handlePermissionError(err);
    if (permRes) return permRes;
    return handleUnknownError(
      `DELETE /api/admin/products/${id} error`,
      err,
    );
  }
}
