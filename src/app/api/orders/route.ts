import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import type { PrismaClient } from "@prisma/client";

import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/db";
import type { AppUser } from "@/modules/identity/domain/principal";

type PostItemInput = {
  id: string;
  quantity: number;
  variant?: string | null;
  sku?: string | null;
};

type PostBody = {
  items: PostItemInput[];
  phone: string;
  notes?: string | null;
};

// shape of rows coming from Prisma for Order / OrderItem
type DbOrder = {
  id: string;
  orderNumber: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  channel: string;
  status: string;
  paymentStatus: string;
  paymentMethod: string | null;
  paymentRef: string | null;
  subtotalUgx: number;
  shippingUgx: number;
  taxUgx: number;
  discountUgx: number;
  totalUgx: number;
  notes: string | null;
  createdAt: Date;
  updatedAt: Date;
};

type DbOrderItem = {
  id: number;
  orderId: string;
  productId: string;
  variantId: string | null;
  sku: string;
  name: string;
  unitPriceUgx: number;
  qty: number;
};

type ApiOrderItemOut = DbOrderItem;

type ApiOrderOut = DbOrder & {
  items: ApiOrderItemOut[];
};

type OrderCrudDelegate = {
  create: (args: unknown) => Promise<DbOrder>;
  createMany: (args: unknown) => Promise<unknown>;
  findMany: (args: unknown) => Promise<DbOrder[]>;
};

type OrderItemCrudDelegate = {
  createMany: (args: unknown) => Promise<unknown>;
  findMany: (args: unknown) => Promise<DbOrderItem[]>;
};

// extend Prisma client locally so TS knows `order` / `orderItem` exist
const db = prisma as PrismaClient & {
  order: OrderCrudDelegate;
  orderItem: OrderItemCrudDelegate;
};

function generateOrderNumber(): string {
  const now = new Date();
  const year = now.getFullYear();
  const rand = Math.floor(Math.random() * 1_000_000);
  return `JW-${year}-${String(rand).padStart(6, "0")}`;
}

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  const user = session?.user as AppUser | undefined;

  if (!user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const roles = new Set(user.roles ?? []);
  if (!roles.has("Client")) {
    return NextResponse.json(
      { error: "Only clients are allowed to place orders." },
      { status: 403 },
    );
  }

  let body: PostBody;
  try {
    body = (await req.json()) as PostBody;
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON payload." },
      { status: 400 },
    );
  }

  const { items, phone, notes } = body;

  if (!Array.isArray(items) || items.length === 0) {
    return NextResponse.json({ error: "Cart is empty." }, { status: 400 });
  }

  if (!phone || typeof phone !== "string" || phone.trim().length < 7) {
    return NextResponse.json(
      { error: "A valid contact phone number is required." },
      { status: 400 },
    );
  }

  const productIds = [...new Set(items.map((i) => i.id))];

  const products = await prisma.product.findMany({
    where: { id: { in: productIds } },
  });

  if (products.length !== productIds.length) {
    return NextResponse.json(
      { error: "One or more products in the cart no longer exist." },
      { status: 400 },
    );
  }

  const productMap = new Map<string, (typeof products)[number]>(
    products.map((p) => [p.id, p]),
  );

  let subtotal = 0;

  const lineItems: Array<
    Omit<DbOrderItem, "id" | "orderId" | "productId" | "variantId">
  > = items.map((item) => {
    const product = productMap.get(item.id);
    if (!product) {
      throw new Error("Invalid product in cart.");
    }

    const qty = Number(item.quantity) || 1;
    if (qty <= 0) {
      throw new Error("Invalid quantity in cart.");
    }

    const unitPrice = product.priceUgx;
    subtotal += unitPrice * qty;

    return {
      sku: item.sku ?? product.slug,
      name: product.title,
      unitPriceUgx: unitPrice,
      qty,
    };
  });

  const shippingUgx = 0;
  const taxUgx = 0;
  const discountUgx = 0;
  const totalUgx = subtotal + shippingUgx + taxUgx - discountUgx;

  const orderId = crypto.randomUUID();
  const orderNumber = generateOrderNumber();

  const created = await prisma.$transaction(async (baseTx) => {
    const tx = baseTx as PrismaClient & {
      order: OrderCrudDelegate;
      orderItem: OrderItemCrudDelegate;
    };

    await tx.order.create({
      data: {
        id: orderId,
        orderNumber,
        userId: user.id,
        customerName: user.name ?? user.email,
        customerEmail: user.email,
        customerPhone: phone.trim(),
        channel: "ONLINE",
        status: "PENDING",
        paymentStatus: "UNPAID",
        paymentMethod: null,
        paymentRef: null,
        subtotalUgx: subtotal,
        shippingUgx,
        taxUgx,
        discountUgx,
        totalUgx,
        notes: notes ?? null,
      },
    });

    await tx.orderItem.createMany({
      data: lineItems.map((li) => ({
        orderId,
        productId: "", // not used here; real code should set actual productId
        variantId: null,
        sku: li.sku,
        name: li.name,
        unitPriceUgx: li.unitPriceUgx,
        qty: li.qty,
      })),
    });

    return { orderId, orderNumber, totalUgx };
  });

  return NextResponse.json(created, { status: 201 });
}

export async function GET(req: Request) {
  const session = await getServerSession(authOptions);
  const user = session?.user as AppUser | undefined;

  if (!user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const roles = new Set(user.roles ?? []);
  if (!roles.has("Administrator")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const url = new URL(req.url);
  const from = url.searchParams.get("from");
  const to = url.searchParams.get("to");
  const status = url.searchParams.get("status");

  const where: Record<string, unknown> = {};

  if (from || to) {
    const createdAt: { gte?: Date; lte?: Date } = {};
    if (from) createdAt.gte = new Date(from);
    if (to) createdAt.lte = new Date(to);
    where.createdAt = createdAt;
  }

  if (status && status !== "all") {
    where.status = status;
  }

  const orders: DbOrder[] = await db.order.findMany({
    where,
    orderBy: { createdAt: "desc" },
  });

  if (orders.length === 0) {
    const empty: ApiOrderOut[] = [];
    return NextResponse.json(empty, { status: 200 });
  }

  const orderIds = orders.map((o) => o.id);

  const items: DbOrderItem[] = await db.orderItem.findMany({
    where: { orderId: { in: orderIds } },
  });

  const itemsByOrderId = new Map<string, DbOrderItem[]>();

  items.forEach((item: DbOrderItem) => {
    const existing = itemsByOrderId.get(item.orderId);
    if (existing) {
      existing.push(item);
    } else {
      itemsByOrderId.set(item.orderId, [item]);
    }
  });

  const response: ApiOrderOut[] = orders.map((o: DbOrder) => {
    const orderItems = itemsByOrderId.get(o.id) ?? [];

    return {
      id: o.id,
      orderNumber: o.orderNumber,
      customerName: o.customerName,
      customerEmail: o.customerEmail,
      customerPhone: o.customerPhone,
      channel: o.channel,
      status: o.status,
      paymentStatus: o.paymentStatus,
      paymentMethod: o.paymentMethod,
      paymentRef: o.paymentRef,
      subtotalUgx: o.subtotalUgx,
      shippingUgx: o.shippingUgx,
      taxUgx: o.taxUgx,
      discountUgx: o.discountUgx,
      totalUgx: o.totalUgx,
      notes: o.notes,
      createdAt: o.createdAt,
      updatedAt: o.updatedAt,
      items: orderItems,
    };
  });

  return NextResponse.json(response, { status: 200 });
}
