import nodemailer from "nodemailer";

// Configuration for the email service
// In production, these should come from environment variables
const SMTP_HOST = process.env.SMTP_HOST || "smtp.example.com";
const SMTP_PORT = Number(process.env.SMTP_PORT) || 587;
const SMTP_USER = process.env.SMTP_USER || "user";
const SMTP_PASS = process.env.SMTP_PASS || "password";
const SMTP_FROM = process.env.SMTP_FROM || '"Jwara Support" <support@jwara.com>';

// Create a transporter
// If no real config is present, this will likely fail in production but works for structure.
// For development without creds, we can use a mock or just log.
const transporter = nodemailer.createTransport({
    host: SMTP_HOST,
    port: SMTP_PORT,
    secure: SMTP_PORT === 465, // true for 465, false for other ports
    auth: {
        user: SMTP_USER,
        pass: SMTP_PASS,
    },
});

export async function sendEmail({
    to,
    subject,
    text,
    html,
}: {
    to: string;
    subject: string;
    text: string;
    html?: string;
}) {
    // MOCK MODE: If no API keys are set, just log to console to avoid errors
    if (!process.env.SMTP_HOST) {
        console.log("---------------------------------------------------");
        console.log(`[MOCK EMAIL] To: ${to}`);
        console.log(`[MOCK EMAIL] Subject: ${subject}`);
        console.log(`[MOCK EMAIL] Body: ${text}`);
        console.log("---------------------------------------------------");
        return;
    }

    try {
        const info = await transporter.sendMail({
            from: SMTP_FROM,
            to,
            subject,
            text,
            html,
        });
        console.log("Message sent: %s", info.messageId);
    } catch (error) {
        console.error("Error sending email:", error);
        // Don't throw in dev, just log. In prod, maybe throw.
        if (process.env.NODE_ENV === "production") {
            throw error;
        }
    }
}
