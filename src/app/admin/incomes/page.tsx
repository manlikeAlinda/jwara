"use client";

import * as React from "react";
import { createPortal } from "react-dom";
import { nanoid } from "nanoid";

/* =============================================================================
   Types & Constants
   ========================================================================== */

/** Single income row (unit price × quantity) */
export type Income = {
  id: string;
  name: string;       // e.g., Product / Service / Order ref
  category: string;   // e.g., Sales channel
  amount: number;     // unit price (UGX)
  qty: number;        // units sold
  date: string;       // YYYY-MM-DD
};

type SortDir = "asc" | "desc";
type SortKey = "name" | "category" | "amount" | "qty" | "total" | "date";
type SortState = { key: SortKey; dir: SortDir };

/** Suggested income categories; tweak to your business */
const CATEGORIES = [
  "Online",
  "Wholesale",
  "In-Store",
  "B2B",
  "Services",
  "Other",
] as const;

/** Format as UGX currency without decimals */
const UGX = (n: number) =>
  `UGX ${n.toLocaleString("en-UG", { maximumFractionDigits: 0 })}`;

/* =============================================================================
   Pure Helpers (no React)
   ========================================================================== */

/** Normalize the value used for sorting per key (no `any`, no string indexing). */
function valueFor(x: Income, key: SortKey): number | string | Date {
  switch (key) {
    case "total":
      return (Number(x.amount) || 0) * (Number(x.qty) || 0);
    case "amount":
      return Number.isFinite(x.amount) ? x.amount : 0;
    case "qty":
      return Number.isFinite(x.qty) ? x.qty : 0;
    case "name":
      return x.name ?? "";
    case "category":
      return x.category ?? "";
    case "date":
      return x.date ? new Date(x.date) : new Date(0);
  }
}

/** Compare numbers/dates/strings and respect direction. */
function compareValues(
  a: number | string | Date,
  b: number | string | Date,
  dir: SortDir
): number {
  let result = 0;
  if (typeof a === "number" && typeof b === "number") {
    result = a - b;
  } else if (a instanceof Date && b instanceof Date) {
    result = a.getTime() - b.getTime();
  } else {
    result = String(a).toLocaleLowerCase().localeCompare(String(b).toLocaleLowerCase());
  }
  return dir === "asc" ? result : -result;
}

/** Stable sort for incomes. */
function sortIncomes(rows: Income[], sort: SortState): Income[] {
  return [...rows].sort((a, b) => {
    const va = valueFor(a, sort.key);
    const vb = valueFor(b, sort.key);
    return compareValues(va, vb, sort.dir);
  });
}

/* =============================================================================
   “Server” Validation (replace with your real API later)
   ========================================================================== */

type ServerResult<T> = { ok: true; data: T } | { ok: false; error: string };

/** Enforce required fields and simple value constraints. */
async function serverValidate(
  e: Omit<Income, "id"> & { id?: string }
): Promise<ServerResult<true>> {
  await new Promise((r) => setTimeout(r, 120)); // simulate latency
  if (!e.name || !e.category || !e.amount || !e.qty || !e.date)
    return { ok: false, error: "All fields are required." };
  if (Number(e.amount) <= 0 || Number(e.qty) <= 0)
    return { ok: false, error: "Amounts must be greater than zero." };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(e.date))
    return { ok: false, error: "Invalid date (expected YYYY-MM-DD)." };
  return { ok: true, data: true };
}

/* =============================================================================
   Generic Portal Modal
   - Backdrop, Esc-to-close, click-outside-to-close
   - Initial focus via a getter (avoids RefObject invariance issues)
   ========================================================================== */

function useIsomorphicLayoutEffect(
  effect: React.EffectCallback,
  deps: React.DependencyList
) {
  const useLayout =
    typeof window !== "undefined" ? React.useLayoutEffect : React.useEffect;
  useLayout(effect, deps);
}

