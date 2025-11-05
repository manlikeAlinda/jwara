// ===== src/components/StickyATCBar.tsx =====
"use client";

export default function StickyATCBar({
  title,
  priceText,
}: {
  title: string;
  priceText: string;
}) {
  return (
    <div
      className="fixed inset-x-0 bottom-0 z-40 bg-white/90 p-3 shadow-[-4px_-8px_24px_rgba(0,0,0,0.06)] backdrop-blur md:hidden"
      role="region"
      aria-label="Quick purchase"
    >
      <div className="container-6xl flex items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-sm text-muted">{title}</p>
          <p className="font-serif text-lg font-bold">{priceText}</p>
        </div>
        
        <button
          type="button"
          className="btn btn--gold h-11 min-w-[44%] text-[15px] focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[var(--gold-300)]"
          aria-label={`Add ${title} to cart`}
        >
          Add to Cart
        </button>
      </div>
      <div className="h-[env(safe-area-inset-bottom)]" aria-hidden />
    </div>
  );
}
