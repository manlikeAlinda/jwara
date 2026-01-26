"use client";

import React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";

type Step = "EMAIL" | "OTP" | "NEW_PASSWORD" | "SUCCESS";

export default function ForgotPasswordPage() {
    const router = useRouter();
    const [step, setStep] = React.useState<Step>("EMAIL");
    const [email, setEmail] = React.useState("");
    const [otp, setOtp] = React.useState("");
    const [newPassword, setNewPassword] = React.useState("");
    const [confirmPassword, setConfirmPassword] = React.useState("");
    const [loading, setLoading] = React.useState(false);
    const [error, setError] = React.useState<string | null>(null);

    // ---------------------------------------------------------------------------
    // Handlers
    // ---------------------------------------------------------------------------

    async function handleRequestOtp(e: React.FormEvent) {
        e.preventDefault();
        setError(null);
        setLoading(true);

        try {
            const res = await fetch("/api/auth/password-reset/request", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ email }),
            });

            if (!res.ok) {
                const data = await res.json().catch(() => null);
                throw new Error(data?.error || "Failed to send verification code.");
            }

            setStep("OTP");
        } catch (err: unknown) {
            setError(err instanceof Error ? err.message : "An error occurred.");
        } finally {
            setLoading(false);
        }
    }

    async function handleVerifyOtp(e: React.FormEvent) {
        e.preventDefault();
        // In this flow, we don't verify OTP separately via API, we just move to next step
        // and verify everything at the end. However, for better UX, we could verify here.
        // But to keep it stateless and simple as per plan, we'll just collect it.
        // Wait, if we don't verify here, user might enter wrong OTP and fail at the very end.
        // Let's do a quick verify check if we wanted, but the prompt implies a flow.
        // Let's just move to next step. The final step validates everything.
        if (otp.length < 6) {
            setError("Please enter a valid 6-digit code.");
            return;
        }
        setError(null);
        setStep("NEW_PASSWORD");
    }

    async function handleResetPassword(e: React.FormEvent) {
        e.preventDefault();
        setError(null);

        if (newPassword.length < 8) {
            setError("Password must be at least 8 characters.");
            return;
        }

        if (newPassword !== confirmPassword) {
            setError("Passwords do not match.");
            return;
        }

        setLoading(true);

        try {
            const res = await fetch("/api/auth/password-reset/confirm", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ email, otp, newPassword }),
            });

            if (!res.ok) {
                const data = await res.json().catch(() => null);
                throw new Error(data?.error || "Failed to reset password.");
            }

            setStep("SUCCESS");
        } catch (err: unknown) {
            setError(err instanceof Error ? err.message : "An error occurred.");
        } finally {
            setLoading(false);
        }
    }

    // ---------------------------------------------------------------------------
    // Render
    // ---------------------------------------------------------------------------

    return (
        <main className="flex min-h-screen items-center justify-center bg-[#F9F7F2] px-4 py-12 text-[#2D2A26]">
            <div className="w-full max-w-md space-y-8">
                {/* Header */}
                <div className="text-center">
                    <Link href="/" className="inline-block">
                        <span className="font-serif text-2xl font-bold tracking-tight text-[#2D2A26]">
                            Jwara Studio
                        </span>
                    </Link>
                    <h2 className="mt-6 text-3xl font-bold tracking-tight text-[#2D2A26]">
                        {step === "EMAIL" && "Forgot Password?"}
                        {step === "OTP" && "Check Your Email"}
                        {step === "NEW_PASSWORD" && "Set New Password"}
                        {step === "SUCCESS" && "Password Reset"}
                    </h2>
                    <p className="mt-2 text-sm text-[#2D2A26]/60">
                        {step === "EMAIL" && "Enter your email to receive a reset code."}
                        {step === "OTP" && `We sent a code to ${email}.`}
                        {step === "NEW_PASSWORD" && "Create a strong password for your account."}
                        {step === "SUCCESS" && "Your password has been successfully updated."}
                    </p>
                </div>

                {/* Form Container */}
                <div className="bg-white px-8 py-10 shadow-xl sm:rounded-lg sm:px-10 border border-[#2D2A26]/5">
                    <AnimatePresence mode="wait">
                        {/* STEP 1: EMAIL */}
                        {step === "EMAIL" && (
                            <motion.form
                                key="email-form"
                                initial={{ opacity: 0, x: -20 }}
                                animate={{ opacity: 1, x: 0 }}
                                exit={{ opacity: 0, x: 20 }}
                                onSubmit={handleRequestOtp}
                                className="space-y-6"
                            >
                                <div>
                                    <label
                                        htmlFor="email"
                                        className="block text-xs font-bold uppercase tracking-widest text-[#2D2A26]/70"
                                    >
                                        Email Address
                                    </label>
                                    <div className="mt-2">
                                        <input
                                            id="email"
                                            name="email"
                                            type="email"
                                            autoComplete="email"
                                            required
                                            value={email}
                                            onChange={(e) => setEmail(e.target.value)}
                                            className="block w-full border-0 border-b-2 border-[#2D2A26]/10 bg-transparent py-2 text-[#2D2A26] placeholder:text-gray-300 focus:border-[#C05621] focus:ring-0 sm:text-sm"
                                            placeholder="you@example.com"
                                        />
                                    </div>
                                </div>

                                {error && (
                                    <div className="rounded-md bg-red-50 p-3 text-sm text-red-700">
                                        {error}
                                    </div>
                                )}

                                <button
                                    type="submit"
                                    disabled={loading}
                                    className="flex w-full justify-center bg-[#2D2A26] px-4 py-3 text-xs font-bold uppercase tracking-[0.15em] text-white transition-all hover:bg-[#C05621] disabled:opacity-50"
                                >
                                    {loading ? "Sending..." : "Send Code"}
                                </button>
                            </motion.form>
                        )}

                        {/* STEP 2: OTP */}
                        {step === "OTP" && (
                            <motion.form
                                key="otp-form"
                                initial={{ opacity: 0, x: -20 }}
                                animate={{ opacity: 1, x: 0 }}
                                exit={{ opacity: 0, x: 20 }}
                                onSubmit={handleVerifyOtp}
                                className="space-y-6"
                            >
                                <div>
                                    <label
                                        htmlFor="otp"
                                        className="block text-xs font-bold uppercase tracking-widest text-[#2D2A26]/70"
                                    >
                                        Verification Code
                                    </label>
                                    <div className="mt-2">
                                        <input
                                            id="otp"
                                            name="otp"
                                            type="text"
                                            required
                                            value={otp}
                                            onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
                                            className="block w-full border-0 border-b-2 border-[#2D2A26]/10 bg-transparent py-2 text-center text-2xl font-mono tracking-[0.5em] text-[#2D2A26] placeholder:text-gray-300 focus:border-[#C05621] focus:ring-0"
                                            placeholder="000000"
                                        />
                                    </div>
                                </div>

                                {error && (
                                    <div className="rounded-md bg-red-50 p-3 text-sm text-red-700">
                                        {error}
                                    </div>
                                )}

                                <button
                                    type="submit"
                                    className="flex w-full justify-center bg-[#2D2A26] px-4 py-3 text-xs font-bold uppercase tracking-[0.15em] text-white transition-all hover:bg-[#C05621]"
                                >
                                    Verify Code
                                </button>

                                <div className="text-center">
                                    <button
                                        type="button"
                                        onClick={() => setStep("EMAIL")}
                                        className="text-xs text-[#2D2A26]/50 hover:text-[#C05621]"
                                    >
                                        Change Email
                                    </button>
                                </div>
                            </motion.form>
                        )}

                        {/* STEP 3: NEW PASSWORD */}
                        {step === "NEW_PASSWORD" && (
                            <motion.form
                                key="password-form"
                                initial={{ opacity: 0, x: -20 }}
                                animate={{ opacity: 1, x: 0 }}
                                exit={{ opacity: 0, x: 20 }}
                                onSubmit={handleResetPassword}
                                className="space-y-6"
                            >
                                <div>
                                    <label
                                        htmlFor="newPassword"
                                        className="block text-xs font-bold uppercase tracking-widest text-[#2D2A26]/70"
                                    >
                                        New Password
                                    </label>
                                    <div className="mt-2">
                                        <input
                                            id="newPassword"
                                            name="newPassword"
                                            type="password"
                                            required
                                            value={newPassword}
                                            onChange={(e) => setNewPassword(e.target.value)}
                                            className="block w-full border-0 border-b-2 border-[#2D2A26]/10 bg-transparent py-2 text-[#2D2A26] placeholder:text-gray-300 focus:border-[#C05621] focus:ring-0 sm:text-sm"
                                        />
                                    </div>
                                </div>

                                <div>
                                    <label
                                        htmlFor="confirmPassword"
                                        className="block text-xs font-bold uppercase tracking-widest text-[#2D2A26]/70"
                                    >
                                        Confirm Password
                                    </label>
                                    <div className="mt-2">
                                        <input
                                            id="confirmPassword"
                                            name="confirmPassword"
                                            type="password"
                                            required
                                            value={confirmPassword}
                                            onChange={(e) => setConfirmPassword(e.target.value)}
                                            className="block w-full border-0 border-b-2 border-[#2D2A26]/10 bg-transparent py-2 text-[#2D2A26] placeholder:text-gray-300 focus:border-[#C05621] focus:ring-0 sm:text-sm"
                                        />
                                    </div>
                                </div>

                                {error && (
                                    <div className="rounded-md bg-red-50 p-3 text-sm text-red-700">
                                        {error}
                                    </div>
                                )}

                                <button
                                    type="submit"
                                    disabled={loading}
                                    className="flex w-full justify-center bg-[#2D2A26] px-4 py-3 text-xs font-bold uppercase tracking-[0.15em] text-white transition-all hover:bg-[#C05621] disabled:opacity-50"
                                >
                                    {loading ? "Resetting..." : "Reset Password"}
                                </button>
                            </motion.form>
                        )}

                        {/* STEP 4: SUCCESS */}
                        {step === "SUCCESS" && (
                            <motion.div
                                key="success-message"
                                initial={{ opacity: 0, scale: 0.95 }}
                                animate={{ opacity: 1, scale: 1 }}
                                className="text-center"
                            >
                                <div className="mx-auto mb-6 flex h-12 w-12 items-center justify-center rounded-full bg-green-100">
                                    <svg
                                        className="h-6 w-6 text-green-600"
                                        fill="none"
                                        viewBox="0 0 24 24"
                                        strokeWidth="1.5"
                                        stroke="currentColor"
                                    >
                                        <path
                                            strokeLinecap="round"
                                            strokeLinejoin="round"
                                            d="M4.5 12.75l6 6 9-13.5"
                                        />
                                    </svg>
                                </div>
                                <p className="mb-8 text-sm text-[#2D2A26]/70">
                                    You can now sign in with your new password.
                                </p>
                                <Link
                                    href="/login"
                                    className="inline-block w-full bg-[#2D2A26] px-4 py-3 text-xs font-bold uppercase tracking-[0.15em] text-white transition-all hover:bg-[#C05621]"
                                >
                                    Sign In
                                </Link>
                            </motion.div>
                        )}
                    </AnimatePresence>
                </div>
            </div>
        </main>
    );
}
