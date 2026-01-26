

const WEBHOOK_URL = "http://localhost:3000/api/webhooks/flutterwave";
const SECRET_HASH = "test_secret_hash"; // You need to set this in .env for this test to pass auth

async function testWebhook() {
    const payload = {
        event: "charge.completed",
        data: {
            id: 123456,
            tx_ref: "TX-TEST-ORDER-123",
            flw_ref: "FLW-MOCK-123",
            amount: 50000,
            currency: "UGX",
            charged_amount: 50000,
            app_fee: 1000,
            merchant_fee: 0,
            processor_response: "Approved",
            auth_model: "MOBILEMONEY",
            ip: "127.0.0.1",
            narration: "Payment for Order 123",
            status: "successful",
            payment_type: "mobilemoneyug",
            created_at: new Date().toISOString(),
            account_id: 123,
            customer: {
                id: 999,
                name: "Test User",
                phone_number: "256770000000",
                email: "test@example.com",
                created_at: new Date().toISOString(),
            },
        },
    };

    try {
        const response = await fetch(WEBHOOK_URL, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "verif-hash": SECRET_HASH,
            },
            body: JSON.stringify(payload),
        });

        const data = await response.json();
        console.log("Webhook Response:", response.status, data);
    } catch (error) {
        console.error("Webhook Test Error:", error);
    }
}

testWebhook();
