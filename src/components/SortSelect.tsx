// ===== src/components/SortSelect.tsx =====
"use client";

import * as React from "react";
import { useRouter, useSearchParams } from "next/navigation";

const OPTIONS = [
  { value: "", label: "Featured" },
  { value: "newest", label: "Newest" },
  { value: "price-asc", label: "Price: Low → High" },
  { value: "price-desc", label: "Price: High → Low" },
];

export default function SortSelect({ initialSort = "" }: { initialSort?: string }) {
  const router = useRouter();
  const sp = useSearchParams();

  function onChange(e: React.ChangeEvent<HTMLSelectElement>) {
    const val = e.currentTarget.value;
    const next = new URLSearchParams(sp.toString());
    if (val) next.set("sort", val);
    else next.delete("sort");
    router.replace(`/shop?${next.toString()}`, { scroll: false });
  }

  return (
    <label className="inline-flex items-center gap-2 text-sm">
      <span className="text-gray-600">Sort</span>
      <select
        className="rounded-md border border-gray-300 px-2 py-1 text-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--gold-300)]"
        defaultValue={initialSort}
        onChange={onChange}
        aria-label="Sort results"
      >
        {OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
    </label>
  );
}
