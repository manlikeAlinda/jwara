"use client";

import * as React from "react";
import Link from "next/link";

/* ─────────────────── Validation helpers ─────────────────── */
const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/i;

type FormValues = {
  name: string;
  email: string;
  password: string;
  password2: string;
};

function validate(values: FormValues) {
  const errors: Partial<Record<keyof FormValues, string>> = {};
  if (!values.name.trim()) errors.name = "Please enter your name.";
  if (!emailRe.test(values.email))
    errors.email = "Enter a valid email address.";
  if (values.password.length < 8)
    errors.password = "Use at least 8 characters.";
  if (values.password2 !== values.password)
    errors.password2 = "Passwords don’t match.";
  return errors;
}

/* ─────────────────── Design Assets ─────────────────── */

// Kente-inspired geometric strip
const HeritageStrip = () => (
  <div className="h-2 w-full overflow-hidden flex">
    {[...Array(10)].map((_, i) => (
      <div key={i} className="flex-1 flex">
        <div className="w-1/3 bg-amber-700" />
        <div className="w-1/3 bg-stone-800" />
        <div className="w-1/3 bg-stone-400" />
      </div>
    ))}
  </div>
);

// Background texture pattern
const TexturePattern = () => (
  <svg
    className="absolute inset-0 h-full w-full opacity-[0.02] pointer-events-none"
    xmlns="http://www.w3.org/2000/svg"
  >
    <filter id="noiseFilter">
      <feTurbulence
        type="fractalNoise"
        baseFrequency="0.6"
        stitchTiles="stitch"
      />
    </filter>
    <rect width="100%" height="100%" filter="url(#noiseFilter)" />
  </svg>
);

