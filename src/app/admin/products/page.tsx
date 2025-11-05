"use client";

import * as React from "react";
import { createPortal } from "react-dom";
import { nanoid } from "nanoid";

/* =============================================================================
   Types
   ========================================================================== */

type PublishStatus = "Draft" | "Active" | "Archived";

type Variant = {
  id: string;
  title: string; // e.g. "Default" or "Red / M"
  sku: string;
  price: number; // sell
  cost?: number; // COGS basis
  inventory: {
    track: boolean;
    qty: number; // on-hand
    reorderPoint?: number;
  };
};

type Product = {
  id: string;
  title: string;
  status: PublishStatus;
  category?: string;
  tags: string[];
  price: number; // default/base price (used when variant price omitted)
  cost?: number; // default/base cost
  variants: Variant[]; // can be single-variant ("Default")
  imageUrl?: string;
  updatedAt: string; // ISO
};

/* =============================================================================
   Constants & Utilities
   ========================================================================== */

const STATUS: PublishStatus[] = ["Draft", "Active", "Archived"];
const CATEGORIES = [
  "Tees",
  "Hoodies",
  "Accessories",
  "Services",
  "Other",
] as const;

/** Format UGX without decimals */
const UGX = (n: number) =>
  `UGX ${n.toLocaleString("en-UG", { maximumFractionDigits: 0 })}`;

function cx(...parts: Array<string | false | null | undefined>) {
  return parts.filter(Boolean).join(" ");
}

function marginPct(price: number, cost?: number) {
  if (!price) return "—";
  const c = Number(cost) || 0;
  const pct = ((price - c) / price) * 100;
  return `${pct.toFixed(1)}%`;
}

function variantPrice(v: Variant, p: Product) {
  return Number.isFinite(v.price) ? v.price : p.price;
}

function variantCost(v: Variant, p: Product) {
  return Number.isFinite(v.cost ?? NaN) ? (v.cost as number) : p.cost ?? 0;
}

function sumInventory(p: Product) {
  return p.variants.reduce((s, v) => s + (v.inventory.qty || 0), 0);
}

function isLowStock(p: Product) {
  return p.variants.some(
    (v) =>
      v.inventory.track && (v.inventory.reorderPoint ?? 0) >= v.inventory.qty
  );
}

/* =============================================================================
   Sorting
   ========================================================================== */

type SortDir = "asc" | "desc";
type SortKey =
  | "title"
  | "status"
  | "category"
  | "price"
  | "cost"
  | "margin"
  | "inventory"
  | "updatedAt";

type SortState = { key: SortKey; dir: SortDir };

function sortValue(p: Product, key: SortKey): string | number | Date {
  switch (key) {
    case "title":
      return p.title ?? "";
    case "status":
      return p.status ?? "";
    case "category":
      return p.category ?? "";
    case "price": {
      // use min variant price or product base
      const minVariant = Math.min(
        ...p.variants.map((v) => variantPrice(v, p)),
        p.price
      );
      return Number.isFinite(minVariant) ? minVariant : 0;
    }
    case "cost": {
      const minCost = Math.min(
        ...p.variants.map((v) => variantCost(v, p)),
        p.cost ?? 0
      );
      return Number.isFinite(minCost) ? minCost : 0;
    }
    case "margin": {
      // margin % using first variant as representative
      const v = p.variants[0];
      const price = variantPrice(v, p);
      const cost = variantCost(v, p);
      if (!price) return 0;
      return ((price - cost) / price) * 100;
    }
    case "inventory":
      return sumInventory(p);
    case "updatedAt":
      return new Date(p.updatedAt);
  }
}

function compare(
  a: string | number | Date,
  b: string | number | Date,
  dir: SortDir
) {
  let r = 0;
  if (typeof a === "number" && typeof b === "number") r = a - b;
  else if (a instanceof Date && b instanceof Date)
    r = a.getTime() - b.getTime();
  else r = String(a).toLowerCase().localeCompare(String(b).toLowerCase());
  return dir === "asc" ? r : -r;
}

function sortProducts(rows: Product[], sort: SortState): Product[] {
  return [...rows].sort((a, b) =>
    compare(sortValue(a, sort.key), sortValue(b, sort.key), sort.dir)
  );
}

/* =============================================================================
   Demo Data (replace with real API/state)
   ========================================================================== */

