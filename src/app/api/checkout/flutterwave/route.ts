import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import type { PrismaClient } from "@prisma/client";
import { v4 as uuidv4 } from "uuid";

import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/db";
import type { AppUser } from "@/modules/identity/domain/principal";
import { initiatePayment } from "@/lib/flutterwave";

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

// Copied type aliases from /api/orders
type DbOrder = {
    id: string;
    orderNumber: string;
    userId: string;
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

type OrderCrudDelegate = {
    create: (args: unknown) => Promise<DbOrder>;
    update: (args: unknown) => Promise<DbOrder>;
};

type OrderItemCrudDelegate = {
    createMany: (args: unknown) => Promise<unknown>;
};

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

    const orderId = uuidv4();
    const orderNumber = generateOrderNumber();
    const txRef = `TX-${orderId}-${Date.now()}`;

    // 1) Persist order + items
    await prisma.$transaction(async (baseTx) => {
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
                paymentStatus: "PENDING",
                paymentMethod: "FLUTTERWAVE",
                paymentRef: txRef,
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
                productId: "",
                variantId: null,
                sku: li.sku,
                name: li.name,
                unitPriceUgx: li.unitPriceUgx,
                qty: li.qty,
            })),
        });
    });

    // 2) Initiate Flutterwave Payment
    const appUrl = process.env.NEXT_PUBLIC_APP_URL;
    if (!appUrl) {
        return NextResponse.json(
            { error: "NEXT_PUBLIC_APP_URL is not configured." },
            { status: 500 },
        );
    }

    try {
        const flwRes = await initiatePayment({
            tx_ref: txRef,
            amount: totalUgx.toString(),
            currency: "UGX",
            redirect_url: `${appUrl}/cart/success?orderId=${orderId}`,
            customer: {
                email: user.email,
                phonenumber: phone.trim(),
                name: user.name ?? user.email,
            },
            customizations: {
                title: "Jwara Studio",
                description: `Payment for Order ${orderNumber}`,
                logo: `${appUrl}/logo.png`, // Ensure you have a logo or remove this
            },
            meta: {
                orderId,
                userId: user.id,
            },
        });

        if (flwRes.status === "success" && flwRes.data.link) {
            return NextResponse.json(
                {
                    checkoutUrl: flwRes.data.link,
                    orderNumber,
                },
                { status: 201 },
            );
        } else {
            throw new Error(flwRes.message || "Failed to initiate payment");
        }
    } catch (err) {
        console.error("Flutterwave Init Error", err);
        // Rollback or mark order as failed? For now, just error out.
        // Ideally we should mark the order as FAILED_INIT or similar.
        return NextResponse.json(
            { error: "Payment initiation failed. Please try again." },
            { status: 500 },
        );
    }
}