/* ───────────────────────── Page ─────────────────────────── */
export default function SignUpPage() {
  const [values, setValues] = React.useState<FormValues>({
    name: "",
    email: "",
    password: "",
    password2: "",
  });
  const [errors, setErrors] =
    React.useState<Partial<Record<keyof FormValues, string>>>({});
  const [showPw, setShowPw] = React.useState(false);
  const [showPw2, setShowPw2] = React.useState(false);
  const [busy, setBusy] = React.useState(false);
  const [serverMsg, setServerMsg] = React.useState<string | null>(null);
  const [submitted, setSubmitted] = React.useState<string | null>(null);
  const alertRef = React.useRef<HTMLDivElement>(null);

  function onBlur<K extends keyof FormValues>(key: K) {
    setErrors((e) => ({ ...e, [key]: validate(values)[key] }));
  }
  function onChange<K extends keyof FormValues>(key: K, v: string) {
    setValues((s) => ({ ...s, [key]: v }));
    setErrors((e) => ({ ...e, [key]: undefined }));
    setSubmitted(null);
    setServerMsg(null);
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const errs = validate(values);
    setErrors(errs);
    if (Object.keys(errs).length) {
      requestAnimationFrame(() => {
        document.getElementById("error-summary")?.focus();
        alertRef.current?.scrollIntoView({
          block: "center",
          behavior: "smooth",
        });
      });
      return;
    }

    setBusy(true);
    setServerMsg(null);

    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: values.name.trim(),
          email: values.email.trim().toLowerCase(),
          password: values.password,
        }),
      });

      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        if (res.status === 409)
          setServerMsg("That email is already registered.");
        else if (res.status === 400)
          setServerMsg(data?.error ?? "Invalid form data.");
        else
          setServerMsg(
            data?.error ?? "Registration failed. Please try again.",
          );
        requestAnimationFrame(() => {
          document.getElementById("error-summary")?.focus();
          alertRef.current?.scrollIntoView({
            block: "center",
            behavior: "smooth",
          });
        });
        return;
      }

      // Success
      setSubmitted("Registry updated. Welcome to the Jwara Collective.");
      setTimeout(() => {
        window.location.href = "/login";
      }, 1500);
    } catch {
      setServerMsg(
        "Network error. Please check your connection and try again.",
      );
    } finally {
      setBusy(false);
    }
  }

  const hasErrors = Object.keys(errors).length > 0;

  return (
    <main
      id="content"
      className="relative min-h-[100svh] isolate grid place-items-center overflow-hidden bg-stone-900 px-4 py-8"
    >
      {/* Background: Deep Charcoal with Vignette */}
      <div className="absolute inset-0 z-[-1] bg-stone-950">
        <div className="absolute inset-0 bg-radial-gradient from-stone-800/20 to-stone-950" />
        {/* Abstract geometric lines in background */}
        <svg
          className="absolute left-0 top-0 h-full w-full opacity-[0.03]"
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
        >
          <path
            d="M0 0 L100 100 M20 0 L100 80 M0 20 L80 100"
            stroke="currentColor"
            strokeWidth="0.5"
            className="text-stone-50"
          />
        </svg>
      </div>

      {/* The "Registry" Card */}
      <section
        className="
          relative w-[min(100%,_600px)]
          bg-stone-50
          shadow-[0_25px_50px_-12px_rgba(0,0,0,0.7)]
          overflow-hidden
        "
        role="region"
        aria-labelledby="signup-title"
      >
        <TexturePattern />

        {/* Top Decorative Strip */}
        <HeritageStrip />

        <div className="p-8 sm:p-12 relative z-10">
          <header className="mb-10 text-center">
            <h1
              id="signup-title"
              className="font-serif text-4xl text-stone-900 tracking-tight"
            >
              Become a Patron
            </h1>
          </header>

          {/* SR/live region */}
          <div ref={alertRef} aria-live="polite" className="sr-only" />

          {/* Alerts */}
          {(hasErrors || serverMsg) && (
            <div
              id="error-summary"
              tabIndex={-1}
              role="alert"
              className="mb-8 border-l-4 border-red-600 bg-red-50 px-6 py-4 text-sm text-red-900 shadow-sm"
            >
              <span className="font-bold block mb-1 uppercase text-xs tracking-wider">
                Attention Needed
              </span>
              {serverMsg
                ? serverMsg
                : "Please correct the entries marked below."}
            </div>
          )}

          {/* Success */}
          {submitted && !hasErrors && !serverMsg && (
            <div
              role="status"
              className="mb-8 border-l-4 border-emerald-600 bg-emerald-50 px-6 py-4 text-sm text-emerald-900 shadow-sm"
            >
              <span className="font-bold block mb-1 uppercase text-xs tracking-wider">
                Success
              </span>
              {submitted}
            </div>
          )}

          <form className="space-y-8" onSubmit={onSubmit} noValidate>
            {/* Personal Details Section */}
            <div className="space-y-6">
              <Field
                id="f-name"
                label="Full Name"
                value={values.name}
                onChange={(v) => onChange("name", v)}
                onBlur={() => onBlur("name")}
                error={errors.name}
                autoComplete="name"
              />

              <Field
                id="f-email"
                type="email"
                label="Email Address"
                value={values.email}
                onChange={(v) => onChange("email", v)}
                onBlur={() => onBlur("email")}
                error={errors.email}
                autoComplete="email"
                inputMode="email"
              />
            </div>

            {/* Security Section - Two Columns */}
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
              <Field
                id="f-password"
                type={showPw ? "text" : "password"}
                label="Password"
                value={values.password}
                onChange={(v) => onChange("password", v)}
                onBlur={() => onBlur("password")}
                error={errors.password}
                autoComplete="new-password"
                minLength={8}
                rightElement={
                  <button
                    type="button"
                    className="text-[10px] font-bold uppercase tracking-widest text-stone-400 hover:text-amber-700"
                    onClick={() => setShowPw((v) => !v)}
                  >
                    {showPw ? "Hide" : "Show"}
                  </button>
                }
                help={!errors.password ? "Min. 8 chars" : undefined}
              />

              <Field
                id="f-password2"
                type={showPw2 ? "text" : "password"}
                label="Confirm"
                value={values.password2}
                onChange={(v) => onChange("password2", v)}
                onBlur={() => onBlur("password2")}
                error={errors.password2}
                autoComplete="new-password"
                minLength={8}
                rightElement={
                  <button
                    type="button"
                    className="text-[10px] font-bold uppercase tracking-widest text-stone-400 hover:text-amber-700"
                    onClick={() => setShowPw2((v) => !v)}
                  >
                    {showPw2 ? "Hide" : "Show"}
                  </button>
                }
              />
            </div>

            <div className="pt-6">
              <button
                type="submit"
                disabled={busy}
                className="
                  group relative w-full overflow-hidden bg-stone-900 text-stone-50 h-14
                  transition-all duration-300
                  hover:bg-amber-700 hover:shadow-lg
                  disabled:opacity-70 disabled:cursor-wait
                "
              >
                <span className="relative z-10 font-bold uppercase tracking-[0.2em] text-xs">
                  {busy ? "Registering..." : "Sign the Registry"}
                </span>
                {/* Button Texture */}
                <div className="absolute inset-0 z-0 bg-[url('/noise.png')] opacity-10" />
              </button>
            </div>

            <div className="space-y-4 text-center border-t border-stone-200 pt-6">
              <p className="text-xs text-stone-500 leading-relaxed px-4">
                By joining, you accept our{" "}
                <Link
                  className="underline decoration-stone-300 underline-offset-2 hover:text-amber-700"
                  href="/legal/terms"
                >
                  Terms of Service
                </Link>{" "}
                and{" "}
                <Link
                  className="underline decoration-stone-300 underline-offset-2 hover:text-amber-700"
                  href="/legal/privacy"
                >
                  Privacy Policy
                </Link>
                .
              </p>

              <p className="text-sm text-stone-600">
                Already a patron?{" "}
                <Link
                  className="font-bold text-stone-900 hover:text-amber-700 transition-colors border-b border-stone-900 hover:border-amber-700 pb-0.5"
                  href="/login"
                >
                  Access your account
                </Link>
              </p>
            </div>
          </form>
        </div>
      </section>
    </main>
  );
}

