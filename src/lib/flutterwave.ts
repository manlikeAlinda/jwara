import Flutterwave from "flutterwave-node-v3";

if (
    !process.env.FLW_PUBLIC_KEY ||
    !process.env.FLW_SECRET_KEY ||
    !process.env.FLW_ENCRYPTION_KEY
) {
    // Warn in dev, but don't crash until usage
    if (process.env.NODE_ENV === "development") {
        console.warn("Flutterwave keys are missing from environment variables.");
    }
}

const flw = new Flutterwave(
    process.env.FLW_PUBLIC_KEY ?? "",
    process.env.FLW_SECRET_KEY ?? ""
);

export type PaymentInitiationProps = {
    tx_ref: string;
    amount: string;
    currency: string;
    redirect_url: string;
    customer: {
        email: string;
        phonenumber?: string;
        name: string;
    };
    customizations: {
        title: string;
        description?: string;
        logo?: string;
    };
    meta?: Record<string, string>;
};

export async function initiatePayment(payload: PaymentInitiationProps) {
    try {
        const response = await flw.Payment.standard(payload);
        return response;
    } catch (error) {
        console.error("Flutterwave Init Error:", error);
        throw error;
    }
}

export async function verifyTransaction(id: string) {
    try {
        const response = await flw.Transaction.verify({ id });
        return response;
    } catch (error) {
        console.error("Flutterwave Verify Error:", error);
        throw error;
    }
}

export default flw;
