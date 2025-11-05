"use client";

import * as React from "react";
import useSWR from "swr";
import { createPortal } from "react-dom";
import { nanoid } from "nanoid";

/* =============================================================================
   Types & Constants (DB-aligned)
   ========================================================================== */

export type ExpenseCategory =
  | "Operations"
  | "Shipping"
  | "Packaging"
  | "Marketing"
  | "Salaries"
  | "Utilities"
  | "Other";

export type Expense = {
  id: string;
  name: string;
  category: ExpenseCategory;
  amount: number; // amount_ugx (Number, server-side BigInt)
  qty: number;
  date: string; // YYYY-MM-DD (expense_date)
};

type SortDir = "asc" | "desc";
type SortKey = "name" | "category" | "amount" | "qty" | "total" | "date";
type SortState = { key: SortKey; dir: SortDir };

type ExpensesResponse = { rows: Expense[] };

const CATEGORIES: ExpenseCategory[] = [
  "Operations",
  "Shipping",
  "Packaging",
  "Marketing",
  "Salaries",
  "Utilities",
  "Other",
];

const PAGE_SIZE = 8;

/* =============================================================================
   Utilities
   ========================================================================== */

/** UGX currency, no decimals */
const UGX = (n: number) =>
  `UGX ${Math.round(n).toLocaleString("en-UG", {
    maximumFractionDigits: 0,
  })}`;

/** Sort value selector */
function valueFor(expense: Expense, key: SortKey): number | string {
  switch (key) {
    case "total":
      return (expense.amount || 0) * (expense.qty || 0);
    case "amount":
      return expense.amount || 0;
    case "qty":
      return expense.qty || 0;
    case "name":
      return expense.name ?? "";
    case "category":
      return expense.category ?? "";
    case "date":
      return expense.date ?? "0000-00-00";
  }
}

/** Generic comparator for number/string with direction */
function compareValues(
  a: number | string,
  b: number | string,
  dir: SortDir
): number {
  const cmp =
    typeof a === "number" && typeof b === "number"
      ? a - b
      : String(a).localeCompare(String(b), undefined, { sensitivity: "base" });
  return dir === "asc" ? cmp : -cmp;
}

/** Stable sort for expenses */
function sortExpenses(rows: Expense[], sort: SortState): Expense[] {
  const { key, dir } = sort;
  return [...rows].sort((ra, rb) =>
    compareValues(valueFor(ra, key), valueFor(rb, key), dir)
  );
}

