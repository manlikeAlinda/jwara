"use client";

import * as React from "react";

/**
 * Client-side form wrapper for the Buy Box.
 * - Prevents default page navigation on submit
 * - Keeps ARIA label so VariantGroup can hook into 'submit' events
 */
export default function PurchaseForm({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <form
      className={className}
      aria-label="Purchase controls"
      onSubmit={(e) => {
        // prevent full page reload; VariantGroup validation will run on 'submit'
        e.preventDefault();

        // clear prior error message if visible
        const err = document.getElementById("variant-error");
        if (err) err.classList.add("sr-only");
      }}
      noValidate
    >
      {children}
    </form>
  );
}
