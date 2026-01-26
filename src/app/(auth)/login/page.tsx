"use client";

import * as React from "react";
import Link from "next/link";
import { signIn } from "next-auth/react";

/* ─────────── Config & Utilities ─────────── */
const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/i;
const POST_LOGIN = "/post-login";
const MAX_EMAIL_LEN = 254;
const MAX_PW_LEN = 1024;

type FormValues = {
  email: string;
  password: string;
  remember: boolean;
};

function validate(values: FormValues) {
  const errors: Partial<Record<keyof FormValues, string>> = {};
  const email = values.email.trim();

  if (!email || !emailRe.test(email)) {
    errors.email = "Enter a valid email address.";
  }
  if (!values.password) {
    errors.password = "Enter your password.";
  }
  return errors;
}

/* ─────────── Design Assets ─────────── */

// Subtle woven pattern for the background
const WovenPattern = () => (
  <svg
    className="absolute inset-0 h-full w-full opacity-[0.03]"
    xmlns="http://www.w3.org/2000/svg"
  >
    <defs>
      <pattern
        id="weave"
        x="0"
        y="0"
        width="40"
        height="40"
        patternUnits="userSpaceOnUse"
      >
        <path
          d="M0 10h40v1H0zM0 30h40v1H0zM10 0v40h1V0zM30 0v40h1V0z"
          fill="currentColor"
        />
      </pattern>
    </defs>
    <rect width="100%" height="100%" fill="url(#weave)" />
  </svg>
);

// Geometric Brand Seal

/* ─────────── Page Component ─────────── */
export default function SignInPage() {
  const [values, setValues] = React.useState<FormValues>({
    email: "",
    password: "",
    remember: true,
  });

  const [errors, setErrors] =
    React.useState<Partial<Record<keyof FormValues, string>>>({});
  const [submitTried, setSubmitTried] = React.useState(false);
  const [showPw, setShowPw] = React.useState(false);
  const [submitted, setSubmitted] = React.useState<string | null>(null);
  const [busy, setBusy] = React.useState(false);
  const [serverMsg, setServerMsg] = React.useState<string | null>(null);
  const alertRef = React.useRef<HTMLDivElement>(null);

  const onChange = React.useCallback(
    <K extends keyof FormValues>(key: K, v: FormValues[K]) => {
      setValues((s) => ({ ...s, [key]: v }));
      if (submitTried) {
        setErrors((prev) => (prev[key] ? { ...prev, [key]: undefined } : prev));
      }
      setSubmitted(null);
      setServerMsg(null);
    },
    [submitTried],
  );

  const onSubmit = React.useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      if (!submitTried) setSubmitTried(true);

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

      if (busy) return;
      setBusy(true);
      setServerMsg(null);

      try {
        const res = await signIn("credentials", {
          redirect: false,
          email: values.email.trim(),
          password: values.password,
          callbackUrl: POST_LOGIN,
        });

        setBusy(false);

        if (!res) {
          setServerMsg("Login service is unavailable. Please try again.");
          return;
        }

        if (res.ok) {
          setSubmitted("Signed in successfully. Welcome back!");
          try {
            const nextUrl = new URL(res.url ?? POST_LOGIN, window.location.origin);
            if (nextUrl.origin === window.location.origin) {
              window.location.assign(nextUrl.toString());
            } else {
              window.location.assign(POST_LOGIN);
            }
          } catch {
            window.location.assign(POST_LOGIN);
          }
        } else {
          setServerMsg("Invalid email or password.");
          requestAnimationFrame(() => {
            document.getElementById("error-summary")?.focus();
            alertRef.current?.scrollIntoView({
              block: "center",
              behavior: "smooth",
            });
          });
        }
      } catch {
        setBusy(false);
        setServerMsg("Unexpected error during sign-in. Please retry.");
      }
    },
    [values, submitTried, busy],
  );

  const hasErrors = Object.keys(errors).length > 0;
  const showClientAlert = (submitTried && hasErrors) || !!serverMsg;

  return (
    <main
      id="content"
      className="relative min-h-[100svh] isolate grid place-items-center overflow-hidden px-4 bg-stone-900 text-stone-900"
    >
      {/* Background Layer: Warm Charcoal with Woven Pattern */}
      <div className="absolute inset-0 z-[-1] bg-stone-900 text-stone-500">
        <WovenPattern />
        {/* Vignette */}
        <div className="absolute inset-0 bg-radial-gradient from-transparent to-stone-950/80" />
      </div>

      <section
        className="
          relative w-[min(100%,_480px)]
          bg-stone-50
          shadow-[0_20px_50px_-12px_rgba(0,0,0,0.5)]
          p-8 sm:p-12
          border-t-[6px] border-amber-700
        "
        role="region"
        aria-labelledby="signin-title"
      >
        {/* Tactile Noise Texture for 'Paper' feel */}

        <div className="pointer-events-none absolute inset-0 z-0 bg-[url('/noise.png')] opacity-[0.04]" />

        <div className="relative z-10">

          <header className="mb-8 text-center">
            <h1 id="signin-title" className="font-serif text-3xl text-stone-900">
              Welcome Back
            </h1>
            <p className="mt-2 text-sm text-stone-500 uppercase tracking-widest">
              Access your studio
            </p>
          </header>

          {/* SR/live region */}
          <div ref={alertRef} aria-live="polite" className="sr-only" />

          {/* Alerts */}
          {showClientAlert && (
            <div
              id="error-summary"
              tabIndex={-1}
              role="alert"
              className="mb-6 border-l-2 border-red-500 bg-red-50 px-4 py-3 text-sm text-red-900"
            >
              {serverMsg ? serverMsg : "Please correct the fields below."}
            </div>
          )}

          {submitted && !hasErrors && !serverMsg && (
            <div
              role="status"
              className="mb-6 border-l-2 border-emerald-500 bg-emerald-50 px-4 py-3 text-sm text-emerald-900"
            >
              {submitted}
            </div>
          )}

          <form
            className="space-y-8"
            onSubmit={onSubmit}
            noValidate
            autoComplete="off"
          >
            {/* Honeypots */}
            <input
              type="text"
              name="username"
              autoComplete="username"
              tabIndex={-1}
              aria-hidden="true"
              className="hidden"
            />
            <input
              type="password"
              name="password"
              autoComplete="current-password"
              tabIndex={-1}
              aria-hidden="true"
              className="hidden"
            />

            {/* Email Input - Underlined Style */}
            <Field
              id="f-email"
              name="_email"
              type="email"
              label="Email Address"
              value={values.email}
              onChange={(v) => onChange("email", v)}
              error={submitTried ? errors.email : undefined}
              inputMode="email"
              autoComplete="email"
              maxLength={MAX_EMAIL_LEN}
            />

            {/* Password Input - Underlined Style */}
            <div className="space-y-2">
              <Field
                id="f-password"
                name="_password"
                type={showPw ? "text" : "password"}
                label="Password"
                value={values.password}
                onChange={(v) => onChange("password", v)}
                error={submitTried ? errors.password : undefined}
                maxLength={MAX_PW_LEN}
                rightElement={
                  <button
                    type="button"
                    className="text-xs font-bold uppercase tracking-wider text-stone-400 hover:text-amber-700 transition-colors"
                    onClick={() => setShowPw((v) => !v)}
                  >
                    {showPw ? "Hide" : "Show"}
                  </button>
                }
              />

              <div className="flex items-center justify-between pt-2">
                <label className="inline-flex items-center gap-2 text-sm text-stone-600 hover:text-stone-900 cursor-pointer">
                  <input
                    type="checkbox"
                    className="h-4 w-4 rounded-sm border-stone-300 text-amber-700 focus:ring-amber-700/20"
                    checked={values.remember}
                    onChange={(e) => onChange("remember", e.target.checked)}
                  />
                  <span>Remember me</span>
                </label>

                <Link
                  href="/forgot-password"
                  className="text-sm text-stone-500 hover:text-amber-700 transition-colors underline decoration-stone-300 underline-offset-4 hover:decoration-amber-700"
                >
                  Recovery
                </Link>
              </div>
            </div>

            {/* CTA Button - The "Seal" */}
            <button
              type="submit"
              disabled={busy}
              className="
                w-full bg-stone-900 text-stone-50 h-12 
                font-bold uppercase tracking-[0.15em] text-xs
                transition-all duration-300
                hover:bg-amber-700 hover:shadow-lg
                disabled:opacity-70 disabled:cursor-wait
              "
            >
              {busy ? "Authenticating..." : "Sign In"}
            </button>

            <div className="text-center border-t border-stone-100 pt-6">
              <p className="text-sm text-stone-500">
                No account?{" "}
                <Link
                  className="font-bold text-stone-900 hover:text-amber-700 transition-colors"
                  href="/signup"
                >
                  Join the Studio
                </Link>
              </p>
            </div>
          </form>
        </div>
      </section>
    </main>
  );
}