const seed: Product[] = [
  {
    id: nanoid(),
    title: "Classic Tee",
    status: "Active",
    category: "Tees",
    tags: ["cotton", "unisex"],
    price: 35000,
    cost: 12000,
    variants: [
      {
        id: nanoid(),
        title: "Default",
        sku: "TEE-CLASSIC-DEFAULT",
        price: 35000,
        cost: 12000,
        inventory: { track: true, qty: 42, reorderPoint: 10 },
      },
    ],
    imageUrl: "/images/tee-1.jpg",
    updatedAt: new Date("2025-02-04").toISOString(),
  },
  {
    id: nanoid(),
    title: "Hoodie Heavy",
    status: "Draft",
    category: "Hoodies",
    tags: ["fleece", "warm"],
    price: 68000,
    cost: 30000,
    variants: [
      {
        id: nanoid(),
        title: "Default",
        sku: "HOODIE-HEAVY-DEFAULT",
        price: 68000,
        cost: 30000,
        inventory: { track: true, qty: 8, reorderPoint: 10 },
      },
    ],
    updatedAt: new Date("2025-02-02").toISOString(),
  },
  {
    id: nanoid(),
    title: "Gift Card 50k",
    status: "Active",
    category: "Services",
    tags: ["gift"],
    price: 50000,
    variants: [
      {
        id: nanoid(),
        title: "Default",
        sku: "GIFT-50K",
        price: 50000,
        inventory: { track: false, qty: 0 },
      },
    ],
    updatedAt: new Date("2025-02-05").toISOString(),
  },
];

/* =============================================================================
   Modal (Portal)
   ========================================================================== */

function useIsomorphicLayoutEffect(
  effect: React.EffectCallback,
  deps: React.DependencyList
) {
  const useLayout =
    typeof window !== "undefined" ? React.useLayoutEffect : React.useEffect;
  useLayout(effect, deps);
}

function Modal({
  open,
  onClose,
  titleId,
  initialFocus,
  className = "w-[min(720px,92vw)]",
  children,
}: {
  open: boolean;
  onClose: () => void;
  titleId?: string;
  initialFocus?: () => HTMLElement | null;
  className?: string;
  children: React.ReactNode;
}) {
  const [mounted, setMounted] = React.useState(false);
  const panelRef = React.useRef<HTMLDivElement | null>(null);

  useIsomorphicLayoutEffect(() => setMounted(true), []);

  React.useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  const onBackdropMouseDown = React.useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      if (!panelRef.current) return;
      if (!panelRef.current.contains(e.target as Node)) onClose();
    },
    [onClose]
  );

  React.useEffect(() => {
    if (!open) return;
    const el =
      (typeof initialFocus === "function" ? initialFocus() : null) ??
      panelRef.current?.querySelector<HTMLElement>("[data-autofocus]") ??
      null;
    el?.focus();
  }, [open, initialFocus]);

  if (!mounted || !open) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[9999] flex items-start justify-center"
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      onMouseDown={onBackdropMouseDown}
    >
      <div className="absolute inset-0 bg-black/45 backdrop-blur-[2px]" />
      <div
        ref={panelRef}
        className={`relative z-[10000] mt-[8vh] rounded-2xl bg-white shadow-2xl ${className}`}
      >
        {children}
      </div>
    </div>,
    document.body
  );
}

/* =============================================================================
   Page
   ========================================================================== */

