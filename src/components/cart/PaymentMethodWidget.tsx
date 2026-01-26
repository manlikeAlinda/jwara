// ===== src/components/cart/PaymentMethodWidget.tsx =====
"use client";

import * as React from "react";
import { motion, AnimatePresence } from "framer-motion";
import { z } from "zod";

/* -------------------------------------------------------------------------- */
/* TOKENS & ASSETS                                                            */
/* -------------------------------------------------------------------------- */

const TEXT_PRIMARY = "text-[#2D2A26]";
const TEXT_SECONDARY = "text-[#5C5A55]";
const TEXT_ACCENT = "text-[#C05621]"; // Terracotta
const BORDER_STRUCTURAL = "border-[#2D2A26]/15";
const BG_INPUT = "bg-[#fff]";
const FOCUS_RING = "focus:ring-1 focus:ring-[#C05621] focus:border-[#C05621]";

/* -------------------------------------------------------------------------- */
/* LOGIC & TYPES                                                              */
/* -------------------------------------------------------------------------- */

type PaymentMethodId = "mobile-money" | "card";
type MobileMoneyProvider = "airtel" | "mtn";

type PaymentMethodSelectionWidgetProps = {
  amount: number;
  currency: string; // "UGX"
};

// ... (Keep existing Zod Schemas unmodified for safety) ...
const cardSchema = z
  .object({
    name: z.string().min(2, "Enter the cardholder name as it appears on the card."),
    number: z.string().trim().refine(
      (raw) => /^\d{13,19}$/.test(raw.replace(/\s+/g, "")),
      { message: "Enter a valid card number." }
    ),
    expiry: z.string().trim().refine(
      (value) => {
        const match = /^(\d{2})\/(\d{2})$/.exec(value);
        if (!match) return false;
        const mm = Number(match[1]);
        const yy = Number(match[2]);
        if (mm < 1 || mm > 12) return false;
        const now = new Date();
        return yy > (now.getFullYear() % 100) || (yy === (now.getFullYear() % 100) && mm >= (now.getMonth() + 1));
      },
      { message: "Check expiry date." }
    ),
    cvv: z.string().trim().refine((val) => /^\d{3,4}$/.test(val), {
      message: "3-4 digits.",
    }),
  })
  .strict();

type CardFormState = {
  name: string;
  number: string;
  expiry: string;
  cvv: string;
};

type CardSafeResult = ReturnType<typeof cardSchema.safeParse>;

const formatCurrency = (amount: number, currency: string) =>
  new Intl.NumberFormat("en-UG", {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  }).format(amount);

interface PaymentStrategyState {
  mobileMoney: { provider: MobileMoneyProvider | null };
  card: CardFormState;
}

/* -------------------------------------------------------------------------- */
/* COMPONENT                                                                  */
/* -------------------------------------------------------------------------- */

