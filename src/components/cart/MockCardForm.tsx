"use client";

import React from "react";
import { motion } from "framer-motion";

type MockCardFormProps = {
    onSubmit: (cardData: { last4: string }) => void;
    isProcessing: boolean;
};

export function MockCardForm({ onSubmit, isProcessing }: MockCardFormProps) {
    const [cardNumber, setCardNumber] = React.useState("");
    const [expiry, setExpiry] = React.useState("");
    const [cvc, setCvc] = React.useState("");
    const [name, setName] = React.useState("");

    const handleCardNumberChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        let val = e.target.value.replace(/\D/g, "");
        if (val.length > 16) val = val.slice(0, 16);
        setCardNumber(val.replace(/(\d{4})(?=\d)/g, "$1 "));
    };

    const handleExpiryChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        let val = e.target.value.replace(/\D/g, "");
        if (val.length > 4) val = val.slice(0, 4);
        if (val.length >= 2) {
            setExpiry(`${val.slice(0, 2)}/${val.slice(2)}`);
        } else {
            setExpiry(val);
        }
    };

    const handleCvcChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        let val = e.target.value.replace(/\D/g, "");
        if (val.length > 3) val = val.slice(0, 3);
        setCvc(val);
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (cardNumber.length < 19 || expiry.length < 5 || cvc.length < 3 || !name) {
            return; // Simple validation
        }
        onSubmit({ last4: cardNumber.slice(-4) });
    };

    return (
        <div className="rounded-lg border border-[#2D2A26]/10 bg-white p-6 shadow-sm">
            <div className="mb-6 flex items-center justify-between">
                <h3 className="font-serif text-lg text-[#2D2A26]">Credit Card</h3>
                <div className="flex gap-2">
                    <div className="h-6 w-10 rounded bg-gray-200" />
                    <div className="h-6 w-10 rounded bg-gray-200" />
                </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-1">
                    <label className="text-[10px] uppercase tracking-widest text-[#2D2A26]/60">
                        Card Number
                    </label>
                    <input
                        type="text"
                        value={cardNumber}
                        onChange={handleCardNumberChange}
                        placeholder="0000 0000 0000 0000"
                        className="w-full border-b border-[#2D2A26]/20 bg-transparent py-2 font-mono text-sm text-[#2D2A26] placeholder-gray-300 focus:border-[#C05621] focus:outline-none"
                        required
                    />
                </div>

                <div className="space-y-1">
                    <label className="text-[10px] uppercase tracking-widest text-[#2D2A26]/60">
                        Cardholder Name
                    </label>
                    <input
                        type="text"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="JOHN DOE"
                        className="w-full border-b border-[#2D2A26]/20 bg-transparent py-2 text-sm text-[#2D2A26] placeholder-gray-300 focus:border-[#C05621] focus:outline-none"
                        required
                    />
                </div>

                <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1">
                        <label className="text-[10px] uppercase tracking-widest text-[#2D2A26]/60">
                            Expiry
                        </label>
                        <input
                            type="text"
                            value={expiry}
                            onChange={handleExpiryChange}
                            placeholder="MM/YY"
                            className="w-full border-b border-[#2D2A26]/20 bg-transparent py-2 font-mono text-sm text-[#2D2A26] placeholder-gray-300 focus:border-[#C05621] focus:outline-none"
                            required
                        />
                    </div>
                    <div className="space-y-1">
                        <label className="text-[10px] uppercase tracking-widest text-[#2D2A26]/60">
                            CVC
                        </label>
                        <input
                            type="text"
                            value={cvc}
                            onChange={handleCvcChange}
                            placeholder="123"
                            className="w-full border-b border-[#2D2A26]/20 bg-transparent py-2 font-mono text-sm text-[#2D2A26] placeholder-gray-300 focus:border-[#C05621] focus:outline-none"
                            required
                        />
                    </div>
                </div>

                <button
                    type="submit"
                    disabled={isProcessing}
                    className="mt-4 w-full bg-[#2D2A26] py-3 text-xs font-bold uppercase tracking-widest text-white transition-all hover:bg-[#C05621] disabled:opacity-50"
                >
                    {isProcessing ? "Processing..." : "Pay Now"}
                </button>
            </form>
        </div>
    );
}
