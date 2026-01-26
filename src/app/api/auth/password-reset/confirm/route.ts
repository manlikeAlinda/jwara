import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import bcrypt from "bcrypt";

export async function POST(req: Request) {
    try {
        const { email, otp, newPassword } = await req.json();

        if (!email || !otp || !newPassword) {
            return NextResponse.json(
                { error: "Missing required fields." },
                { status: 400 }
            );
        }

        if (newPassword.length < 8) {
            return NextResponse.json(
                { error: "Password must be at least 8 characters long." },
                { status: 400 }
            );
        }

        const normalizedEmail = email.toLowerCase().trim();

        // 1. Find the token
        // We have to find by identifier. Since identifier isn't unique in schema, we findFirst.
        // (We cleaned up duplicates in request, so there should be only one or none)
        const tokenRecord = await prisma.verificationToken.findFirst({
            where: { identifier: normalizedEmail },
        });

        if (!tokenRecord) {
            return NextResponse.json(
                { error: "Invalid or expired verification code." },
                { status: 400 }
            );
        }

        // 2. Check expiration
        if (tokenRecord.expires < new Date()) {
            // Clean up expired token
            await prisma.verificationToken.delete({
                where: { token: tokenRecord.token }, // token is unique in schema
            });
            return NextResponse.json(
                { error: "Verification code has expired. Please request a new one." },
                { status: 400 }
            );
        }

        // 3. Verify OTP
        const isValidOtp = await bcrypt.compare(otp, tokenRecord.token);
        if (!isValidOtp) {
            return NextResponse.json(
                { error: "Invalid verification code." },
                { status: 400 }
            );
        }

        // 4. Update Password
        const saltRounds = 10;
        const passwordHash = await bcrypt.hash(newPassword, saltRounds);

        await prisma.user.update({
            where: { email: normalizedEmail },
            data: {
                passwordHash,
                failedLoginCount: 0, // Reset failed login count on successful reset
            },
        });

        // 5. Invalidate Token
        await prisma.verificationToken.delete({
            where: { token: tokenRecord.token },
        });

        // 6. Log Audit (Optional, if AuditLog exists and we want to track)
        // We'll skip explicit AuditLog insertion for now to keep it simple, 
        // but in a real app we'd add it here.

        return NextResponse.json({ success: true });
    } catch (error) {
        console.error("Password reset confirm error:", error);
        return NextResponse.json(
            { error: "An unexpected error occurred. Please try again." },
            { status: 500 }
        );
    }
}