export function PaymentMethodWidget({
  amount,
  currency,
}: PaymentMethodSelectionWidgetProps) {
  const [method, setMethod] = React.useState<PaymentMethodId>("mobile-money");
  const [state, setState] = React.useState<PaymentStrategyState>({
    mobileMoney: { provider: null },
    card: { name: "", number: "", expiry: "", cvv: "" },
  });

  // Validation Logic (Preserved)
  const [cardValidation, cardErrors] = React.useMemo<
    [CardSafeResult, Partial<Record<keyof CardFormState, string>>]
  >(() => {
    const result = cardSchema.safeParse(state.card);
    if (!result.success) {
      const fieldErrors: Partial<Record<keyof CardFormState, string>> = {};
      for (const issue of result.error.issues) {
        const key = issue.path[0] as keyof CardFormState;
        if (!fieldErrors[key]) fieldErrors[key] = issue.message;
      }
      return [result, fieldErrors];
    }
    return [result, {}];
  }, [state.card]);

  const canSubmit =
    method === "card"
      ? cardValidation.success
      : method === "mobile-money"
        ? state.mobileMoney.provider !== null
        : false;

  const handleCardChange = (key: keyof CardFormState, value: string) => {
    setState((prev) => ({ ...prev, card: { ...prev.card, [key]: value } }));
  };

  const handleMobileProviderChange = (provider: MobileMoneyProvider) => {
    setState((prev) => ({ ...prev, mobileMoney: { provider } }));
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!canSubmit) return;
    console.log("Processing Payment...", { method, state });
  };

  return (
    <motion.section
      aria-label="Payment method selection"
      className={`mt-8 border-t ${BORDER_STRUCTURAL} pt-6`}
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: "easeOut" }}
    >
      <header className="mb-6 flex items-baseline justify-between">
        <h3 className={`font-serif text-lg font-bold ${TEXT_PRIMARY}`}>
          Settlement
        </h3>
        <span className={`text-[10px] uppercase tracking-[0.2em] ${TEXT_SECONDARY}`}>
          Step 3 of 3
        </span>
      </header>

      <form className="space-y-8" onSubmit={handleSubmit} noValidate>

        {/* 1. THE TAB SYSTEM (Replaces the Pill) */}
        <fieldset>
          <legend className="sr-only">Choose payment method</legend>
          <div className="flex w-full border-b border-[#2D2A26]/10">
            <button
              type="button"
              onClick={() => setMethod("mobile-money")}
              className={`relative flex-1 pb-3 text-xs font-bold uppercase tracking-[0.15em] transition-colors ${method === "mobile-money"
                ? TEXT_PRIMARY
                : "text-[#2D2A26]/40 hover:text-[#2D2A26]/70"
                }`}
            >
              Mobile Money
              {method === "mobile-money" && (
                <motion.div
                  layoutId="activeTab"
                  className="absolute bottom-0 left-0 h-[2px] w-full bg-[#C05621]"
                />
              )}
            </button>

            <button
              type="button"
              onClick={() => setMethod("card")}
              className={`relative flex-1 pb-3 text-xs font-bold uppercase tracking-[0.15em] transition-colors ${method === "card"
                ? TEXT_PRIMARY
                : "text-[#2D2A26]/40 hover:text-[#2D2A26]/70"
                }`}
            >
              Card Transfer
              {method === "card" && (
                <motion.div
                  layoutId="activeTab"
                  className="absolute bottom-0 left-0 h-[2px] w-full bg-[#C05621]"
                />
              )}
            </button>
          </div>
        </fieldset>

        {/* 2. THE PANELS */}
        <div className="min-h-[200px]">
          <AnimatePresence mode="wait">

            {/* --- MOBILE MONEY PANEL --- */}
            {method === "mobile-money" && (
              <motion.fieldset
                key="mobile"
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 10 }}
                transition={{ duration: 0.2 }}
                className="space-y-6"
              >
                <legend className={`mb-4 text-xs uppercase tracking-widest ${TEXT_SECONDARY}`}>
                  Select Carrier
                </legend>

                <div className="grid grid-cols-2 gap-4">
                  {["mtn", "airtel"].map((provider) => (
                    <button
                      key={provider}
                      type="button"
                      onClick={() => handleMobileProviderChange(provider as MobileMoneyProvider)}
                      className={`group relative flex h-16 w-full items-center justify-center border transition-all duration-200 ${state.mobileMoney.provider === provider
                        ? "border-[#2D2A26] bg-[#F9F7F2]"
                        : "border-[#2D2A26]/10 bg-white hover:border-[#2D2A26]/30"
                        }`}
                    >
                      <span className={`font-sans text-xs font-bold uppercase tracking-wider ${TEXT_PRIMARY}`}>
                        {provider === "mtn" ? "MTN MoMo" : "Airtel Money"}
                      </span>

                      {/* The "Tick" Corner (Architectural Detail) */}
                      {state.mobileMoney.provider === provider && (
                        <div className="absolute right-0 top-0 h-0 w-0 border-l-[12px] border-t-[12px] border-l-transparent border-t-[#2D2A26]" />
                      )}
                    </button>
                  ))}
                </div>

                <div className={`bg-[#F9F7F2] border border-[#2D2A26]/5 p-6 text-center space-y-4`}>
                  <div className="space-y-1">
                    <p className={`text-[10px] uppercase tracking-[0.2em] ${TEXT_SECONDARY}`}>Merchant Code</p>
                    <p className={`font-mono text-2xl font-bold ${TEXT_PRIMARY} tracking-widest`}>
                      {state.mobileMoney.provider === "mtn" ? "123456" : "654321"}
                    </p>
                  </div>

                  <div className={`text-[11px] leading-relaxed ${TEXT_SECONDARY} max-w-[240px] mx-auto`}>
                    <p>
                      Please dial the code on your device and pay{" "}
                      <span className={`font-bold ${TEXT_PRIMARY}`}>
                        {formatCurrency(amount, currency)}
                      </span>
                      . Use your Order ID as the reference.
                    </p>
                  </div>
                </div>
              </motion.fieldset>
            )}

            {/* --- CARD PAYMENT PANEL --- */}
            {method === "card" && (
              <motion.fieldset
                key="card"
                initial={{ opacity: 0, x: 10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -10 }}
                transition={{ duration: 0.2 }}
                className="space-y-5"
              >
                <div className="space-y-1">
                  <label htmlFor="card-name" className={`block text-[10px] uppercase tracking-widest ${TEXT_SECONDARY}`}>
                    Cardholder Name
                  </label>
                  <input
                    id="card-name"
                    type="text"
                    autoComplete="cc-name"
                    className={`w-full border border-[#2D2A26]/20 ${BG_INPUT} p-3 text-sm ${TEXT_PRIMARY} placeholder:text-[#2D2A26]/20 focus:outline-none ${FOCUS_RING} rounded-none transition-colors`}
                    placeholder="AS APPEARS ON CARD"
                    value={state.card.name}
                    onChange={(e) => handleCardChange("name", e.target.value)}
                  />
                  {cardErrors.name && <p className="text-[10px] text-[#C05621]">{cardErrors.name}</p>}
                </div>

                <div className="space-y-1">
                  <label htmlFor="card-number" className={`block text-[10px] uppercase tracking-widest ${TEXT_SECONDARY}`}>
                    Card Number
                  </label>
                  <div className="relative">
                    <input
                      id="card-number"
                      type="text"
                      inputMode="numeric"
                      autoComplete="cc-number"
                      className={`w-full border border-[#2D2A26]/20 ${BG_INPUT} p-3 font-mono text-sm ${TEXT_PRIMARY} placeholder:text-[#2D2A26]/20 focus:outline-none ${FOCUS_RING} rounded-none transition-colors`}
                      placeholder="0000 0000 0000 0000"
                      value={state.card.number}
                      onChange={(e) => handleCardChange("number", e.target.value)}
                    />
                    {/* Lock Icon */}
                    <div className="absolute right-3 top-1/2 -translate-y-1/2 text-[#2D2A26]/30">
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect><path d="M7 11V7a5 5 0 0 1 10 0v4"></path></svg>
                    </div>
                  </div>
                  {cardErrors.number && <p className="text-[10px] text-[#C05621]">{cardErrors.number}</p>}
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label htmlFor="card-expiry" className={`block text-[10px] uppercase tracking-widest ${TEXT_SECONDARY}`}>
                      Expiry
                    </label>
                    <input
                      id="card-expiry"
                      type="text"
                      inputMode="numeric"
                      placeholder="MM/YY"
                      className={`w-full border border-[#2D2A26]/20 ${BG_INPUT} p-3 font-mono text-sm ${TEXT_PRIMARY} placeholder:text-[#2D2A26]/20 focus:outline-none ${FOCUS_RING} rounded-none transition-colors`}
                      value={state.card.expiry}
                      onChange={(e) => handleCardChange("expiry", e.target.value)}
                    />
                    {cardErrors.expiry && <p className="text-[10px] text-[#C05621]">{cardErrors.expiry}</p>}
                  </div>

                  <div className="space-y-1">
                    <label htmlFor="card-cvv" className={`block text-[10px] uppercase tracking-widest ${TEXT_SECONDARY}`}>
                      CVV
                    </label>
                    <input
                      id="card-cvv"
                      type="password"
                      inputMode="numeric"
                      maxLength={4}
                      placeholder="***"
                      className={`w-full border border-[#2D2A26]/20 ${BG_INPUT} p-3 font-mono text-sm ${TEXT_PRIMARY} placeholder:text-[#2D2A26]/20 focus:outline-none ${FOCUS_RING} rounded-none transition-colors`}
                      value={state.card.cvv}
                      onChange={(e) => handleCardChange("cvv", e.target.value)}
                    />
                    {cardErrors.cvv && <p className="text-[10px] text-[#C05621]">{cardErrors.cvv}</p>}
                  </div>
                </div>
              </motion.fieldset>
            )}
          </AnimatePresence>
        </div>

        {/* 3. THE "INGOT" BUTTON */}
        <button
          type="submit"
          disabled={!canSubmit}
          className={`
            group relative w-full overflow-hidden bg-[#2D2A26] py-4 text-white transition-all duration-300
            hover:bg-[#3E3F29] disabled:cursor-not-allowed disabled:opacity-60
          `}
        >
          <span className="relative z-10 flex items-center justify-center gap-3 font-serif text-sm tracking-[0.15em]">
            {method === "mobile-money" ? "Confirm Payment" : "Authorize Payment"}
            <span className="opacity-60">—</span>
            <span className="font-sans font-bold text-[#BCA88D]">
              {formatCurrency(amount, currency)}
            </span>
          </span>

          {/* Hover Effect: The "Shimmer" */}
          <div className="absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/5 to-transparent transition-transform duration-700 group-hover:translate-x-full" />
        </button>

        <p className="text-center text-[10px] text-[#5C5A55] opacity-60">
          Secure Encryption • 256-bit SSL
        </p>
      </form>
    </motion.section>
  );
}