export default function ProductsPage() {
  // Data
  const [rows, setRows] = React.useState<Product[]>(seed);

  // Controls
  const [q, setQ] = React.useState("");
  const [status, setStatus] = React.useState<"all" | PublishStatus>("all");
  const [category, setCategory] = React.useState<string>("all");
  const [lowStockOnly, setLowStockOnly] = React.useState(false);

  const [sort, setSort] = React.useState<SortState>({
    key: "updatedAt",
    dir: "desc",
  });
  const [page, setPage] = React.useState(1);
  const pageSize = 8;

  // Selection
  const [selected, setSelected] = React.useState<Set<string>>(new Set());

  // Modals
  const [editing, setEditing] = React.useState<Product | null>(null);
  const [openForm, setOpenForm] = React.useState(false);
  const [confirmDel, setConfirmDel] = React.useState<Product | null>(null);

  // Derived
  const filtered = React.useMemo(() => {
    const qlc = q.trim().toLowerCase();
    return rows.filter((p) => {
      const hitText =
        !qlc ||
        p.title.toLowerCase().includes(qlc) ||
        p.tags.some((t) => t.toLowerCase().includes(qlc)) ||
        p.variants.some(
          (v) =>
            v.sku.toLowerCase().includes(qlc) ||
            v.title.toLowerCase().includes(qlc)
        );

      const statusOk = status === "all" || p.status === status;
      const catOk = category === "all" || p.category === category;
      const stockOk = !lowStockOnly || isLowStock(p);

      return hitText && statusOk && catOk && stockOk;
    });
  }, [rows, q, status, category, lowStockOnly]);

  const sorted = React.useMemo(
    () => sortProducts(filtered, sort),
    [filtered, sort]
  );

  const totalPages = Math.max(1, Math.ceil(sorted.length / pageSize));
  React.useEffect(() => {
    if (page > totalPages) setPage(totalPages);
  }, [page, totalPages]);

  const paged = React.useMemo(
    () => sorted.slice((page - 1) * pageSize, page * pageSize),
    [sorted, page]
  );

  const allSelectedOnPage =
    paged.length > 0 && paged.every((p) => selected.has(p.id));

  /* --------------------------------- Actions -------------------------------- */

  const toggleSelectAllOnPage = React.useCallback(() => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (allSelectedOnPage) {
        paged.forEach((p) => next.delete(p.id));
      } else {
        paged.forEach((p) => next.add(p.id));
      }
      return next;
    });
  }, [allSelectedOnPage, paged]);

  const toggleRow = React.useCallback((id: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  }, []);

  const clearSelection = React.useCallback(() => setSelected(new Set()), []);

  const upsertProduct = React.useCallback(
    (payload: Omit<Product, "id" | "updatedAt"> & { id?: string }) => {
      setRows((prev) => {
        if (payload.id) {
          return prev.map((p) =>
            p.id === payload.id
              ? { ...p, ...payload, updatedAt: new Date().toISOString() }
              : p
          );
        }
        return [
          {
            id: nanoid(),
            ...payload,
            updatedAt: new Date().toISOString(),
          },
          ...prev,
        ];
      });
    },
    []
  );

  const deleteProducts = React.useCallback((ids: string[]) => {
    setRows((prev) => prev.filter((p) => !ids.includes(p.id)));
  }, []);

  const bulkSetStatus = React.useCallback(
    (nextStatus: PublishStatus) => {
      setRows((prev) =>
        prev.map((p) =>
          selected.has(p.id)
            ? { ...p, status: nextStatus, updatedAt: new Date().toISOString() }
            : p
        )
      );
      clearSelection();
    },
    [selected, clearSelection]
  );

  const exportCSV = React.useCallback((rowsToExport: Product[]) => {
    const header = [
      "productId",
      "title",
      "status",
      "category",
      "tags",
      "imageUrl",
      "updatedAt",
      "variantId",
      "variantTitle",
      "sku",
      "price",
      "cost",
      "trackInventory",
      "qty",
      "reorderPoint",
    ];
    const lines: string[] = [header.join(",")];
    rowsToExport.forEach((p) => {
      p.variants.forEach((v) => {
        lines.push(
          [
            p.id,
            csvSafe(p.title),
            p.status,
            csvSafe(p.category ?? ""),
            csvSafe(p.tags.join("|")),
            csvSafe(p.imageUrl ?? ""),
            p.updatedAt,
            v.id,
            csvSafe(v.title),
            csvSafe(v.sku),
            variantPrice(v, p),
            variantCost(v, p),
            v.inventory.track ? "1" : "0",
            v.inventory.qty,
            v.inventory.reorderPoint ?? "",
          ].join(",")
        );
      });
    });
    downloadCSV(lines.join("\n"), "products.csv");
  }, []);

  const exportSelected = React.useCallback(() => {
    const list = rows.filter((p) => selected.has(p.id));
    exportCSV(list);
  }, [rows, selected, exportCSV]);

  /* -------------------------------------------------------------------------- */

  return (
    <main id="content" className="bg-[var(--brand-bg)] text-[var(--text)]">
      {/* Header */}
      <header className="container-6xl py-6 md:py-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="font-serif text-[clamp(22px,2.6vw,30px)] font-bold">
              Product Management
            </h1>
            <p className="text-sm text-muted">
              Create, edit, and organize your catalog.
            </p>
          </div>
          <div className="flex items-center gap-2">
            {selected.size > 0 && (
              <div className="mr-2 hidden items-center gap-2 sm:flex">
                <span className="text-xs text-muted">
                  {selected.size} selected
                </span>
                <button className="btn" onClick={() => bulkSetStatus("Active")}>
                  Set Active
                </button>
                <button className="btn" onClick={() => bulkSetStatus("Draft")}>
                  Set Draft
                </button>
                <button
                  className="btn"
                  onClick={() => bulkSetStatus("Archived")}
                >
                  Archive
                </button>
                <button
                  className="btn"
                  onClick={() =>
                    setConfirmDel({
                      id: "bulk",
                      title: `${selected.size} products`,
                      status: "Draft",
                      tags: [],
                      price: 0,
                      variants: [],
                      updatedAt: new Date().toISOString(),
                    })
                  }
                >
                  Delete
                </button>
              </div>
            )}
            <button
              className="btn"
              onClick={() => exportCSV(sorted)}
              title="Export (applies current filters)"
            >
              Export CSV
            </button>
            <button className="btn" onClick={() => window.print()}>
              Print / PDF
            </button>
            <button
              className="btn btn--gold"
              onClick={() => {
                setEditing(null);
                setOpenForm(true);
              }}
            >
              Add Product
            </button>
          </div>
        </div>
      </header>

      {/* Controls + Table */}
      <section className="container-6xl">
        <div className="rounded-xl-soft border border-[var(--border)] bg-white/80 p-4 shadow-soft backdrop-blur">
          {/* Controls */}
          <div className="grid gap-3 sm:grid-cols-[1fr_auto_auto_auto] sm:items-end">
            <div>
              <label htmlFor="q" className="text-xs text-gray-600">
                Search
              </label>
              <input
                id="q"
                placeholder="Search by name, tag, SKU…"
                className="mt-1 w-full rounded-md border border-[var(--border)] bg-white px-3 py-2 text-sm"
                value={q}
                onChange={(e) => {
                  setQ(e.target.value);
                  setPage(1);
                }}
              />
            </div>

            <div>
              <label htmlFor="filter-status" className="text-xs text-gray-600">
                Status
              </label>
              <select
                id="filter-status"
                className="mt-1 w-full rounded-md border border-[var(--border)] bg-white px-3 py-2 text-sm"
                value={status}
                onChange={(e) => {
                  setStatus(e.target.value as "all" | PublishStatus);
                  setPage(1);
                }}
              >
                <option value="all">All</option>
                {STATUS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="filter-category"
                className="text-xs text-gray-600"
              >
                Category
              </label>
              <select
                id="filter-category"
                className="mt-1 w-full rounded-md border border-[var(--border)] bg-white px-3 py-2 text-sm"
                value={category}
                onChange={(e) => {
                  setCategory(e.target.value);
                  setPage(1);
                }}
              >
                <option value="all">All</option>
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <label className="flex items-center justify-end gap-2 text-sm">
              <input
                type="checkbox"
                className="accent-black"
                checked={lowStockOnly}
                onChange={(e) => {
                  setLowStockOnly(e.target.checked);
                  setPage(1);
                }}
              />
              Low stock only
            </label>
          </div>

          {/* Table */}
          <div className="mt-4 overflow-x-auto">
            <table className="w-full border-separate border-spacing-0 text-sm">
              <thead>
                <tr className="text-left">
                  <th className="px-3 py-2">
                    <input
                      type="checkbox"
                      aria-label="Select all on page"
                      checked={allSelectedOnPage}
                      onChange={toggleSelectAllOnPage}
                    />
                  </th>
                  <Th sort={sort} setSort={setSort} k="title">
                    Product
                  </Th>
                  <Th sort={sort} setSort={setSort} k="status">
                    Status
                  </Th>
                  <Th sort={sort} setSort={setSort} k="category">
                    Category
                  </Th>
                  <Th sort={sort} setSort={setSort} k="price">
                    Price
                  </Th>
                  <Th sort={sort} setSort={setSort} k="cost">
                    Cost
                  </Th>
                  <Th sort={sort} setSort={setSort} k="margin">
                    Margin %
                  </Th>
                  <Th sort={sort} setSort={setSort} k="inventory">
                    Inventory
                  </Th>
                  <Th sort={sort} setSort={setSort} k="updatedAt">
                    Updated
                  </Th>
                  <th className="px-3 py-2" />
                </tr>
              </thead>
              <tbody>
                {paged.map((p) => {
                  const first = p.variants[0];
                  const price = variantPrice(first, p);
                  const cost = variantCost(first, p);
                  const inv = sumInventory(p);
                  const low = isLowStock(p);

                  return (
                    <tr key={p.id} className="odd:bg-[rgba(0,0,0,.015)]">
                      <Td>
                        <input
                          type="checkbox"
                          aria-label={`Select ${p.title}`}
                          checked={selected.has(p.id)}
                          onChange={() => toggleRow(p.id)}
                        />
                      </Td>
                      <Td className="min-w-[260px]">
                        <div className="flex items-center gap-3">
                          <div
                            className="size-10 shrink-0 overflow-hidden rounded-md border border-[var(--border)] bg-[var(--bg-soft)]"
                            aria-hidden="true"
                          >
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={
                                p.imageUrl ||
                                "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw=="
                              }
                              alt=""
                              className="h-full w-full object-cover"
                            />
                          </div>
                          <div>
                            <div className="font-medium">{p.title}</div>
                            <div className="text-xs text-muted">
                              {first?.sku ?? "—"}{" "}
                              {p.tags.length ? "• " + p.tags.join(", ") : ""}
                            </div>
                          </div>
                        </div>
                      </Td>
                      <Td>
                        <span
                          className={cx(
                            "inline-flex items-center rounded-full px-2 py-[2px] text-[11px] font-semibold",
                            p.status === "Active" &&
                              "bg-green-100 text-green-800",
                            p.status === "Draft" &&
                              "bg-yellow-100 text-yellow-800",
                            p.status === "Archived" &&
                              "bg-gray-200 text-gray-700"
                          )}
                        >
                          {p.status}
                        </span>
                      </Td>
                      <Td>{p.category ?? "—"}</Td>
                      <Td className="tabular-nums">{UGX(price)}</Td>
                      <Td className="tabular-nums">{cost ? UGX(cost) : "—"}</Td>
                      <Td
                        className={cx(
                          "tabular-nums",
                          price > 0 &&
                            (cost ?? 0) > 0 &&
                            (price - (cost ?? 0)) / price < 0.2
                            ? "text-red-600 font-semibold"
                            : undefined
                        )}
                      >
                        {marginPct(price, cost)}
                      </Td>

                      <Td className="tabular-nums">
                        {inv}
                        {low && (
                          <span className="ml-2 rounded-full bg-red-100 px-2 py-[1px] text-[10px] font-semibold text-red-700">
                            Low
                          </span>
                        )}
                      </Td>
                      <Td>{new Date(p.updatedAt).toLocaleDateString()}</Td>
                      <Td className="text-right">
                        <div className="inline-flex gap-2">
                          <button
                            className="inline-flex h-8 w-8 items-center justify-center rounded-full border hover:bg-[var(--bg-soft)]"
                            aria-label={`Edit ${p.title}`}
                            onClick={() => {
                              setEditing(p);
                              setOpenForm(true);
                            }}
                          >
                            ✎
                          </button>
                          <button
                            className="inline-flex h-8 w-8 items-center justify-center rounded-full border hover:bg-[var(--bg-soft)]"
                            aria-label={`Delete ${p.title}`}
                            onClick={() => setConfirmDel(p)}
                          >
                            🗑️
                          </button>
                        </div>
                      </Td>
                    </tr>
                  );
                })}

                {paged.length === 0 && (
                  <tr>
                    <td
                      className="px-3 py-6 text-center text-muted"
                      colSpan={10}
                    >
                      No products found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          <div className="mt-4 flex items-center justify-between">
            <p className="text-xs text-muted">
              Page {page} of {totalPages} — {sorted.length} result(s)
            </p>
            <div className="inline-flex gap-2">
              <button
                className="btn"
                disabled={page === 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                Prev
              </button>
              <button
                className="btn"
                disabled={page === totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              >
                Next
              </button>
            </div>
          </div>

          {/* Mobile bulk bar */}
          {selected.size > 0 && (
            <div className="mt-4 flex items-center justify-between rounded-md border border-[var(--border)] bg-[var(--bg-soft)] p-2 sm:hidden">
              <span className="text-xs text-muted">
                {selected.size} selected
              </span>
              <div className="inline-flex gap-2">
                <button className="btn" onClick={() => bulkSetStatus("Active")}>
                  Active
                </button>
                <button className="btn" onClick={() => bulkSetStatus("Draft")}>
                  Draft
                </button>
                <button
                  className="btn"
                  onClick={() => bulkSetStatus("Archived")}
                >
                  Archive
                </button>
                <button
                  className="btn"
                  onClick={() =>
                    setConfirmDel({
                      id: "bulk",
                      title: `${selected.size} products`,
                      status: "Draft",
                      tags: [],
                      price: 0,
                      variants: [],
                      updatedAt: new Date().toISOString(),
                    })
                  }
                >
                  Delete
                </button>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Modals */}
      <ProductFormModal
        open={openForm}
        initial={editing ?? undefined}
        onClose={() => setOpenForm(false)}
        onSubmit={(payload) => {
          upsertProduct(payload);
          setOpenForm(false);
        }}
      />

      <ConfirmModal
        open={!!confirmDel}
        title="Delete Product(s)"
        message={
          confirmDel
            ? confirmDel.id === "bulk"
              ? `Delete ${selected.size} selected product(s)?`
              : `Delete “${confirmDel.title}”?`
            : ""
        }
        confirmText="Delete"
        onCancel={() => setConfirmDel(null)}
        onConfirm={() => {
          if (confirmDel) {
            if (confirmDel.id === "bulk") {
              deleteProducts(Array.from(selected));
              clearSelection();
            } else {
              deleteProducts([confirmDel.id]);
              selected.delete(confirmDel.id);
              setSelected(new Set(selected));
            }
          }
          setConfirmDel(null);
        }}
      />

      {/* Export selected (desktop helper) */}
      {selected.size > 0 && (
        <section className="container-6xl py-6">
          <div className="rounded-xl-soft border border-[var(--border)] bg-white/80 p-4 shadow-soft backdrop-blur">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm text-muted">
                {selected.size} product(s) selected
              </p>
              <div className="inline-flex gap-2">
                <button className="btn" onClick={exportSelected}>
                  Export selection
                </button>
                <button className="btn" onClick={clearSelection}>
                  Clear selection
                </button>
              </div>
            </div>
          </div>
        </section>
      )}
    </main>
  );
}

/* =============================================================================
   Product Form Modal (single-variant friendly; extendable to multi-variant)
   ========================================================================== */

function ProductFormModal({
  open,
  initial,
  onClose,
  onSubmit,
}: {
  open: boolean;
  initial?: Product;
  onClose: () => void;
  onSubmit: (
    payload: Omit<Product, "id" | "updatedAt"> & { id?: string }
  ) => void;
}) {
  const firstInputRef = React.useRef<HTMLInputElement>(null);

  // Normalize into a single “main variant” for MVP; can be extended to multi-variant later.
  const first = initial?.variants[0];
  const [values, setValues] = React.useState<{
    id?: string;
    title: string;
    status: PublishStatus;
    category: string;
    tags: string;
    price: number;
    cost: number;
    sku: string;
    track: boolean;
    qty: number;
    reorderPoint: number;
  }>(() => ({
    id: initial?.id,
    title: initial?.title ?? "",
    status: initial?.status ?? "Draft",
    category: initial?.category ?? "Other",
    tags: (initial?.tags ?? []).join(", "),
    price: first ? variantPrice(first, initial) : initial?.price ?? 0,
    cost: first ? variantCost(first, initial) : initial?.cost ?? 0,
    sku: first?.sku ?? "",
    track: first?.inventory.track ?? true,
    qty: first?.inventory.qty ?? 0,
    reorderPoint: first?.inventory.reorderPoint ?? 0,
  }));

  React.useEffect(() => {
    if (!open) return;
    const f = initial?.variants[0];
    setValues({
      id: initial?.id,
      title: initial?.title ?? "",
      status: initial?.status ?? "Draft",
      category: initial?.category ?? "Other",
      tags: (initial?.tags ?? []).join(", "),
      price: f ? variantPrice(f, initial) : initial?.price ?? 0,
      cost: f ? variantCost(f, initial) : initial?.cost ?? 0,
      sku: f?.sku ?? "",
      track: f?.inventory.track ?? true,
      qty: f?.inventory.qty ?? 0,
      reorderPoint: f?.inventory.reorderPoint ?? 0,
    });
  }, [open, initial]);

  const [err, setErr] = React.useState<string | null>(null);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);

    if (!values.title.trim()) {
      setErr("Product title is required.");
      return;
    }
    if (values.price < 0 || values.cost < 0) {
      setErr("Price and cost must be zero or greater.");
      return;
    }
    if (values.track && values.qty < 0) {
      setErr("Inventory quantity cannot be negative.");
      return;
    }

    const payload: Omit<Product, "id" | "updatedAt"> & { id?: string } = {
      id: values.id,
      title: values.title.trim(),
      status: values.status,
      category: values.category || undefined,
      tags: values.tags
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean),
      price: values.price,
      cost: values.cost || 0,
      variants: [
        {
          id: nanoid(),
          title: "Default",
          sku: values.sku.trim(),
          price: values.price,
          cost: values.cost,
          inventory: {
            track: values.track,
            qty: values.qty,
            reorderPoint: values.reorderPoint || 0,
          },
        },
      ],
      imageUrl: initial?.imageUrl,
    };

    onSubmit(payload);
  }

  const margin = marginPct(values.price, values.cost);

  return (
    <Modal
      open={open}
      onClose={onClose}
      titleId="product-modal-title"
      initialFocus={() => firstInputRef.current}
      className="w-[min(720px,92vw)]"
    >
      <div className="sizechart-panel">
        <div className="sizechart-header flex items-center justify-between border-b border-[var(--border)] px-4 py-3">
          <h3
            id="product-modal-title"
            className="sizechart-title text-base font-semibold"
          >
            {initial ? "Edit Product" : "Add Product"}
          </h3>
          <button
            className="sizechart-close"
            onClick={onClose}
            aria-label="Close"
          >
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit} className="grid gap-4 p-4">
          {err && (
            <div className="rounded-md border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-800">
              {err}
            </div>
          )}

          {/* Title & Status */}
          <div className="grid gap-2 sm:grid-cols-[1fr_160px]">
            <div className="grid gap-2">
              <label className="form-label" htmlFor="prod-title">
                Product Title
              </label>
              <input
                id="prod-title"
                ref={firstInputRef}
                className="form-input"
                data-autofocus
                value={values.title}
                onChange={(e) =>
                  setValues((s) => ({ ...s, title: e.target.value }))
                }
                required
              />
            </div>
            <div className="grid gap-2">
              <label className="form-label" htmlFor="prod-status">
                Status
              </label>
              <select
                id="prod-status"
                className="form-input"
                value={values.status}
                onChange={(e) =>
                  setValues((s) => ({
                    ...s,
                    status: e.target.value as PublishStatus,
                  }))
                }
              >
                {STATUS.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Category & Tags */}
          <div className="grid gap-2 sm:grid-cols-[240px_1fr]">
            <div className="grid gap-2">
              <label className="form-label" htmlFor="prod-category">
                Category
              </label>
              <select
                id="prod-category"
                className="form-input"
                value={values.category}
                onChange={(e) =>
                  setValues((s) => ({ ...s, category: e.target.value }))
                }
              >
                {["Other", ...CATEGORIES].map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div className="grid gap-2">
              <label className="form-label" htmlFor="prod-tags">
                Tags (comma separated)
              </label>
              <input
                id="prod-tags"
                className="form-input"
                value={values.tags}
                onChange={(e) =>
                  setValues((s) => ({ ...s, tags: e.target.value }))
                }
              />
            </div>
          </div>

          {/* Pricing */}
          <div className="grid gap-2 sm:grid-cols-3">
            <div className="grid gap-2">
              <label className="form-label" htmlFor="prod-price">
                Price
              </label>
              <input
                id="prod-price"
                className="form-input"
                type="number"
                min={0}
                step="1"
                inputMode="numeric"
                value={values.price}
                onChange={(e) =>
                  setValues((s) => ({ ...s, price: Number(e.target.value) }))
                }
                required
              />
            </div>
            <div className="grid gap-2">
              <label className="form-label" htmlFor="prod-cost">
                Cost
              </label>
              <input
                id="prod-cost"
                className="form-input"
                type="number"
                min={0}
                step="1"
                inputMode="numeric"
                value={values.cost}
                onChange={(e) =>
                  setValues((s) => ({ ...s, cost: Number(e.target.value) }))
                }
              />
            </div>
            <div className="grid gap-2">
              <label className="form-label" htmlFor="prod-margin">
                Margin
              </label>
              <input
                id="prod-margin"
                className="form-input"
                value={margin}
                readOnly
              />
            </div>
          </div>

          {/* Inventory & SKU */}
          <div className="grid gap-2 sm:grid-cols-3">
            <div className="grid gap-2">
              <label className="form-label" htmlFor="prod-sku">
                SKU
              </label>
              <input
                id="prod-sku"
                className="form-input"
                value={values.sku}
                onChange={(e) =>
                  setValues((s) => ({ ...s, sku: e.target.value }))
                }
              />
            </div>

            <div className="grid gap-2">
              <label className="form-label">Track Inventory</label>
              <label className="inline-flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  className="accent-black"
                  checked={values.track}
                  onChange={(e) =>
                    setValues((s) => ({ ...s, track: e.target.checked }))
                  }
                />
                Enable
              </label>
            </div>

            <div />
          </div>

          <div className="grid gap-2 sm:grid-cols-3">
            <div className="grid gap-2">
              <label className="form-label" htmlFor="prod-qty">
                On-hand Qty
              </label>
              <input
                id="prod-qty"
                className="form-input"
                type="number"
                min={0}
                step="1"
                inputMode="numeric"
                value={values.qty}
                onChange={(e) =>
                  setValues((s) => ({ ...s, qty: Number(e.target.value) }))
                }
                disabled={!values.track}
              />
            </div>
            <div className="grid gap-2">
              <label className="form-label" htmlFor="prod-rp">
                Reorder Point
              </label>
              <input
                id="prod-rp"
                className="form-input"
                type="number"
                min={0}
                step="1"
                inputMode="numeric"
                value={values.reorderPoint}
                onChange={(e) =>
                  setValues((s) => ({
                    ...s,
                    reorderPoint: Number(e.target.value),
                  }))
                }
                disabled={!values.track}
              />
            </div>
            <div />
          </div>

          <div className="mt-2 flex items-center justify-end gap-2">
            <button type="button" className="btn" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn--gold">
              {initial ? "Save Changes" : "Add Product"}
            </button>
          </div>
        </form>
      </div>
    </Modal>
  );
}

/* =============================================================================
   Confirm Modal
   ========================================================================== */

function ConfirmModal({
  open,
  title,
  message,
  confirmText = "Confirm",
  onCancel,
  onConfirm,
}: {
  open: boolean;
  title: string;
  message: string;
  confirmText?: string;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  const btnRef = React.useRef<HTMLButtonElement>(null);

  return (
    <Modal
      open={open}
      onClose={onCancel}
      titleId="confirm-modal-title"
      initialFocus={() => btnRef.current}
      className="w-[min(540px,92vw)]"
    >
      <div className="sizechart-panel">
        <div className="sizechart-header flex items-center justify-between border-b border-[var(--border)] px-4 py-3">
          <h3
            id="confirm-modal-title"
            className="sizechart-title text-base font-semibold"
          >
            {title}
          </h3>
          <button
            className="sizechart-close"
            onClick={onCancel}
            aria-label="Close"
          >
            ✕
          </button>
        </div>

        <div className="grid gap-4 p-4">
          <p className="text-[15px]">{message}</p>
          <div className="flex items-center justify-end gap-2">
            <button className="btn" onClick={onCancel}>
              Cancel
            </button>
            <button ref={btnRef} className="btn btn--gold" onClick={onConfirm}>
              {confirmText}
            </button>
          </div>
        </div>
      </div>
    </Modal>
  );
}

/* =============================================================================
   Presentational Bits (Th/Td)
   ========================================================================== */

const Th = React.memo(function Th({
  children,
  k,
  sort,
  setSort,
}: {
  children: React.ReactNode;
  k: SortKey;
  sort: SortState;
  setSort: React.Dispatch<React.SetStateAction<SortState>>;
}) {
  const active = sort.key === k;
  return (
    <th className="select-none border-b border-[var(--border)] bg-[rgba(0,0,0,.02)] px-3 py-2 font-semibold">
      <button
        type="button"
        className="inline-flex items-center gap-1"
        onClick={() =>
          setSort((s) => ({
            key: k,
            dir: active ? (s.dir === "asc" ? "desc" : "asc") : "asc",
          }))
        }
        aria-label={`Sort by ${
          typeof children === "string" ? children : "column"
        }`}
      >
        {children}
        <span className="text-[11px] opacity-70">
          {active ? (sort.dir === "asc" ? "▲" : "▼") : "↕"}
        </span>
      </button>
    </th>
  );
});

const Td = React.memo(function Td({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <td className={cx("px-3 py-2 align-middle", className)}>{children}</td>
  );
});

/* =============================================================================
   Small helpers
   ========================================================================== */

function downloadCSV(csv: string, filename: string) {
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function csvSafe(s: string) {
  // Wrap if contains comma/quote/newline
  if (/[,"\n]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}
