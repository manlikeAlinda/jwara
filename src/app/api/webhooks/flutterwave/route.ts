import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { verifyTransaction } from "@/lib/flutterwave";

// Ensure you set this in your .env
const FLW_SECRET_HASH = process.env.FLW_SECRET_HASH;

export async function POST(req: Request) {
    // 1. Verify Signature
    const signature = req.headers.get("verif-hash");
    if (!signature || signature !== FLW_SECRET_HASH) {
        // If you haven't set a secret hash yet, you might want to log this warning
        // or return 401. For security, 401 is best.
        console.warn("Invalid Flutterwave webhook signature");
        return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const payload = await req.json();
    const { event, data } = payload;

    // 2. Handle Charge Completed
    if (event === "charge.completed" && data.status === "successful") {
        const { tx_ref, id: flwId, amount, currency } = data;

        // 3. Verify Transaction (Double check with Flutterwave API)
        // Ideally, we should verify the amount and currency too.
        try {
            const verifyRes = await verifyTransaction(flwId.toString());
            if (
                verifyRes.status === "success" &&
                verifyRes.data.status === "successful" &&
                verifyRes.data.amount >= amount && // Ensure paid amount is enough
                verifyRes.data.currency === currency
            ) {
                // 4. Update Order
                // tx_ref format: TX-{orderId}-{timestamp}
                // Extract orderId
                const parts = tx_ref.split("-");
                // parts[0] = TX, parts[1] = orderId, parts[2] = timestamp
                // But orderId is a UUID, so it might have dashes.
                // Better strategy: We stored orderId in meta, but webhook payload 'data'
                // might not always have meta depending on how it's sent.
                // Let's rely on finding the order by paymentRef (tx_ref).

                const order = await prisma.order.findFirst({
                    where: { paymentRef: tx_ref },
                });

                if (order) {
                    if (order.paymentStatus !== "PAID") {
                        await prisma.order.update({
                            where: { id: order.id },
                            data: {
                                status: "PROCESSING", // or PAID/CONFIRMED
                                paymentStatus: "PAID",
                                updatedAt: new Date(),
                            },
                        });
                        console.log(`Order ${order.orderNumber} marked as PAID via webhook.`);
                    } else {
                        console.log(`Order ${order.orderNumber} was already PAID.`);
                    }
                } else {
                    console.error(`Order not found for tx_ref: ${tx_ref}`);
                }
            } else {
                console.error("Flutterwave verification failed or mismatch", verifyRes);
            }
        } catch (err) {
            console.error("Error verifying webhook transaction", err);
            return NextResponse.json({ error: "Verification failed" }, { status: 500 });
        }
    }

    return NextResponse.json({ received: true }, { status: 200 });
}
