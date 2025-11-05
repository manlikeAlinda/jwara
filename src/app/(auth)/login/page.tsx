"use client";

import * as React from "react";
import Link from "next/link";
import { signIn } from "next-auth/react";

/* ─────────── Config & Utilities ─────────── */
const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/i;
const POST_LOGIN = "/post-login";              // server-controlled hop
const MAX_EMAIL_LEN = 254;                     // RFC 5321 practical limit
const MAX_PW_LEN = 1024;                       // prevent pathological payloads

type AutoCap = "none" | "on" | "sentences" | "words" | "characters";

type FormValues = {
  email: string;
  password: string;
  remember: boolean;
};

function validate(values: FormValues) {
  const errors: Partial<Record<keyof FormValues, string>> = {};
  const email = values.email.trim();

  // Email: required + shape
  if (!email || !emailRe.test(email)) {
    errors.email = "Enter a valid email address.";
  }

  // Password: required (policy complexity stays server-side)
  if (!values.password) {
    errors.password = "Enter your password.";
  }

  return errors;
}

/* ─────────── Page ─────────── */
export default function SignInPage() {
  const [values, setValues] = React.useState<FormValues>({
    email: "",
    password: "",
    remember: true,
  });

  // Submit-gated validation state
  const [errors, setErrors] = React.useState<Partial<Record<keyof FormValues, string>>>({});
  const [submitTried, setSubmitTried] = React.useState(false);

  // UX state
  const [showPw, setShowPw] = React.useState(false);
  const [submitted, setSubmitted] = React.useState<string | null>(null);
  const [busy, setBusy] = React.useState(false);
  const [serverMsg, setServerMsg] = React.useState<string | null>(null);
  const alertRef = React.useRef<HTMLDivElement>(null);

  // Stable handlers
  const onChange = React.useCallback(<K extends keyof FormValues>(key: K, v: FormValues[K]) => {
    setValues((s) => ({ ...s, [key]: v }));

    // During typing, only clear the specific field error if a submit was attempted.
    if (submitTried) {
      setErrors((prev) => (prev[key] ? { ...prev, [key]: undefined } : prev));
    }

    // Reset ephemeral messages
    setSubmitted(null);
    setServerMsg(null);
  }, [submitTried]);

  const onSubmit = React.useCallback(async (e: React.FormEvent) => {
    e.preventDefault();

    // Mark submit intent once; from now on, visuals may render
    if (!submitTried) setSubmitTried(true);

    // Validate on submit
    const errs = validate(values);
    setErrors(errs);

    if (Object.keys(errs).length) {
      // Only on failed submit do we surface the banner + focus
      requestAnimationFrame(() => {
        document.getElementById("error-summary")?.focus();
        alertRef.current?.scrollIntoView({ block: "center", behavior: "smooth" });
      });
      return;
    }

    // Guard against double-submits
    if (busy) return;

    setBusy(true);
    setServerMsg(null);

    try {
      // Hardcode callbackUrl to a local path to avoid open-redirects from query tampering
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
        // Server decides the real destination based on role at /post-login
        // Use a same-origin guard (defensive; NextAuth should already return same-origin)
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
          alertRef.current?.scrollIntoView({ block: "center", behavior: "smooth" });
        });
      }
    } catch {
      setBusy(false);
      setServerMsg("Unexpected error during sign-in. Please retry.");
    }
  }, [values, submitTried, busy]);

  const hasErrors = Object.keys(errors).length > 0;
  const showClientAlert = (submitTried && hasErrors) || !!serverMsg;

  return (
    <main
      id="content"
      className="
        relative min-h-[100svh] isolate grid place-items-center overflow-hidden px-4
        bg-[var(--brand-bg)]
        bg-gradient-to-br
        from-[color-mix(in_srgb,var(--brand-bg)_80%,white)]
        via-[var(--bg-soft)]
        to-[color-mix(in_srgb,var(--brand-primary)_6%,var(--brand-bg))]
      "
    >
      {/* non-interactive backdrop */}
      <div
        aria-hidden
        className="auth-motif pointer-events-none absolute inset-0 -z-10 opacity-20"
        style={{
          background:
            "url('/auth-leaves.jpg') center/cover no-repeat, radial-gradient(120% 100% at 50% 0%, transparent 0%, rgba(0,0,0,.18) 100%)",
          mixBlendMode: "multiply",
        }}
      />

      <section
        className="
          w-[min(100%,_560px)]
          rounded-2xl overflow-hidden
          border border-[var(--border)]
          bg-white/92 backdrop-blur-md
          shadow-[0_12px_40px_rgba(0,0,0,.12)]
          p-6 sm:p-8
        "
        role="region"
        aria-labelledby="signin-title"
      >
        <header className="mb-4 text-center">
          <h1 id="signin-title" className="font-serif text-[clamp(22px,2.6vw,28px)] font-semibold">
            Sign in
          </h1>
        </header>

        {/* SR/live region (kept inert until alert appears) */}
        <div ref={alertRef} aria-live="polite" className="sr-only" />

        {/* Error summary — submit-gated */}
        {showClientAlert && (
          <div
            id="error-summary"
            tabIndex={-1}
            role="alert"
            className="mb-3 rounded-md border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-800"
          >
            {serverMsg ? serverMsg : "Please fix the highlighted fields."}{" "}
            {!serverMsg && (
              <a
                href={`#${errors.email ? "f-email" : "f-password"}`}
                className="underline underline-offset-2 font-semibold"
              >
                Jump to first
              </a>
            )}
          </div>
        )}

        {/* Success — only when no errors and no server message */}
        {submitted && !hasErrors && !serverMsg && (
          <div
            role="status"
            className="mb-3 rounded-md border border-emerald-300 bg-emerald-50 px-3 py-2 text-sm text-emerald-900"
          >
            {submitted}
          </div>
        )}

        <form
          className="space-y-4"
          onSubmit={onSubmit}
          noValidate
          autoComplete="off"
          name="_noauto"
        >
          {/* Honeypots (keep to dissuade naïve autofill/bots) */}
          <input type="text" name="username" autoComplete="username" tabIndex={-1} aria-hidden="true" className="hidden" />
          <input type="password" name="password" autoComplete="current-password" tabIndex={-1} aria-hidden="true" className="hidden" />

          {/* Email */}
          <Field
            id="f-email"
            name="_email"
            type="email"
            label="Your email"
            value={values.email}
            onChange={(v) => onChange("email", v)}
            error={submitTried ? errors.email : undefined}  // submit-gated visuals
            autoComplete="off"
            inputMode="email"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            maxLength={MAX_EMAIL_LEN}
          />

          {/* Password + actions */}
          <div className="space-y-2">
            <Field
              id="f-password"
              name="_password"
              type={showPw ? "text" : "password"}
              label={
                <div className="flex items-center justify-between">
                  <span>Password</span>
                  <button
                    type="button"
                    className="form-ghost"
                    onClick={() => setShowPw((v) => !v)}
                    aria-pressed={showPw}
                    aria-label={showPw ? "Hide password" : "Show password"}
                  >
                    {showPw ? "Hide" : "Show"}
                  </button>
                </div>
              }
              value={values.password}
              onChange={(v) => onChange("password", v)}
              error={submitTried ? errors.password : undefined} // submit-gated visuals
              autoComplete="off"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              inputMode="text"
              maxLength={MAX_PW_LEN}
            />

            <div className="flex items-center justify-between gap-3">
              <label className="inline-flex items-center gap-2 text-[14px]">
                <input
                  id="remember"
                  name="remember"
                  type="checkbox"
                  className="h-4 w-4 rounded border-[var(--border)] text-[var(--gold-600)] focus-visible:outline-[3px] focus-visible:outline-offset-2 focus-visible:outline-[var(--gold-300)]"
                  checked={values.remember}
                  onChange={(e) => onChange("remember", e.target.checked)}
                />
                <span>Remember me</span>
              </label>

              <Link href="/forgot" className="form-link text-sm">
                Forgot password?
              </Link>
            </div>
          </div>

          {/* CTA */}
          <button
            type="submit"
            disabled={busy}
            className="
              btn btn--gold w-full h-11 text-[15px]
              focus-visible:outline-[3px] focus-visible:outline-offset-3
              focus-visible:outline-[var(--gold-300)]
              disabled:opacity-60 disabled:cursor-not-allowed
            "
            aria-label="Sign in to your account"
          >
            {busy ? "Signing in..." : "Sign in"}
          </button>

          {/* Alternate path */}
          <p className="text-sm text-muted text-center">
            New to Jwara?{" "}
            <Link className="form-link font-semibold" href="/signup">
              Create an account
            </Link>
          </p>
        </form>
      </section>
    </main>
  );
}