/** Generic modal rendered via portal */
function Modal({
  open,
  onClose,
  titleId,
  children,
  className = "w-[min(640px,92vw)]",
  initialFocus, // NOTE: getter to element
}: {
  open: boolean;
  onClose: () => void;
  titleId?: string;
  children: React.ReactNode;
  className?: string;
  initialFocus?: () => HTMLElement | null;
}) {
  const [mounted, setMounted] = React.useState(false);
  const panelRef = React.useRef<HTMLDivElement | null>(null);

  useIsomorphicLayoutEffect(() => {
    setMounted(true);
  }, []);

  // Esc to close
  React.useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  // Click outside
  const handleBackdropMouseDown = React.useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      if (!panelRef.current) return;
      if (!panelRef.current.contains(e.target as Node)) onClose();
    },
    [onClose]
  );

  // Initial focus
  React.useEffect(() => {
    if (!open) return;
    const target =
      (typeof initialFocus === "function" ? initialFocus() : null) ??
      panelRef.current?.querySelector<HTMLElement>("[data-autofocus]") ??
      null;
    target?.focus();
  }, [open, initialFocus]);

  if (!mounted || !open) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[9999] flex items-start justify-center"
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      onMouseDown={handleBackdropMouseDown}
    >
      <div className="absolute inset-0 bg-black/45 backdrop-blur-[2px]" />
      <div
        ref={panelRef}
        className={`relative z-[10000] mt-[10vh] rounded-2xl bg-white shadow-2xl ${className}`}
        onMouseDown={(e) => e.stopPropagation()}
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

