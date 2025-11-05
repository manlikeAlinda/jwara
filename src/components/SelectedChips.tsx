// ===== src/components/SelectedChips.tsx =====
type Search = { [k: string]: string | string[] | undefined };

function buildUrlRemoving(key: string, value: string | null, initial: URLSearchParams) {
  const sp = new URLSearchParams(initial.toString());
  if (value === null) {
    sp.delete(key);
  } else {
    const all = sp.getAll(key).filter(v => v !== value);
    sp.delete(key);
    for (const v of all) sp.append(key, v);
  }
  const q = sp.toString();
  return q ? `/shop?${q}` : "/shop";
}

export default function SelectedChips({ initial }: { initial: Search }) {
  const sp = new URLSearchParams(Object.entries(initial).flatMap(([k, v]) => {
    if (Array.isArray(v)) return v.map(it => [k, it]);
    if (v === undefined) return [];
    return [[k, v]];
  }) as [string, string][]);

  const q = sp.get("q");
  const prime = sp.get("prime") === "1";
  const min = sp.get("min");
  const max = sp.get("max");
  const cats = sp.getAll("cat");

  if (!q && !prime && !min && !max && cats.length === 0) return null;

  return (
    <div className="mb-4 flex flex-wrap items-center gap-2" aria-label="Active filters">
      {q && (
        <a href={buildUrlRemoving("q", null, sp)} className="inline-flex items-center gap-2 rounded-full border px-3 py-1 text-sm">
          “{q}” <span className="text-gray-500">×</span>
        </a>
      )}
      {cats.map((c) => (
        <a key={c} href={buildUrlRemoving("cat", c, sp)} className="inline-flex items-center gap-2 rounded-full border px-3 py-1 text-sm">
          {c} <span className="text-gray-500">×</span>
        </a>
      ))}
      {(min || max) && (
        <a href={buildUrlRemoving("min", null, new URLSearchParams(buildUrlRemoving("max", null, sp).split("?")[1] ?? ""))} className="inline-flex items-center gap-2 rounded-full border px-3 py-1 text-sm">
          Price {min ? `≥ ${min}` : ""} {min && max ? "·" : ""} {max ? `≤ ${max}` : ""} <span className="text-gray-500">×</span>
        </a>
      )}
      {prime && (
        <a href={buildUrlRemoving("prime", null, sp)} className="inline-flex items-center gap-2 rounded-full border px-3 py-1 text-sm">
          Prime <span className="text-gray-500">×</span>
        </a>
      )}
      <a href="/shop" className="ml-auto text-sm text-gray-600 hover:underline">Clear all</a>
    </div>
  );
}