/* ─────────── Field (memoized) ─────────── */
type FieldProps = {
  id: string;
  name: string;
  label: React.ReactNode;
  type?: React.HTMLInputTypeAttribute;
  value: string;
  onChange: (v: string) => void;
  error?: string;
  autoComplete?: string;
  inputMode?: React.HTMLAttributes<HTMLInputElement>["inputMode"];
  autoCapitalize?: AutoCap;
  autoCorrect?: string;
  spellCheck?: boolean;
  maxLength?: number;
};

const Field = React.memo(function Field({
  id,
  name,
  label,
  type = "text",
  value,
  onChange,
  error,
  autoComplete = "off",
  inputMode,
  autoCapitalize = "none",
  autoCorrect = "off",
  spellCheck = false,
  maxLength,
}: FieldProps) {
  const errId = error ? `${id}-err` : undefined;

  return (
    <div className="form-field">
      <label htmlFor={id} className="form-label">{label}</label>
      <input
        id={id}
        name={name}
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        autoComplete={autoComplete}
        inputMode={inputMode}
        autoCapitalize={autoCapitalize}
        autoCorrect={autoCorrect}
        spellCheck={spellCheck}
        aria-invalid={!!error}
        aria-describedby={errId}
        maxLength={maxLength}
        className={`
          block w-full rounded-lg
          bg-white
          border border-[color-mix(in_srgb,var(--border)_85%,white)]
          px-3.5 py-2.5 text-[15px]
          shadow-[inset_0_1px_0_rgba(255,255,255,.6)]
          transition-[box-shadow,border-color,background-color] duration-200
          focus:outline-none focus:border-[var(--gold-500)]
          focus:shadow-[0_0_0_3px_color-mix(in_srgb,var(--gold-300)_44%,transparent)]
          ${error ? "border-red-400 focus:border-red-500 focus:shadow-[0_0_0_3px_rgba(248,113,113,.35)]" : ""}
        `}
      />
      {error && (
        <p id={errId} role="alert" className="form-error">{error}</p>
      )}
    </div>
  );
});