export default function IncomesPage() {
  // Seed demo data
  const [rows, setRows] = React.useState<Income[]>(() => [
    { id: nanoid(), name: "Classic Tee",    category: "Online",   amount: 35_000, qty: 24, date: "2025-02-01" },
    { id: nanoid(), name: "Bulk order #17", category: "Wholesale",amount: 28_000, qty: 80, date: "2025-02-02" },
    { id: nanoid(), name: "Alteration",     category: "Services", amount: 15_000, qty: 6,  date: "2025-02-04" },
    { id: nanoid(), name: "Walk-in POS",    category: "In-Store", amount: 40_000, qty: 12, date: "2025-02-05" },
  ]);

  // Table controls
  const [q, setQ] = React.useState("");
  const [catFilter, setCatFilter] = React.useState<string>("all");
  const [sort, setSort] = React.useState<SortState>({ key: "date", dir: "desc" });
  const [page, setPage] = React.useState(1);
  const pageSize = 8;

  // Modal state
  const [editing, setEditing] = React.useState<Income | null>(null);
  const [confirmDel, setConfirmDel] = React.useState<Income | null>(null);
  const [openForm, setOpenForm] = React.useState(false);

  /* -------------------- Derived data -------------------- */
  const filtered = React.useMemo(() => {
    const qlc = q.toLowerCase();
    return rows.filter((r) => {
      const hit =
        r.name.toLowerCase().includes(qlc) ||
        r.category.toLowerCase().includes(qlc);
      const catOk = catFilter === "all" || r.category === catFilter;
      return hit && catOk;
    });
  }, [rows, q, catFilter]);

  const sorted = React.useMemo(() => sortIncomes(filtered, sort), [filtered, sort]);

  const totalPages = Math.max(1, Math.ceil(sorted.length / pageSize));

  React.useEffect(() => {
    if (page > totalPages) setPage(totalPages);
  }, [totalPages, page]);

  const paged = React.useMemo(
    () => sorted.slice((page - 1) * pageSize, page * pageSize),
    [sorted, page]
  );

  const grandTotal = React.useMemo(
    () => rows.reduce((s, r) => s + r.amount * r.qty, 0),
    [rows]
  );

  /* -------------------- Actions -------------------- */
  const handleCreateOrUpdate = React.useCallback(
    async (input: Omit<Income, "id"> & { id?: string }) => {
      const res = await serverValidate(input);
      if (!res.ok) throw new Error(res.error);

      setRows((prev) => {
        if (input.id) {
          return prev.map((r) => (r.id === input.id ? ({ ...r, ...input } as Income) : r));
        }
        return [{ id: nanoid(), ...input }, ...prev];
      });
    },
    []
  );

  const handleDelete = React.useCallback((id: string) => {
    setRows((prev) => prev.filter((r) => r.id !== id));
  }, []);

  const exportCSV = React.useCallback((rowsToExport: Income[]) => {
    const header = ["Date", "Name", "Category", "Unit Price", "Qty", "Total"];
    const body = rowsToExport.map((r) =>
      [r.date, r.name, r.category, r.amount, r.qty, r.amount * r.qty].join(",")
    );
    const csv = [header.join(","), ...body].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "incomes.csv";
    a.click();
    URL.revokeObjectURL(url);
  }, []);

  /* -------------------- Render -------------------- */
  return (
    <main id="content" className="bg-[var(--brand-bg)] text-[var(--text)]">
      {/* Header */}
      <header className="container-6xl py-6 md:py-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="font-serif text-[clamp(22px,2.6vw,30px)] font-bold">
              Incomes
            </h1>
            <p className="text-sm text-muted">
              Capture, edit, and analyze revenue across channels.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              className="btn btn--gold"
              onClick={() => {
                setEditing(null);
                setOpenForm(true);
              }}
            >
              Add Income
            </button>
          </div>
        </div>
      </header>

      {/* Controls + Table */}
      <section className="container-6xl">
        <div className="rounded-xl-soft border border-[var(--border)] bg-white/80 p-4 shadow-soft backdrop-blur">
          {/* Controls */}
          <div className="grid gap-3 sm:grid-cols-[1fr_auto_auto] sm:items-end">
            <div>
              <label className="text-xs text-gray-600" htmlFor="q">
                Search
              </label>
              <input
                id="q"
                placeholder="Search by name or category"
                className="mt-1 w-full rounded-md border border-[var(--border)] bg-white px-3 py-2 text-sm"
                value={q}
                onChange={(e) => {
                  setQ(e.target.value);
                  setPage(1);
                }}
              />
            </div>

            <div>
              <label className="text-xs text-gray-600" htmlFor="cat">
                Category
              </label>
              <select
                id="cat"
                className="mt-1 w-full rounded-md border border-[var(--border)] bg-white px-3 py-2 text-sm"
                value={catFilter}
                onChange={(e) => {
                  setCatFilter(e.target.value);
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

            <div className="flex gap-2">
              <button className="btn" onClick={() => exportCSV(sorted)}>
                Export CSV
              </button>
              <button className="btn" onClick={() => window.print()}>
                Print / PDF
              </button>
            </div>
          </div>

          {/* Table */}
          <div className="mt-4 overflow-x-auto">
            <table className="w-full border-separate border-spacing-0 text-sm">
              <thead>
                <tr className="text-left">
                  <Th sort={sort} setSort={setSort} k="date">Date</Th>
                  <Th sort={sort} setSort={setSort} k="name">Income</Th>
                  <Th sort={sort} setSort={setSort} k="category">Category</Th>
                  <Th sort={sort} setSort={setSort} k="amount">Unit Price</Th>
                  <Th sort={sort} setSort={setSort} k="qty">Qty</Th>
                  <Th sort={sort} setSort={setSort} k="total">Total</Th>
                  <th className="px-3 py-2" />
                </tr>
              </thead>
              <tbody>
                {paged.map((r) => (
                  <tr key={r.id} className="odd:bg-[rgba(0,0,0,.015)]">
                    <Td>{r.date}</Td>
                    <Td className="font-medium">{r.name}</Td>
                    <Td>{r.category}</Td>
                    <Td>{UGX(r.amount)}</Td>
                    <Td className="tabular-nums">{r.qty}</Td>
                    <Td className="font-semibold">{UGX(r.amount * r.qty)}</Td>
                    <Td className="text-right">
                      <div className="inline-flex gap-2">
                        <button
                          className="inline-flex h-8 w-8 items-center justify-center rounded-full border hover:bg-[var(--bg-soft)]"
                          aria-label="Edit"
                          onClick={() => {
                            setEditing(r);
                            setOpenForm(true);
                          }}
                        >
                          ✎
                        </button>
                        <button
                          className="inline-flex h-8 w-8 items-center justify-center rounded-full border hover:bg-[var(--bg-soft)]"
                          aria-label="Delete"
                          onClick={() => setConfirmDel(r)}
                        >
                          🗑️
                        </button>
                      </div>
                    </Td>
                  </tr>
                ))}

                {paged.length === 0 && (
                  <tr>
                    <td className="px-3 py-6 text-center text-muted" colSpan={7}>
                      No incomes found.
                    </td>
                  </tr>
                )}
              </tbody>

              <tfoot>
                <tr className="border-t border-[var(--border)]">
                  <Td colSpan={5} className="font-semibold text-right">
                    Grand Total
                  </Td>
                  <Td className="font-semibold">{UGX(grandTotal)}</Td>
                </tr>
              </tfoot>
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
        </div>
      </section>

      {/* Report Card */}
      <section className="container-6xl py-8">
        <ReportCard rows={rows} />
      </section>

      {/* Modals (Portal-based) */}
      <IncomeFormModal
        open={openForm}
        initial={editing ?? undefined}
        onClose={() => setOpenForm(false)}
        onSubmit={async (payload) => {
          await handleCreateOrUpdate(payload);
          setOpenForm(false);
        }}
      />

      <ConfirmModal
        open={!!confirmDel}
        title="Delete Income"
        message={
          confirmDel
            ? `Are you sure you want to delete “${confirmDel.name}” for ${UGX(
                confirmDel.amount * confirmDel.qty
              )}?`
            : ""
        }
        confirmText="Delete"
        onCancel={() => setConfirmDel(null)}
        onConfirm={() => {
          if (confirmDel) handleDelete(confirmDel.id);
          setConfirmDel(null);
        }}
      />
    </main>
  );
}

/* =============================================================================
   Presentational Bits
   ========================================================================== */

const Th = React.memo(function Th({
  children,
  sort,
  setSort,
  k,
}: {
  children: React.ReactNode;
  sort: SortState;
  setSort: React.Dispatch<React.SetStateAction<SortState>>;
  k: SortKey;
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
        aria-label={`Sort by ${typeof children === "string" ? children : "column"}`}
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
  colSpan,
}: {
  children: React.ReactNode;
  className?: string;
  colSpan?: number;
}) {
  return (
    <td className={`px-3 py-2 align-middle ${className}`} colSpan={colSpan}>
      {children}
    </td>
  );
});

/* =============================================================================
   Income Form Modal (Create / Edit)
   ========================================================================== */

function IncomeFormModal({
  open,
  initial,
  onClose,
  onSubmit,
}: {
  open: boolean;
  initial?: Income;
  onClose: () => void;
  onSubmit: (payload: Omit<Income, "id"> & { id?: string }) => Promise<void>;
}) {
  const firstInputRef = React.useRef<HTMLInputElement>(null);

  const [values, setValues] = React.useState<Omit<Income, "id">>(() => ({
    name: initial?.name ?? "",
    category: initial?.category ?? "Online",
    amount: initial?.amount ?? 0,
    qty: initial?.qty ?? 1,
    date: initial?.date ?? new Date().toISOString().slice(0, 10),
  }));
  const [err, setErr] = React.useState<string | null>(null);

  // Reset form when opening for a *different* item / creating new
  React.useEffect(() => {
    if (!open) return;
    setValues({
      name: initial?.name ?? "",
      category: initial?.category ?? "Online",
      amount: initial?.amount ?? 0,
      qty: initial?.qty ?? 1,
      date: initial?.date ?? new Date().toISOString().slice(0, 10),
    });
    setErr(null);
  }, [open, initial]);

  const total = Math.max(0, Number(values.amount) * Number(values.qty));

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);
    try {
      await onSubmit(initial ? { ...values, id: initial.id } : values);
    } catch (error: unknown) {
      setErr(error instanceof Error ? error.message : "Something went wrong.");
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      titleId="income-modal-title"
      initialFocus={() => firstInputRef.current}
      className="w-[min(640px,92vw)]"
    >
      <div className="sizechart-panel">
        <div className="sizechart-header flex items-center justify-between border-b border-[var(--border)] px-4 py-3">
          <h3 id="income-modal-title" className="sizechart-title text-base font-semibold">
            {initial ? "Edit Income" : "Add Income"}
          </h3>
          <button className="sizechart-close" onClick={onClose} aria-label="Close">
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit} className="grid gap-4 p-4">
          {err && (
            <div className="rounded-md border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-800">
              {err}
            </div>
          )}

          <div className="grid gap-2">
            <label className="form-label" htmlFor="inc-name">
              Income Name
            </label>
            <input
              id="inc-name"
              ref={firstInputRef}
              data-autofocus
              className="form-input"
              value={values.name}
              onChange={(e) => setValues((s) => ({ ...s, name: e.target.value }))}
              required
            />
          </div>

          <div className="grid gap-2 sm:grid-cols-2">
            <div className="grid gap-2">
              <label className="form-label" htmlFor="inc-cat">
                Category
              </label>
              <select
                id="inc-cat"
                className="form-input"
                value={values.category}
                onChange={(e) => setValues((s) => ({ ...s, category: e.target.value }))}
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid gap-2">
              <label className="form-label" htmlFor="inc-date">
                Date
              </label>
              <input
                id="inc-date"
                type="date"
                className="form-input"
                value={values.date}
                onChange={(e) => setValues((s) => ({ ...s, date: e.target.value }))}
                required
              />
            </div>
          </div>

          <div className="grid gap-2 sm:grid-cols-3">
            <div className="grid gap-2">
              <label className="form-label" htmlFor="inc-amount">
                Unit Price
              </label>
              <input
                id="inc-amount"
                type="number"
                min={0}
                step="1"
                className="form-input"
                inputMode="numeric"
                value={values.amount}
                onChange={(e) => setValues((s) => ({ ...s, amount: Number(e.target.value) }))}
                required
              />
            </div>

            <div className="grid gap-2">
              <label className="form-label" htmlFor="inc-qty">
                Quantity
              </label>
              <input
                id="inc-qty"
                type="number"
                min={1}
                step="1"
                className="form-input"
                inputMode="numeric"
                value={values.qty}
                onChange={(e) => setValues((s) => ({ ...s, qty: Number(e.target.value) }))}
                required
              />
            </div>

            <div className="grid gap-2">
              <label className="form-label" htmlFor="inc-total">
                Total
              </label>
              <input id="inc-total" className="form-input" value={UGX(total)} readOnly />
            </div>
          </div>

          <div className="mt-2 flex items-center justify-end gap-2">
            <button type="button" className="btn" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn--gold">
              {initial ? "Save Changes" : "Add Income"}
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
  const confirmBtnRef = React.useRef<HTMLButtonElement>(null);
  return (
    <Modal
      open={open}
      onClose={onCancel}
      titleId="confirm-modal-title"
      initialFocus={() => confirmBtnRef.current}
      className="w-[min(540px,92vw)]"
    >
      <div className="sizechart-panel">
        <div className="sizechart-header flex items-center justify-between border-b border-[var(--border)] px-4 py-3">
          <h3 id="confirm-modal-title" className="sizechart-title text-base font-semibold">
            {title}
          </h3>
          <button className="sizechart-close" onClick={onCancel} aria-label="Close">
            ✕
          </button>
        </div>
        <div className="grid gap-4 p-4">
          <p className="text-[15px]">{message}</p>
          <div className="flex items-center justify-end gap-2">
            <button className="btn" onClick={onCancel}>
              Cancel
            </button>
            <button ref={confirmBtnRef} className="btn btn--gold" onClick={onConfirm}>
              {confirmText}
            </button>
          </div>
        </div>
      </div>
    </Modal>
  );
}

/* =============================================================================
   Report Card (aggregate + export)
   ========================================================================== */

function ReportCard({ rows }: { rows: Income[] }) {
  const today = new Date();
  const [from, setFrom] = React.useState(
    new Date(today.getFullYear(), today.getMonth(), 1).toISOString().slice(0, 10)
  );
  const [to, setTo] = React.useState(today.toISOString().slice(0, 10));
  const [cat, setCat] = React.useState<string>("all");

  const scoped = React.useMemo(
    () =>
      rows.filter((r) => {
        // Works safely for YYYY-MM-DD string comparison
        const inRange = r.date >= from && r.date <= to;
        const catOk = cat === "all" || r.category === cat;
        return inRange && catOk;
      }),
    [rows, from, to, cat]
  );

  const total = React.useMemo(
    () => scoped.reduce((s, r) => s + r.amount * r.qty, 0),
    [scoped]
  );

  const byCat = React.useMemo(
    () =>
      Object.entries(
        scoped.reduce<Record<string, number>>((m, r) => {
          m[r.category] = (m[r.category] ?? 0) + r.amount * r.qty;
          return m;
        }, {})
      ).sort((a, b) => b[1] - a[1]),
    [scoped]
  );

  const exportCSV = React.useCallback(() => {
    const header = ["Date", "Name", "Category", "Unit Price", "Qty", "Total"];
    const lines = scoped.map((r) =>
      [r.date, r.name, r.category, r.amount, r.qty, r.amount * r.qty].join(",")
    );
    const csv = [header.join(","), ...lines, "", `TOTAL,,,,,${total}`].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "income-report.csv";
    a.click();
    URL.revokeObjectURL(url);
  }, [scoped, total]);

  return (
    <div className="rounded-xl-soft border border-[var(--border)] bg-white/80 p-5 shadow-soft backdrop-blur">
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="font-serif text-[clamp(18px,2.4vw,22px)] font-bold">
            Generate Revenue Report
          </h2>
          <p className="text-sm text-muted">Date range & optional category filter</p>
        </div>
        <div className="flex items-end gap-2">
          <div>
            <label className="text-xs text-gray-600" htmlFor="r-from">
              From
            </label>
            <input
              id="r-from"
              type="date"
              className="form-input mt-1"
              value={from}
              onChange={(e) => setFrom(e.target.value)}
            />
          </div>
          <div>
            <label className="text-xs text-gray-600" htmlFor="r-to">
              To
            </label>
            <input
              id="r-to"
              type="date"
              className="form-input mt-1"
              value={to}
              onChange={(e) => setTo(e.target.value)}
            />
          </div>
          <div>
            <label className="text-xs text-gray-600" htmlFor="r-cat">
              Category
            </label>
            <select
              id="r-cat"
              className="form-input mt-1"
              value={cat}
              onChange={(e) => setCat(e.target.value)}
            >
              <option value="all">All</option>
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <button className="btn btn--gold" onClick={() => { /* computed live */ }}>
            Generate Report
          </button>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <div className="rounded-lg border border-[var(--border)] bg-white p-4">
          <p className="text-xs text-muted">Total Revenue</p>
          <p className="mt-1 font-serif text-[22px] font-bold">{UGX(total)}</p>
        </div>
        <div className="rounded-lg border border-[var(--border)] bg-white p-4 md:col-span-2">
          <p className="mb-2 text-xs text-muted">By Category</p>
          {byCat.length === 0 ? (
            <p className="text-sm text-muted">No incomes in this range.</p>
          ) : (
            <ul className="grid gap-2 sm:grid-cols-2">
              {byCat.map(([k, v]) => (
                <li
                  key={k}
                  className="flex items-center justify-between rounded-md border border-[var(--border)] bg-[var(--bg-soft)] px-3 py-2"
                >
                  <span className="font-medium">{k}</span>
                  <span className="font-semibold">{UGX(v)}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <div className="mt-4 flex items-center justify-end gap-2">
        <button className="btn" onClick={() => window.print()}>
          Export PDF
        </button>
        <button className="btn btn--gold" onClick={exportCSV}>
          Export CSV
        </button>
      </div>
    </div>
  );
}
