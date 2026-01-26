// src/app/api/orders/[id]/route.ts

import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import type { PrismaClient } from "@prisma/client";

import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/db";
import type { AppUser } from "@/modules/identity/domain/principal";

type PatchBody = {
  status?:
  | "Pending"
  | "Processing"
  | "Shipped"
  | "Delivered"
  | "Cancelled"
  | "Refunded";
  paymentStatus?: "UNPAID" | "PENDING" | "PAID" | "FAILED" | "REFUNDED";
  paymentRef?: string | null;
  notes?: string | null;
};

type DbOrderResult = {
  id: string;
};

type OrderDelegate = {
  update: (args: unknown) => Promise<DbOrderResult>;
  delete: (args: unknown) => Promise<DbOrderResult>;
};

// extend Prisma client locally so TS knows `order` exists (and has update/delete)
const db = prisma as PrismaClient & {
  order: OrderDelegate;
};

function mapUiStatusToDb(status: PatchBody["status"]): string | undefined {
  if (!status) return undefined;
  switch (status) {
    case "Pending":
      return "PENDING";
    case "Processing":
      return "PROCESSING";
    case "Shipped":
      return "SHIPPED";
    case "Delivered":
      return "DELIVERED";
    case "Cancelled":
      return "CANCELLED";
    case "Refunded":
      return "REFUNDED";
    default:
      return undefined;
  }
}

/* ────────────────────────────────────────────────────────────
   PATCH /api/orders/[id]  — update status/payment/notes
──────────────────────────────────────────────────────────── */

export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;

  const session = await getServerSession(authOptions);
  const user = session?.user as AppUser | undefined;

  if (!user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const roles = new Set(user.roles ?? []);
  if (!roles.has("Administrator")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  let body: PatchBody;
  try {
    body = (await req.json()) as PatchBody;
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON payload." },
      { status: 400 },
    );
  }

  const data: Record<string, unknown> = {};

  const dbStatus = mapUiStatusToDb(body.status);
  if (dbStatus) {
    data.status = dbStatus;
  }

  if (body.paymentStatus) {
    data.paymentStatus = body.paymentStatus;
  }
  if (body.paymentRef !== undefined) {
    data.paymentRef = body.paymentRef;
  }
  if (body.notes !== undefined) {
    data.notes = body.notes;
  }

  if (Object.keys(data).length === 0) {
    return NextResponse.json(
      { error: "No valid fields to update." },
      { status: 400 },
    );
  }

  const updated = await db.order.update({
    where: { id },
    data,
  });

  return NextResponse.json({ ok: true, id: updated.id }, { status: 200 });
}

/* ────────────────────────────────────────────────────────────
   DELETE /api/orders/[id]  — hard delete order
──────────────────────────────────────────────────────────── */

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;

  const session = await getServerSession(authOptions);
  const user = session?.user as AppUser | undefined;

  if (!user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const roles = new Set(user.roles ?? []);
  if (!roles.has("Administrator")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  if (!id) {
    return NextResponse.json(
      { error: "Missing order id." },
      { status: 400 },
    );
  }

  try {
    // If your Prisma schema has ON DELETE CASCADE from OrderItem -> Order,
    // this delete is enough. Otherwise, delete related OrderItem rows first.
    const deleted = await db.order.delete({
      where: { id },
    });

    return NextResponse.json(
      { ok: true, id: deleted.id },
      { status: 200 },
    );
  } catch {
    return NextResponse.json(
      { error: "Failed to delete order." },
      { status: 500 },
    );
  }
}
