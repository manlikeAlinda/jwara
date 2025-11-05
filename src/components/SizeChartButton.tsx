"use client";

import * as React from "react";

export default function SizeChartButton() {
  const [open, setOpen] = React.useState(false);
  const dialogRef = React.useRef<HTMLDivElement>(null);
  const btnRef = React.useRef<HTMLButtonElement>(null);

  const sizeData = [
    { s: "XS", b: "78–82", w: "60–64", h: "84–88" },
    { s: "S",  b: "83–87", w: "65–69", h: "89–94" },
    { s: "M",  b: "88–93", w: "70–75", h: "95–100" },
    { s: "L",  b: "94–100", w: "76–82", h: "101–107" },
    { s: "XL", b: "101–108", w: "83–90", h: "108–115" },
  ];

  React.useEffect(() => {
    if (!open) return;
    const onEsc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onEsc);
    return () => window.removeEventListener("keydown", onEsc);
  }, [open]);

  React.useEffect(() => {
    if (!open && btnRef.current) btnRef.current.focus({ preventScroll: true });
  }, [open]);

  return (
    <>
      <button
        ref={btnRef}
        type="button"
        className="chip chip--prime"
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls="sizechart-dialog"
      >
        <svg width="12" height="12" aria-hidden="true"><use href="#icon-star" /></svg>
        Size chart
      </button>

      {open && (
        <div
          id="sizechart-dialog"
          role="dialog"
          aria-modal="true"
          aria-labelledby="sizechart-title"
          className="fixed inset-0 z-60 flex items-center justify-center bg-black/75"
          onClick={(e) => { if (e.target === e.currentTarget) setOpen(false); }}
        >
          <div
            ref={dialogRef}
            className="relative z-70 w-full max-w-2xl rounded-2xl border border-[var(--border)] bg-white/95 p-6 shadow-lg backdrop-blur-md"
          >
            <div className="flex items-start justify-between gap-4">
              <h2 id="sizechart-title" className="font-serif text-[clamp(20px,2.6vw,28px)] leading-tight">Size Chart</h2>
              <button type="button" aria-label="Close size chart" className="icon-btn" onClick={() => setOpen(false)}>
                <svg width="18" height="18" aria-hidden="true" viewBox="0 0 24 24">
                  <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" />
                </svg>
              </button>
            </div>

            <div
              className="mt-4 h-1 w-24 rounded-full"
              style={{ background: "linear-gradient(105deg, var(--gold-500), var(--gold-700))", opacity: 0.35 }}
              aria-hidden="true"
            />

            <div className="mt-6 overflow-x-auto">
              <table className="w-full border-separate border-spacing-0 text-sm">
                <thead>
                  <tr className="text-left text-gray-700">
                    <th className="sticky left-0 bg-white/95 p-3 font-semibold">Size</th>
                    <th className="p-3 font-semibold">Bust (cm)</th>
                    <th className="p-3 font-semibold">Waist (cm)</th>
                    <th className="p-3 font-semibold">Hips (cm)</th>
                  </tr>
                </thead>
                <tbody>
                  {sizeData.map((r, i) => (
                    <tr key={r.s} className={i % 2 ? "bg-gray-50" : ""}>
                      <th className="sticky left-0 bg-inherit p-3 font-semibold">{r.s}</th>
                      <td className="p-3">{r.b}</td>
                      <td className="p-3">{r.w}</td>
                      <td className="p-3">{r.h}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <p className="mt-4 text-xs text-gray-600">
              Tip: If you’re between sizes, choose the larger size for a relaxed fit.
            </p>
          </div>
        </div>
      )}
    </>
  );
}
