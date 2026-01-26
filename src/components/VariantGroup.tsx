// ===== src/components/VariantGroup.tsx =====
"use client";

import * as React from "react";

type Props = {
  id: string;
  label: string;
  options: string[];
  required?: boolean;
  variant?: "pill" | "swatch";
  className?: string;
  value?: string | null;                 // NEW: controlled value
  onChange?: (value: string) => void;    // NEW: notify parent
};

export default function VariantGroup({
  id,
  label,
  options,
  required = false,
  variant = "pill",
  className,
  value,
  onChange,
}: Props) {
  const [internalValue, setInternalValue] = React.useState<string | null>(null);

  const isControlled = value !== undefined;
  const currentValue = isControlled ? value : internalValue;

  const handleSelect = (opt: string) => {
    if (!isControlled) {
      setInternalValue(opt);
    }
    if (onChange) {
      onChange(opt);
    }
  };

  React.useEffect(() => {
    // existing behavior: form-level validation hook
    const form = document.querySelector("form[aria-label='Purchase controls']");
    if (!form) return;

    const handler = (e: Event) => {
      const errEl = document.getElementById("variant-error");
      if (!errEl) return;

      const labelText = label || "option";
      if (required && currentValue == null) {
        e.preventDefault();
        errEl.textContent = `Please choose a ${labelText.toLowerCase()}.`;
        errEl.classList.remove("sr-only");
        setTimeout(() => errEl.classList.add("sr-only"), 3000);
      }
    };

    form.addEventListener("submit", handler);
    return () => form.removeEventListener("submit", handler);
  }, [label, required, currentValue]);

  return (
    <fieldset className={className}>
      <legend className="mb-2 text-sm font-semibold text-gray-900">
        {label}
      </legend>
      <div
        role="radiogroup"
        aria-label={label}
        className="flex flex-wrap gap-2"
      >
        {options.map((opt) => {
          const checked = currentValue === opt;
          const common =
            "rounded-lg border px-3 py-2 text-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--gold-300)] data-[checked=true]:ring-2 data-[checked=true]:ring-[var(--gold-500)]";

          return (
            <button
              key={opt}
              id={`${id}-${opt}`}
              role="radio"
              aria-checked={checked}
              data-checked={checked}
              type="button"
              onClick={() => handleSelect(opt)}
              className={
                variant === "swatch"
                  ? `inline-flex items-center gap-2 ${common}`
                  : common
              }
            >
              {variant === "swatch" && (
                <span
                  aria-hidden
                  className="inline-block h-3.5 w-3.5 rounded-full border"
                  style={{
                    background:
                      opt.toLowerCase() === "gold"
                        ? "#caa54b"
                        : opt.toLowerCase() === "indigo"
                        ? "#2d3e8b"
                        : opt.toLowerCase() === "emerald"
                        ? "#316a4a"
                        : "#ddd",
                  }}
                />
              )}
              {opt}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}