/* ─────────── Field Component (Ledger Style) ─────────── */
function Field({
  id,
  label,
  type = "text",
  value,
  onChange,
  onBlur,
  error,
  help,
  autoComplete,
  inputMode,
  minLength,
  rightElement,
}: {
  id: string;
  label: React.ReactNode;
  type?: React.HTMLInputTypeAttribute;
  value: string;
  onChange: (v: string) => void;
  onBlur?: () => void;
  error?: string;
  help?: string;
  autoComplete?: string;
  inputMode?: React.HTMLAttributes<HTMLInputElement>["inputMode"];
  minLength?: number;
  rightElement?: React.ReactNode;
}) {
  const [focused, setFocused] = React.useState(false);
  const hasValue = value.length > 0;
  const helpId = help && !error ? `${id}-help` : undefined;
  const errId = error ? `${id}-err` : undefined;

  return (
    <div className="relative pt-5">
      <div className="relative flex items=end">
        <input
          id={id}
          type={type}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onBlur={() => {
            setFocused(false);
            onBlur?.();
          }}
          onFocus={() => setFocused(true)}
          autoComplete={autoComplete}
          inputMode={inputMode}
          minLength={minLength}
          aria-invalid={!!error}
          aria-describedby={errId ?? helpId}
          className={`
            block w-full border-b border-stone-300 bg-transparent py-2.5 text-base text-stone-900
            placeholder-transparent focus:outline-none focus:border-amber-700
            transition-all duration-300
            ${error ? "border-red-500 text-red-900" : ""}
          `}
          placeholder={String(label)}
        />

        {/* Floating Label */}
        <label
          htmlFor={id}
          className={`
            absolute left-0 top-3 text-stone-500 transition-all duration-300 pointer-events-none origin-left
            ${
              focused || hasValue
                ? "-translate-y-7 scale-90 text-xs font-bold uppercase tracking-widest text-amber-700"
                : "text-base"
            }
            ${error ? "text-red-600" : ""}
          `}
        >
          {label}
        </label>

        {/* Right Element (Show/Hide) */}
        {rightElement && (
          <div className="absolute right-0 bottom-3">{rightElement}</div>
        )}
      </div>

      {/* Helper / Error Text */}
      <div className="mt-1 h-4">
        {error ? (
          <p
            id={errId}
            role="alert"
            className="text-xs text-red-600 font-medium animate-fade-in-up"
          >
            {error}
          </p>
        ) : help ? (
          <p
            id={helpId}
            className="text-[10px] uppercase tracking-wide text-stone-400"
          >
            {help}
          </p>
        ) : null}
      </div>
    </div>
  );
}