/* ─────────── Field Component (Underlined) ─────────── */

type FieldProps = {
  id: string;
  name: string;
  label: string;
  type?: React.HTMLInputTypeAttribute;
  value: string;
  onChange: (v: string) => void;
  error?: string;
  rightElement?: React.ReactNode;
} & Omit<
  React.InputHTMLAttributes<HTMLInputElement>,
  "id" | "name" | "value" | "onChange" | "type"
>;

const Field = React.memo(function Field({
  id,
  name,
  label,
  type = "text",
  value,
  onChange,
  error,
  rightElement,
  ...props
}: FieldProps) {
  const [focused, setFocused] = React.useState(false);
  const hasValue = value.length > 0;
  const errId = error ? `${id}-err` : undefined;

  return (
    <div className="relative pt-4">
      <div className="relative flex items-end">
        <input
          id={id}
          name={name}
          type={type}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          aria-invalid={!!error}
          aria-describedby={errId}
          className={`
            block w-full border-b-2 bg-transparent py-2 text-base text-stone-900
            placeholder-transparent focus:outline-none
            ${error
              ? "border-red-400"
              : focused
                ? "border-amber-700"
                : "border-stone-200"
            }
            transition-colors duration-300
          `}
          placeholder={label}
          {...props}
        />

        {/* Floating Label */}
        <label
          htmlFor={id}
          className={`
            absolute left-0 top-2 text-stone-500 transition-all duration-300 pointer-events-none
            ${focused || hasValue
              ? "-translate-y-6 text-xs uppercase tracking-widest text-amber-700/80"
              : "text-base"
            }
          `}
        >
          {label}
        </label>

        {/* Right Element (e.g., Show/Hide) */}
        {rightElement && (
          <div className="absolute right-0 bottom-2">{rightElement}</div>
        )}
      </div>

      {/* Error Message */}
      <div
        className={`overflow-hidden transition-all duration-300 ${error ? "max-h-6 mt-1" : "max-h-0"
          }`}
      >
        <p
          id={errId}
          role="alert"
          className="text-xs text-red-600 font-medium"
        >
          {error}
        </p>
      </div>
    </div>
  );
});
