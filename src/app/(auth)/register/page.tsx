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
  if (!emailRe.test(values.email)) errors.email = "Enter a valid email address.";
  if (values.password.length < 8) errors.password = "Use at least 8 characters.";
  if (values.password2 !== values.password) errors.password2 = "Passwords don’t match.";
  return errors;
}

/* ───────────────────────── Page ─────────────────────────── */
export default function SignUpPage() {
  const [values, setValues] = React.useState<FormValues>({
    name: "",
    email: "",
    password: "",
    password2: "",
  });
  const [errors, setErrors] = React.useState<Partial<Record<keyof FormValues, string>>>({});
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
        alertRef.current?.scrollIntoView({ block: "center", behavior: "smooth" });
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
        if (res.status === 409) setServerMsg("That email is already registered.");
        else if (res.status === 400) setServerMsg(data?.error ?? "Invalid form data.");
        else setServerMsg(data?.error ?? "Registration failed. Please try again.");
        requestAnimationFrame(() => {
          document.getElementById("error-summary")?.focus();
          alertRef.current?.scrollIntoView({ block: "center", behavior: "smooth" });
        });
        return;
      }

      // Success: show message, then redirect to Sign In
      setSubmitted("Account created! You can sign in now.");
      setTimeout(() => {
        window.location.href = "/login"; // keep your existing link target
      }, 800);
    } catch {
      setServerMsg("Network error. Please check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  const hasErrors = Object.keys(errors).length > 0;

  return (
    <main
      id="content"
      className="
        relative min-h-[100svh] isolate
        grid place-items-center overflow-hidden
        bg-[var(--brand-bg)]
        bg-gradient-to-br
        from-[color-mix(in_srgb,var(--brand-bg)_80%,white)]
        via-[var(--bg-soft)]
        to-[color-mix(in_srgb,var(--brand-primary)_6%,var(--brand-bg))]
        px-4
      "
    >
      {/* Subtle motif; hidden on very small screens */}
      <div
        aria-hidden
        className="auth-motif pointer-events-none absolute inset-0 -z-10 opacity-20"
        style={{
          background:
            "url('/auth-leaves.jpg') center/cover no-repeat, radial-gradient(120% 100% at 50% 0%, transparent 0%, rgba(0,0,0,.18) 100%)",
          mixBlendMode: "multiply",
        }}
      />

      {/* Centered auth card */}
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
        aria-labelledby="signup-title"
      >
        <header className="mb-4 text-center">
          <h1
            id="signup-title"
            className="font-serif text-[clamp(22px,2.6vw,28px)] font-semibold"
          >
            Create your account
          </h1>
        </header>

        {/* SR/live region */}
        <div ref={alertRef} aria-live="polite" className="sr-only" />

        {/* Error summary (client or server) */}
        {(hasErrors || serverMsg) && (
          <div
            id="error-summary"
            tabIndex={-1}
            role="alert"
            className="mb-3 rounded-md border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-800"
          >
            {serverMsg ? serverMsg : "Please fix the highlighted fields."}{" "}
            {!serverMsg && (
              <a
                href={`#f-${Object.keys(errors)[0]}`}
                className="underline underline-offset-2 font-semibold"
              >
                Jump to first
              </a>
            )}
          </div>
        )}

        {/* Success */}
        {submitted && !hasErrors && !serverMsg && (
          <div
            role="status"
            className="mb-3 rounded-md border border-emerald-300 bg-emerald-50 px-3 py-2 text-sm text-emerald-900"
          >
            {submitted}
          </div>
        )}

        <form className="space-y-3" onSubmit={onSubmit} noValidate>
          <Field
            id="f-name"
            label="Your name"
            value={values.name}
            onChange={(v) => onChange("name", v)}
            onBlur={() => onBlur("name")}
            error={errors.name}
            autoComplete="name"
          />

          <Field
            id="f-email"
            type="email"
            label="Your email"
            value={values.email}
            onChange={(v) => onChange("email", v)}
            onBlur={() => onBlur("email")}
            error={errors.email}
            autoComplete="email"
            inputMode="email"
          />

          <Field
            id="f-password"
            type={showPw ? "text" : "password"}
            label={
              <div className="flex items-center justify-between">
                <span>Create password</span>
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
            onBlur={() => onBlur("password")}
            error={errors.password}
            autoComplete="new-password"
            minLength={8}
            help={!errors.password ? "Use at least 8 characters." : undefined}
          />

          <Field
            id="f-password2"
            type={showPw2 ? "text" : "password"}
            label={
              <div className="flex items-center justify-between">
                <span>Repeat password</span>
                <button
                  type="button"
                  className="form-ghost"
                  onClick={() => setShowPw2((v) => !v)}
                  aria-pressed={showPw2}
                  aria-label={showPw2 ? "Hide repeated password" : "Show repeated password"}
                >
                  {showPw2 ? "Hide" : "Show"}
                </button>
              </div>
            }
            value={values.password2}
            onChange={(v) => onChange("password2", v)}
            onBlur={() => onBlur("password2")}
            error={errors.password2}
            autoComplete="new-password"
            minLength={8}
          />

          <button
            type="submit"
            disabled={busy}
            className="
              btn btn--gold w-full h-11 text-[15px]
              focus-visible:outline-[3px] focus-visible:outline-offset-3
              focus-visible:outline-[var(--gold-300)]
              disabled:opacity-60 disabled:cursor-not-allowed
            "
          >
            {busy ? "Creating..." : "Create account"}
          </button>

          <p className="text-[12px] leading-[1.45] text-muted text-center">
            By creating an account, you agree to our{" "}
            <Link className="form-link" href="/legal/terms">Terms</Link> and{" "}
            <Link className="form-link" href="/legal/privacy">Privacy Policy</Link>.
          </p>

          <p className="text-sm text-muted text-center">
            Already a member?{" "}
            <Link className="form-link font-semibold" href="/login">
              Sign in here
            </Link>
          </p>
        </form>
      </section>
    </main>
  );
}

/* ─────────── Field component (accessible + themed) ─────────── */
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
}) {
  const helpId = help && !error ? `${id}-help` : undefined;
  const errId = error ? `${id}-err` : undefined;

  return (
    <div className="form-field">
      <label htmlFor={id} className="form-label">{label}</label>
      <input
        id={id}
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onBlur={onBlur}
        autoComplete={autoComplete}
        inputMode={inputMode}
        minLength={minLength}
        aria-invalid={!!error}
        aria-describedby={errId ?? helpId}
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
      {help && !error && (
        <p id={helpId} className="mt-1 text-[12px] leading-[1.45] text-muted">{help}</p>
      )}
      {error && (
        <p id={errId} role="alert" className="form-error">{error}</p>
      )}
    </div>
  );
}
