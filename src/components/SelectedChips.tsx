// ===== src/components/SelectedChips.tsx =====
import Link from "next/link";

/* -------------------------------------------------------------------------- */
/* UTILITIES & TYPES                                                          */
/* -------------------------------------------------------------------------- */

type Search = { [k: string]: string | string[] | undefined };

function buildUrlRemoving(
  key: string,
  value: string | null,
  initial: URLSearchParams
) {
  const sp = new URLSearchParams(initial.toString());

  if (value === null) {
    sp.delete(key);
  } else {
    const all = sp.getAll(key).filter((v) => v !== value);
    sp.delete(key);
    for (const v of all) sp.append(key, v);
  }

  const q = sp.toString();
  return q ? `/shop?${q}` : "/shop";
}

/* -------------------------------------------------------------------------- */
/* SUB-COMPONENTS (Design Tokens)                                             */
/* -------------------------------------------------------------------------- */

/**
 * A distinct "Close" icon that feels drawn rather than typed.
 */
const CloseIcon = () => (
  <svg
    width="10"
    height="10"
    viewBox="0 0 12 12"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className="opacity-60 transition-opacity group-hover:opacity-100 group-hover:text-[#C05621]"
  >
    <path
      d="M1 1L11 11M11 1L1 11"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="square"
    />
  </svg>
);

/**
 * The "Tag" component: Replaces the rounded pill.
 * Uses a "Bone" background with a "Charcoal" border.
 */
const Chip = ({
  label,
  value,
  href,
}: {
  label?: string;
  value: React.ReactNode;
  href: string;
}) => (
  <Link
    href={href}
    className="group flex items-center gap-3 border border-[#2D2A26]/10 bg-[#F5F4F0] px-3 py-2 text-sm transition-all hover:border-[#C05621] hover:bg-[#FFF]"
  >
    <span className="flex items-baseline gap-2">
      {/* Label: Uppercase, tracking wide (Utility) */}
      {label && (
        <span className="font-sans text-[10px] font-bold uppercase tracking-widest text-[#2D2A26]/40">
          {label}
        </span>
      )}
      {/* Value: Serif (Editorial/Heritage) */}
      <span className="font-serif text-[#2D2A26]">{value}</span>
    </span>
    <CloseIcon />
  </Link>
);

/* -------------------------------------------------------------------------- */
/* MAIN COMPONENT                                                             */
/* -------------------------------------------------------------------------- */

export default function SelectedChips({ initial }: { initial: Search }) {
  const sp = new URLSearchParams(
    Object.entries(initial).flatMap(([k, v]) => {
      if (Array.isArray(v)) return v.map((it) => [k, it]);
      if (v === undefined) return [];
      return [[k, v]];
    }) as [string, string][]
  );

  const q = sp.get("q");
  const prime = sp.get("prime") === "1";
  const min = sp.get("min");
  const max = sp.get("max");
  const cats = sp.getAll("cat");

  if (!q && !prime && !min && !max && cats.length === 0) return null;

  // Precompute price filter clear URL
  const priceClearHref = (() => {
    if (!min && !max) return "/shop";
    const urlWithoutMax = buildUrlRemoving("max", null, sp);
    const qs = urlWithoutMax.split("?")[1] ?? "";
    const paramsWithoutMax = new URLSearchParams(qs);
    return buildUrlRemoving("min", null, paramsWithoutMax);
  })();

  return (
    <div
      className="mb-8 flex flex-wrap items-center gap-3 border-b border-[#2D2A26]/5 pb-6"
      aria-label="Active filters"
    >
      {/* Label for the filter row - adds context */}
      <span className="mr-2 font-sans text-[10px] uppercase tracking-[0.2em] text-[#2D2A26]/40">
        Active Filters:
      </span>

      {q && (
        <Chip
          label="Search"
          value={`“${q}”`}
          href={buildUrlRemoving("q", null, sp)}
        />
      )}

      {cats.map((c) => (
        <Chip
          key={c}
          label="Category"
          value={c}
          href={buildUrlRemoving("cat", c, sp)}
        />
      ))}

      {(min || max) && (
        <Chip
          label="Price"
          value={
            <>
              {min ? `≥ ${min}` : ""} {min && max ? "–" : ""}{" "}
              {max ? `≤ ${max}` : ""}
            </>
          }
          href={priceClearHref}
        />
      )}

      {prime && (
        <Chip
          value="Prime Collection"
          href={buildUrlRemoving("prime", null, sp)}
        />
      )}

      {/* "Clear All" - Styled as a text link, not a button */}
      <Link
        href="/shop"
        className="ml-auto border-b border-transparent text-[11px] uppercase tracking-[0.15em] text-[#2D2A26]/60 hover:border-[#C05621] hover:text-[#C05621]"
      >
        Reset Ledger
      </Link>
    </div>
  );
}