/** Simple debounce hook */
function useDebounced<T>(value: T, ms: number): T {
  const [v, setV] = React.useState(value);
  React.useEffect(() => {
    const t = setTimeout(() => setV(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return v;
}

/** Safe CSV cell (escape quotes and neutralize formula injection) */
function safeCsvCell(raw: string | number): string {
  const s = String(raw ?? "");
  const neutral = /^[=+\-@]/.test(s) ? `'${s}` : s;
  return `"${neutral.replaceAll(`"`, `""`)}"`;
}

/** Isomorphic layout effect for portals */
function useIsoLayout(
  effect: React.EffectCallback,
  deps: React.DependencyList
) {
  const useLayout =
    typeof window !== "undefined" ? React.useLayoutEffect : React.useEffect;
  useLayout(effect, deps);
}

/* =============================================================================
   Data Layer (SWR + API)
   ========================================================================== */

const fetcher = <T,>(url: string): Promise<T> =>
  fetch(url, { cache: "no-store" }).then((res) => {
    if (!res.ok) throw new Error(`Fetch failed: ${res.status}`);
    return res.json() as Promise<T>;
  });

async function apiCreate(input: Omit<Expense, "id">): Promise<{ id: string }> {
  const res = await fetch("/api/expenses", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  if (!res.ok) throw new Error("Create failed");
  const json: { ok: boolean; id: string } = await res.json();
  if (!json.ok || !json.id) throw new Error("Create failed");
  return { id: json.id };
}

async function apiUpdate(input: Expense): Promise<void> {
  const res = await fetch("/api/expenses", {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  if (!res.ok) throw new Error("Update failed");
}

async function apiDelete(id: string): Promise<void> {
  const res = await fetch(`/api/expenses?id=${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
  if (!res.ok) throw new Error("Delete failed");
}

/* =============================================================================
   Generic Modal via Portal (stable initial focus)
   ========================================================================== */

type ModalProps = {
  open: boolean;
  onClose: () => void;
  titleId?: string;
  children: React.ReactNode;
  className?: string;
  initialFocus?: () => HTMLElement | null;
};

function Modal({
  open,
  onClose,
  titleId,
  children,
  className = "w-[min(640px,92vw)]",
  initialFocus,
}: ModalProps) {
  const [mounted, setMounted] = React.useState(false);
  const panelRef = React.useRef<HTMLDivElement | null>(null);
  const focusedOnce = React.useRef(false);

  useIsoLayout(() => {
    setMounted(true);
  }, []);

  // Escape to close
  React.useEffect(() => {
    if (!open) {
      focusedOnce.current = false;
      return;
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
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

  // Focus only once per open cycle to avoid stealing focus mid-typing
  React.useEffect(() => {
    if (!open || focusedOnce.current) return;
    focusedOnce.current = true;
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
      onMouseDown={onBackdropMouseDown}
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
   Toasts
   ========================================================================== */

type ToastKind = "success" | "error";

type Toast = {
  id: string;
  kind: ToastKind;
  message: string;
};

const TOAST_DURATION_MS = 4000;

type ToastContainerProps = {
  toasts: Toast[];
  onDismiss: (id: string) => void;
};

function ToastContainer({ toasts, onDismiss }: ToastContainerProps) {
  if (!toasts.length) return null;
  return (
    <div className="fixed right-4 top-4 z-50 flex max-w-sm flex-col gap-2">
      {toasts.map((t) => (
        <div
          key={t.id}
          className={`rounded-md border px-3 py-2 text-sm shadow-lg ${
            t.kind === "success"
              ? "border-green-200 bg-green-50 text-green-800"
              : "border-red-200 bg-red-50 text-red-800"
          }`}
        >
          <div className="flex items-start gap-2">
            <span className="mt-[2px]">
              {t.kind === "success" ? "✅" : "⚠️"}
            </span>
            <div className="flex-1">{t.message}</div>
            <button
              type="button"
              className="ml-2 text-xs opacity-70 hover:opacity-100"
              onClick={() => onDismiss(t.id)}
            >
              ✕
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}

/* =============================================================================
   Page
   ========================================================================== */

export default function ExpensesPage() {
  const { data, error, isLoading, mutate } = useSWR<ExpensesResponse>(
    "/api/expenses",
    fetcher,
    { revalidateOnFocus: false }
  );

  const rows = React.useMemo(() => data?.rows ?? [], [data]);

  // Controls
  const [q, setQ] = React.useState("");
  const qDebounced = useDebounced(q, 180);
  const qDeferred = React.useDeferredValue(qDebounced);

  const [catFilter, setCatFilter] = React.useState<string>("all");
  const [sort, setSort] = React.useState<SortState>({
    key: "date",
    dir: "desc",
  });
  const [page, setPage] = React.useState(1);

  // Modal state
  const [editing, setEditing] = React.useState<Expense | null>(null);
  const [confirmDel, setConfirmDel] = React.useState<Expense | null>(null);
  const [openForm, setOpenForm] = React.useState(false);

  // Toasts
  const [toasts, setToasts] = React.useState<Toast[]>([]);

  const pushToast = React.useCallback((kind: ToastKind, message: string) => {
    const id = nanoid();
    setToasts((prev) => [...prev, { id, kind, message }]);
    // Auto-dismiss
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, TOAST_DURATION_MS);
  }, []);

  const removeToast = React.useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Notify on initial load error
  React.useEffect(() => {
    if (error) {
      pushToast("error", "Failed to load expenses.");
    }
  }, [error, pushToast]);

  // Derived list
  const filtered = React.useMemo(() => {
    const qlc = qDeferred.trim().toLowerCase();
    return rows.filter((r) => {
      const hit =
        !qlc ||
        r.name.toLowerCase().includes(qlc) ||
        r.category.toLowerCase().includes(qlc);
      const catOk = catFilter === "all" || r.category === catFilter;
      return hit && catOk;
    });
  }, [rows, qDeferred, catFilter]);

  const sorted = React.useMemo(
    () => sortExpenses(filtered, sort),
    [filtered, sort]
  );

  const totalPages = Math.max(1, Math.ceil(sorted.length / PAGE_SIZE));
  React.useEffect(() => {
    if (page > totalPages) setPage(totalPages);
  }, [totalPages, page]);

  const start = (page - 1) * PAGE_SIZE;
  const paged = React.useMemo(
    () => sorted.slice(start, start + PAGE_SIZE),
    [sorted, start]
  );

  const grandTotal = React.useMemo(
    () => rows.reduce((sum, r) => sum + r.amount * r.qty, 0),
    [rows]
  );

  /* ---------- CRUD with optimistic UI + toasts ---------- */

  const handleCreateOrUpdate = React.useCallback(
    async (input: Omit<Expense, "id"> & { id?: string }) => {
      if (input.id) {
        // Update existing
        const prev = data;
        const nextRows = rows.map((r) =>
          r.id === input.id ? ({ ...r, ...input } as Expense) : r
        );
        mutate({ rows: nextRows }, { revalidate: false });
        try {
          const payload = nextRows.find((r) => r.id === input.id);
          if (!payload) throw new Error("Record not found locally.");
          await apiUpdate(payload);
          await mutate();
          pushToast("success", "Expense updated.");
        } catch (e) {
          await mutate(prev, { revalidate: false });
          pushToast("error", "Failed to update expense.");
          throw e;
        }
      } else {
        // Create new
        const prev = data;
        const temp: Expense = { id: `tmp_${nanoid()}`, ...input };
        mutate({ rows: [temp, ...rows] }, { revalidate: false });
        try {
          const { id } = await apiCreate(input);
          const replaced = [{ ...temp, id }, ...rows];
          await mutate({ rows: replaced }, { revalidate: false });
          await mutate();
          pushToast("success", "Expense created.");
        } catch (e) {
          await mutate(prev, { revalidate: false });
          pushToast("error", "Failed to create expense.");
          throw e;
        }
      }
    },
    [data, rows, mutate, pushToast]
  );

  const handleDelete = React.useCallback(
    async (id: string) => {
      const prev = data;
      mutate(
        {
          rows: rows.filter((r) => r.id !== id),
        },
        { revalidate: false }
      );
      try {
        await apiDelete(id);
        await mutate();
        pushToast("success", "Expense deleted.");
      } catch (e) {
        await mutate(prev, { revalidate: false });
        pushToast("error", "Failed to delete expense.");
        throw e;
      }
    },
    [data, rows, mutate, pushToast]
  );

  const exportCSV = React.useCallback((rowsToExport: Expense[]) => {
    const header = ["Date", "Name", "Category", "Amount", "Qty", "Total"]
      .map(safeCsvCell)
      .join(",");
    const body = rowsToExport
      .map((r) =>
        [
          safeCsvCell(r.date),
          safeCsvCell(r.name),
          safeCsvCell(r.category),
          safeCsvCell(r.amount),
          safeCsvCell(r.qty),
          safeCsvCell(r.amount * r.qty),
        ].join(",")
      )
      .join("\n");
    const csv = [header, body].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "expenses.csv";
    a.click();
    URL.revokeObjectURL(url);
  }, []);

  /* ---------- Render ---------- */

  return (
    <main id="content" className="bg-[var(--brand-bg)] text-[var(--text)]">
      {/* Header */}
      <header className="container-6xl py-6 md:py-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="font-serif text-[clamp(22px,2.6vw,30px)] font-bold">
              Expenses
            </h1>
            <p className="text-sm text-muted">
              Create, edit, and analyze operational spend.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              className="btn btn--gold"
              onClick={() => {
                setEditing(null);
                setOpenForm(true);
              }}
            >
              Add Expense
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
              <button
                type="button"
                className="btn"
                onClick={() => exportCSV(sorted)}
              >
                Export CSV
              </button>
              <button
                type="button"
                className="btn"
                onClick={() => window.print()}
              >
                Print / PDF
              </button>
            </div>
          </div>

          {/* Table */}
          <div className="mt-4 overflow-x-auto">
            <table className="w-full border-separate border-spacing-0 text-sm">
              <thead>
                <tr className="text-left">
                  <Th sort={sort} setSort={setSort} k="date">
                    Date
                  </Th>
                  <Th sort={sort} setSort={setSort} k="name">
                    Expense
                  </Th>
                  <Th sort={sort} setSort={setSort} k="category">
                    Category
                  </Th>
                  <Th sort={sort} setSort={setSort} k="amount">
                    Cost
                  </Th>
                  <Th sort={sort} setSort={setSort} k="qty">
                    Qty
                  </Th>
                  <Th sort={sort} setSort={setSort} k="total">
                    Total
                  </Th>
                  <th className="px-3 py-2" />
                </tr>
              </thead>
              <tbody>
                {isLoading && (
                  <tr>
                    <td className="px-3 py-6 text-muted" colSpan={7}>
                      Loading…
                    </td>
                  </tr>
                )}

                {error && !isLoading && (
                  <tr>
                    <td className="px-3 py-6 text-red-600" colSpan={7}>
                      Failed to load expenses.
                    </td>
                  </tr>
                )}

                {!isLoading &&
                  !error &&
                  paged.map((r) => (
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
                            type="button"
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
                            type="button"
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

                {!isLoading && !error && paged.length === 0 && (
                  <tr>
                    <td
                      className="px-3 py-6 text-center text-muted"
                      colSpan={7}
                    >
                      No expenses found.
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
                type="button"
                className="btn"
                disabled={page === 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                Prev
              </button>
              <button
                type="button"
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

      {/* Modals */}
      <ExpenseFormModal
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
        title="Delete Expense"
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
          if (confirmDel) void handleDelete(confirmDel.id);
          setConfirmDel(null);
        }}
      />

      {/* Global Toasts */}
      <ToastContainer toasts={toasts} onDismiss={removeToast} />
    </main>
  );
}

/* =============================================================================
   Presentational Bits
   ========================================================================== */

type ThProps = {
  children: React.ReactNode;
  sort: SortState;
  setSort: React.Dispatch<React.SetStateAction<SortState>>;
  k: SortKey;
};

const Th = React.memo(function Th({
  children,
  sort,
  setSort,
  k,
}: ThProps) {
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

type TdProps = {
  children: React.ReactNode;
  className?: string;
  colSpan?: number;
};

const Td = React.memo(function Td({
  children,
  className = "",
  colSpan,
}: TdProps) {
  return (
    <td className={`px-3 py-2 align-middle ${className}`} colSpan={colSpan}>
      {children}
    </td>
  );
});

/* =============================================================================
   Expense Form Modal (stable focus; no resets while typing)
   ========================================================================== */

type ExpenseFormModalProps = {
  open: boolean;
  initial?: Expense;
  onClose: () => void;
  onSubmit: (payload: Omit<Expense, "id"> & { id?: string }) => Promise<void>;
};

function ExpenseFormModal({
  open,
  initial,
  onClose,
  onSubmit,
}: ExpenseFormModalProps) {
  const firstInputRef = React.useRef<HTMLInputElement>(null);
  const getInitialFocus = React.useCallback(() => firstInputRef.current, []);

  const [values, setValues] = React.useState<Omit<Expense, "id">>(() => ({
    name: initial?.name ?? "",
    category: initial?.category ?? "Operations",
    amount: initial?.amount ?? 0,
    qty: initial?.qty ?? 1,
    date: initial?.date ?? new Date().toISOString().slice(0, 10),
  }));
  const [err, setErr] = React.useState<string | null>(null);

  // Reset values only when opening (or changing initial), not while typing
  React.useEffect(() => {
    if (!open) return;
    setValues({
      name: initial?.name ?? "",
      category: initial?.category ?? "Operations",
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

    const payload: Omit<Expense, "id"> = {
      ...values,
      name: values.name.trim(),
      amount: Math.max(1, Math.floor(Number(values.amount) || 0)),
      qty: Math.max(1, Math.floor(Number(values.qty) || 0)),
      date: /^\d{4}-\d{2}-\d{2}$/.test(values.date)
        ? values.date
        : new Date().toISOString().slice(0, 10),
    };

    try {
      await onSubmit(initial ? { ...payload, id: initial.id } : payload);
    } catch (error: unknown) {
      setErr(error instanceof Error ? error.message : "Something went wrong.");
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      titleId="expense-modal-title"
      initialFocus={getInitialFocus}
      className="w-[min(640px,92vw)]"
    >
      <div className="sizechart-panel">
        <div className="sizechart-header flex items-center justify-between border-b border-[var(--border)] px-4 py-3">
          <h3
            id="expense-modal-title"
            className="sizechart-title text-base font-semibold"
          >
            {initial ? "Edit Expense" : "Add Expense"}
          </h3>
          <button
            type="button"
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

          <div className="grid gap-2">
            <label className="form-label" htmlFor="exp-name">
              Expense Name
            </label>
            <input
              id="exp-name"
              ref={firstInputRef}
              className="form-input"
              value={values.name}
              onChange={(e) =>
                setValues((s) => ({ ...s, name: e.target.value }))
              }
              required
            />
          </div>

          <div className="grid gap-2 sm:grid-cols-2">
            <div className="grid gap-2">
              <label className="form-label" htmlFor="exp-cat">
                Category
              </label>
              <select
                id="exp-cat"
                className="form-input"
                value={values.category}
                onChange={(e) =>
                  setValues((s) => ({
                    ...s,
                    category: e.target.value as ExpenseCategory,
                  }))
                }
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid gap-2">
              <label className="form-label" htmlFor="exp-date">
                Date
              </label>
              <input
                id="exp-date"
                type="date"
                className="form-input"
                value={values.date}
                onChange={(e) =>
                  setValues((s) => ({ ...s, date: e.target.value }))
                }
                required
              />
            </div>
          </div>

          <div className="grid gap-2 sm:grid-cols-3">
            <div className="grid gap-2">
              <label className="form-label" htmlFor="exp-amount">
                Cost Amount
              </label>
              <input
                id="exp-amount"
                type="number"
                min={1}
                step={1}
                className="form-input"
                inputMode="numeric"
                value={values.amount}
                onChange={(e) =>
                  setValues((s) => ({ ...s, amount: Number(e.target.value) }))
                }
                required
              />
            </div>

            <div className="grid gap-2">
              <label className="form-label" htmlFor="exp-qty">
                Quantity
              </label>
              <input
                id="exp-qty"
                type="number"
                min={1}
                step={1}
                className="form-input"
                inputMode="numeric"
                value={values.qty}
                onChange={(e) =>
                  setValues((s) => ({ ...s, qty: Number(e.target.value) }))
                }
                required
              />
            </div>

            <div className="grid gap-2">
              <label className="form-label" htmlFor="exp-total">
                Total
              </label>
              <input
                id="exp-total"
                className="form-input"
                value={UGX(total)}
                readOnly
              />
            </div>
          </div>

          <div className="mt-2 flex items-center justify-end gap-2">
            <button type="button" className="btn" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn--gold">
              {initial ? "Save Changes" : "Add Expense"}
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

type ConfirmModalProps = {
  open: boolean;
  title: string;
  message: string;
  confirmText?: string;
  onCancel: () => void;
  onConfirm: () => void;
};

function ConfirmModal({
  open,
  title,
  message,
  confirmText = "Confirm",
  onCancel,
  onConfirm,
}: ConfirmModalProps) {
  const confirmBtnRef = React.useRef<HTMLButtonElement>(null);
  const getInitialFocus = React.useCallback(() => confirmBtnRef.current, []);

  return (
    <Modal
      open={open}
      onClose={onCancel}
      titleId="confirm-modal-title"
      initialFocus={getInitialFocus}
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
            type="button"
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
            <button type="button" className="btn" onClick={onCancel}>
              Cancel
            </button>
            <button
              type="button"
              ref={confirmBtnRef}
              className="btn btn--gold"
              onClick={onConfirm}
            >
              {confirmText}
            </button>
          </div>
        </div>
      </div>
    </Modal>
  );
}

/* =============================================================================
   Report Card
   ========================================================================== */

type ReportCardProps = { rows: Expense[] };

function ReportCard({ rows }: ReportCardProps) {
  const today = new Date();
  const [from, setFrom] = React.useState(
    new Date(today.getFullYear(), today.getMonth(), 1)
      .toISOString()
      .slice(0, 10)
  );
  const [to, setTo] = React.useState(today.toISOString().slice(0, 10));
  const [cat, setCat] = React.useState<string>("all");

  const scoped = React.useMemo(
    () =>
      rows.filter(
        (r) =>
          r.date >= from &&
          r.date <= to &&
          (cat === "all" || r.category === (cat as ExpenseCategory))
      ),
    [rows, from, to, cat]
  );

  const total = React.useMemo(
    () => scoped.reduce((sum, r) => sum + r.amount * r.qty, 0),
    [scoped]
  );

  const byCat = React.useMemo(
    () =>
      Object.entries(
        scoped.reduce<Record<string, number>>((acc, r) => {
          acc[r.category] = (acc[r.category] ?? 0) + r.amount * r.qty;
          return acc;
        }, {})
      ).sort((a, b) => b[1] - a[1]),
    [scoped]
  );

  const exportCSV = React.useCallback(() => {
    const header = ["Date", "Name", "Category", "Amount", "Qty", "Total"]
      .map(safeCsvCell)
      .join(",");
    const lines = scoped.map((r) =>
      [
        safeCsvCell(r.date),
        safeCsvCell(r.name),
        safeCsvCell(r.category),
        safeCsvCell(r.amount),
        safeCsvCell(r.qty),
        safeCsvCell(r.amount * r.qty),
      ].join(",")
    );
    const csv = [header, ...lines, "", `"TOTAL",,,,${safeCsvCell(total)}`].join(
      "\n"
    );
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "expense-report.csv";
    a.click();
    URL.revokeObjectURL(url);
  }, [scoped, total]);

  return (
    <div className="rounded-xl-soft border border-[var(--border)] bg-white/80 p-5 shadow-soft backdrop-blur">
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="font-serif text-[clamp(18px,2.4vw,22px)] font-bold">
            Generate Periodic Report
          </h2>
          <p className="text-sm text-muted">
            Date range &amp; optional category filter
          </p>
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
          <button
            type="button"
            className="btn btn--gold"
            onClick={() => {
              /* report derives live from state */
            }}
          >
            Generate Report
          </button>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <div className="rounded-lg border border-[var(--border)] bg-white p-4">
          <p className="text-xs text-muted">Total Expenses</p>
          <p className="mt-1 font-serif text-[22px] font-bold">{UGX(total)}</p>
        </div>
        <div className="rounded-lg border border-[var(--border)] bg-white p-4 md:col-span-2">
          <p className="mb-2 text-xs text-muted">By Category</p>
          {byCat.length === 0 ? (
            <p className="text-sm text-muted">No expenses in this range.</p>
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
        <button
          type="button"
          className="btn"
          onClick={() => window.print()}
        >
          Export PDF
        </button>
        <button type="button" className="btn btn--gold" onClick={exportCSV}>
          Export CSV
        </button>
      </div>
    </div>
  );
}
