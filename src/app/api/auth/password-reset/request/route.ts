import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { sendEmail } from "@/lib/email";
import bcrypt from "bcrypt";
import crypto from "crypto";

export async function POST(req: Request) {
    try {
        const { email } = await req.json();

        if (!email || typeof email !== "string") {
            return NextResponse.json(
                { error: "Please provide a valid email address." },
                { status: 400 }
            );
        }

        const normalizedEmail = email.toLowerCase().trim();

        // 1. Check if user exists
        const user = await prisma.user.findUnique({
            where: { email: normalizedEmail },
        });

        // Security: Always return success even if user doesn't exist to prevent enumeration
        if (!user) {
            // Simulate delay to match the processing time of a real request
            await new Promise((resolve) => setTimeout(resolve, 500));
            return NextResponse.json({ success: true });
        }

        // 2. Generate OTP
        // 6-digit secure random number
        const otp = crypto.randomInt(100000, 999999).toString();

        // 3. Hash OTP
        const saltRounds = 10;
        const hashedOtp = await bcrypt.hash(otp, saltRounds);

        // 4. Store in DB (VerificationToken)
        // Expires in 15 minutes
        const expires = new Date(Date.now() + 15 * 60 * 1000);

        // Upsert to handle existing tokens (replace them)
        // Note: VerificationToken has @@unique([identifier, token]), but we want to replace ANY token for this user.
        // However, Prisma upsert requires a unique constraint to find the record.
        // The model has `token` as @unique and `@@unique([identifier, token])`.
        // It does NOT have `identifier` as unique. So a user could technically have multiple tokens if we are not careful.
        // But usually we want one active reset token per user.
        // Since we can't easily "upsert by identifier" if it's not unique, we should delete old ones first.

        await prisma.verificationToken.deleteMany({
            where: { identifier: normalizedEmail },
        });

        await prisma.verificationToken.create({
            data: {
                identifier: normalizedEmail,
                token: hashedOtp,
                expires,
            },
        });

        // 5. Send Email
        await sendEmail({
            to: normalizedEmail,
            subject: "Reset Your Password - Jwara Studio",
            text: `Your password reset code is: ${otp}\n\nThis code will expire in 15 minutes.\n\nIf you did not request this, please ignore this email.`,
            html: `
        <div style="font-family: sans-serif; color: #2D2A26;">
          <h1>Password Reset Request</h1>
          <p>You requested to reset your password for Jwara Studio.</p>
          <p>Your verification code is:</p>
          <h2 style="letter-spacing: 5px; background: #f4f4f4; padding: 10px; display: inline-block;">${otp}</h2>
          <p>This code will expire in 15 minutes.</p>
          <p style="color: #888; font-size: 12px;">If you did not request this, please ignore this email.</p>
        </div>
      `,
        });

        return NextResponse.json({ success: true });
    } catch (error) {
        console.error("Password reset request error:", error);
        return NextResponse.json(
            { error: "An unexpected error occurred. Please try again." },
            { status: 500 }
        );
    }
}
