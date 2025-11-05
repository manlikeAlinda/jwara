"use client";

import * as React from "react";
import { createPortal } from "react-dom"; // ✅ FIX 1: import from react-dom

/* =============================================================================
   Types & Constants
   ========================================================================== */

type OrderStatus =
  | "Pending"
  | "Processing"
  | "Shipped"
  | "Delivered"
  | "Cancelled"
  | "Refunded";

type OrderItem = {
  sku: string;
  name: string;
  price: number; // per-unit
  qty: number;
};

type Order = {
  id: string;
  number: string;            // human-friendly order number
  customerName: string;
  customerEmail: string;
  channel: "Online" | "In-Store" | "Wholesale";
  date: string;              // YYYY-MM-DD
  status: OrderStatus;
  items: OrderItem[];
  shipping: { method: string; cost: number };
  discount: number;          // absolute amount
  tax: number;               // absolute amount
  notes?: string;
};

type SortDir = "asc" | "desc";
type SortKey = "date" | "number" | "customer" | "status" | "items" | "total";
type SortState = { key: SortKey; dir: SortDir };

/** UGX currency (no decimals) — consistent with other pages */
const UGX = (n: number) =>
  `UGX ${n.toLocaleString("en-UG", { maximumFractionDigits: 0 })}`;

/** Status list (used for select + filters) */
const STATUSES: readonly OrderStatus[] = [
  "Pending",
  "Processing",
  "Shipped",
  "Delivered",
  "Cancelled",
  "Refunded",
] as const;

/* =============================================================================
   Demo Seed (replace with server data)
   ========================================================================== */

const seedOrders: Order[] = [
  {
    id: "o_1001",
    number: "ORD-1001",
    customerName: "Asha Namusoke",
    customerEmail: "asha@example.com",
    channel: "Online",
    date: "2025-02-03",
    status: "Pending",
    items: [
      { sku: "SKU-TEE-CL", name: "Classic Tee", price: 35000, qty: 2 },
      { sku: "SKU-CAP-BLK", name: "Black Cap", price: 18000, qty: 1 },
    ],
    shipping: { method: "Courier", cost: 12000 },
    discount: 0,
    tax: 0,
    notes: "Call on arrival.",
  },
  {
    id: "o_1002",
    number: "ORD-1002",
    customerName: "Brian Mwesigwa",
    customerEmail: "brian@example.com",
    channel: "Wholesale",
    date: "2025-02-04",
    status: "Processing",
    items: [{ sku: "SKU-TEE-CL", name: "Classic Tee", price: 28000, qty: 60 }],
    shipping: { method: "Freight", cost: 80000 },
    discount: 50000,
    tax: 0,
  },
  {
    id: "o_1003",
    number: "ORD-1003",
    customerName: "Lydia Atwine",
    customerEmail: "lydia@example.com",
    channel: "In-Store",
    date: "2025-02-05",
    status: "Delivered",
    items: [
      { sku: "SKU-JCK", name: "Light Jacket", price: 120000, qty: 1 },
      { sku: "SKU-SCS", name: "Scarf", price: 25000, qty: 1 },
    ],
    shipping: { method: "Pickup", cost: 0 },
    discount: 0,
    tax: 0,
  },
];

/* =============================================================================
   Pure Helpers
   ========================================================================== */

const itemCount = (o: Order) => o.items.reduce((s, it) => s + (Number(it.qty) || 0), 0);
const subTotal  = (o: Order) => o.items.reduce((s, it) => s + (Number(it.price) || 0) * (Number(it.qty) || 0), 0);
const total     = (o: Order) => Math.max(0, subTotal(o) + (o.shipping?.cost || 0) + (o.tax || 0) - (o.discount || 0));

/** normalize value for sorting */
function valueFor(o: Order, key: SortKey): number | string | Date {
  switch (key) {
    case "date": return o.date ? new Date(o.date) : new Date(0);
    case "number": return o.number ?? "";
    case "customer": return o.customerName ?? "";
    case "status": return o.status ?? "";
    case "items": return itemCount(o);
    case "total": return total(o);
  }
}

function compareValues(a: number | string | Date, b: number | string | Date, dir: SortDir) {
  let r = 0;
  if (typeof a === "number" && typeof b === "number") r = a - b;
  else if (a instanceof Date && b instanceof Date) r = a.getTime() - b.getTime();
  else r = String(a).toLocaleLowerCase().localeCompare(String(b).toLocaleLowerCase());
  return dir === "asc" ? r : -r;
}

function sortOrders(rows: Order[], sort: SortState) {
  return [...rows].sort((a, b) => compareValues(valueFor(a, sort.key), valueFor(b, sort.key), sort.dir));
}

/** YYYY-MM-DD safe range check */
const within = (d: string, from: string, to: string) => d >= from && d <= to;

/* =============================================================================
   “Server” validation (replace with API)
   ========================================================================== */

type ServerResult<T> = { ok: true; data: T } | { ok: false; error: string };

async function validateOrderUpdate(
  input: Partial<Order> & { id: string }
): Promise<ServerResult<true>> {
  await new Promise((r) => setTimeout(r, 120));
  if (!input.id) return { ok: false, error: "Missing order id." };
  if (input.status && !STATUSES.includes(input.status)) {
    return { ok: false, error: "Invalid status." };
  }
  return { ok: true, data: true };
}

/* =============================================================================
   Modal (Portal) — same pattern as your other pages
   ========================================================================== */

function useIsomorphicLayoutEffect(effect: React.EffectCallback, deps: React.DependencyList) {
  const useLayout = typeof window !== "undefined" ? React.useLayoutEffect : React.useEffect;
  useLayout(effect, deps);
}

function Modal({
  open,
  onClose,
  titleId,
  children,
  className = "w-[min(720px,92vw)]",
  initialFocus,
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

  useIsomorphicLayoutEffect(() => setMounted(true), []);

  React.useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  const onBackdropMouseDown = React.useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    if (!panelRef.current) return;
    if (!panelRef.current.contains(e.target as Node)) onClose();
  }, [onClose]);

  React.useEffect(() => {
    if (!open) return;
    const target =
      (typeof initialFocus === "function" ? initialFocus() : null) ??
      panelRef.current?.querySelector<HTMLElement>("[data-autofocus]") ??
      null;
    target?.focus();
  }, [open, initialFocus]);

  if (!mounted || !open) return null;

  return createPortal( // ✅ FIX 1 applied here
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

export default function OrdersPage() {
  /* ------------------------------ State ------------------------------ */
  const [rows, setRows] = React.useState<Order[]>(seedOrders);
  const [q, setQ] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState<"all" | OrderStatus>("all");
  const [from, setFrom] = React.useState(() =>
    new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().slice(0, 10)
  );
  const [to, setTo] = React.useState(() => new Date().toISOString().slice(0, 10));
  const [sort, setSort] = React.useState<SortState>({ key: "date", dir: "desc" });
  const [page, setPage] = React.useState(1);
  const pageSize = 8;

  // Modals
  const [editing, setEditing] = React.useState<Order | null>(null);
  const [confirmDel, setConfirmDel] = React.useState<Order | null>(null);

  /* ----------------------------- Derived ----------------------------- */
  const filtered = React.useMemo(() => {
    const qlc = q.trim().toLowerCase();
    return rows.filter((o) => {
      const matchesQ =
        !qlc ||
        o.number.toLowerCase().includes(qlc) ||
        o.customerName.toLowerCase().includes(qlc) ||
        o.customerEmail.toLowerCase().includes(qlc);
      const matchesStatus = statusFilter === "all" || o.status === statusFilter;
      const inRange = within(o.date, from, to);
      return matchesQ && matchesStatus && inRange;
    });
  }, [rows, q, statusFilter, from, to]);

  const sorted = React.useMemo(() => sortOrders(filtered, sort), [filtered, sort]);
  const totalPages = Math.max(1, Math.ceil(sorted.length / pageSize));

  React.useEffect(() => {
    if (page > totalPages) setPage(totalPages);
  }, [totalPages, page]);

  const paged = React.useMemo(
    () => sorted.slice((page - 1) * pageSize, page * pageSize),
    [sorted, page]
  );

  const gross = React.useMemo(() => rows.reduce((s, o) => s + total(o), 0), [rows]);

  /* ----------------------------- Actions ----------------------------- */

  const exportCSV = React.useCallback((orders: Order[]) => {
    const header = ["Date", "Order #", "Customer", "Email", "Channel", "Status", "Items", "Subtotal", "Shipping", "Tax", "Discount", "Total"];
    const lines = orders.map((o) => [
      o.date,
      o.number,
      o.customerName,
      o.customerEmail,
      o.channel,
      o.status,
      itemCount(o),
      subTotal(o),
      o.shipping?.cost || 0,
      o.tax || 0,
      o.discount || 0,
      total(o),
    ].join(","));
    const csv = [header.join(","), ...lines].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "orders.csv";
    a.click();
    URL.revokeObjectURL(url);
  }, []);

  const updateOrder = React.useCallback(async (patch: Partial<Order> & { id: string }) => {
    const res = await validateOrderUpdate(patch);
    if (!res.ok) throw new Error(res.error);
    setRows((prev) => prev.map((o) => (o.id === patch.id ? { ...o, ...patch } as Order : o)));
  }, []);

  const deleteOrder = React.useCallback((id: string) => {
    setRows((prev) => prev.filter((o) => o.id !== id));
  }, []);

  /* ------------------------------ Render ----------------------------- */

  return (
    <main id="content" className="bg-[var(--brand-bg)] text-[var(--text)]">
      {/* Header */}
      <header className="container-6xl py-6 md:py-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="font-serif text-[clamp(22px,2.6vw,30px)] font-bold">Order Management</h1>
            <p className="text-sm text-muted">Search, filter, and update orders across all channels.</p>
          </div>
          <div className="flex items-center gap-2">
            <button className="btn" onClick={() => window.print()}>Print / PDF</button>
            <button className="btn btn--gold" onClick={() => exportCSV(sorted)}>Export CSV</button>
          </div>
        </div>
      </header>

      {/* Controls */}
      <section className="container-6xl">
        <div className="rounded-xl-soft border border-[var(--border)] bg-white/80 p-4 shadow-soft backdrop-blur">
          <div className="grid gap-3 sm:grid-cols-[1fr_auto_auto_auto] sm:items-end">
            <div>
              <label htmlFor="q" className="text-xs text-gray-600">Search</label>
              <input
                id="q"
                placeholder="Order #, customer name or email"
                className="mt-1 w-full rounded-md border border-[var(--border)] bg-white px-3 py-2 text-sm"
                value={q}
                onChange={(e) => { setQ(e.target.value); setPage(1); }}
              />
            </div>

            <div>
              <label htmlFor="status" className="text-xs text-gray-600">Status</label>
              <select
                id="status"
                className="mt-1 w-full rounded-md border border-[var(--border)] bg-white px-3 py-2 text-sm"
                value={statusFilter}
                onChange={(e) => {
                  // ✅ FIX 2: remove `any`, use precise union
                  const next = e.target.value as OrderStatus | "all";
                  setStatusFilter(next);
                  setPage(1);
                }}
              >
                <option value="all">All</option>
                {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>

            <div>
              <label htmlFor="from" className="text-xs text-gray-600">From</label>
              <input id="from" type="date" className="form-input mt-1" value={from} onChange={(e) => { setFrom(e.target.value); setPage(1); }} />
            </div>
            <div>
              <label htmlFor="to" className="text-xs text-gray-600">To</label>
              <input id="to" type="date" className="form-input mt-1" value={to} onChange={(e) => { setTo(e.target.value); setPage(1); }} />
            </div>
          </div>
        </div>
      </section>

      {/* Table */}
      <section className="container-6xl pt-6">
        <div className="rounded-xl-soft border border-[var(--border)] bg-white/80 p-4 shadow-soft backdrop-blur">
          <div className="mb-2 flex items-center justify-between">
            <p className="text-xs text-muted">Gross value of all orders listed: <strong>{UGX(sorted.reduce((s, o) => s + total(o), 0))}</strong></p>
            <p className="text-xs text-muted">All-time gross (seed): <strong>{UGX(gross)}</strong></p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full border-separate border-spacing-0 text-sm">
              <thead>
                <tr className="text-left">
                  <Th sort={sort} setSort={setSort} k="date">Date</Th>
                  <Th sort={sort} setSort={setSort} k="number">Order #</Th>
                  <Th sort={sort} setSort={setSort} k="customer">Customer</Th>
                  <Th sort={sort} setSort={setSort} k="status">Status</Th>
                  <Th sort={sort} setSort={setSort} k="items">Items</Th>
                  <Th sort={sort} setSort={setSort} k="total">Total</Th>
                  <th className="px-3 py-2" />
                </tr>
              </thead>
              <tbody>
                {paged.map((o) => (
                  <tr key={o.id} className="odd:bg-[rgba(0,0,0,.015)]">
                    <Td>{o.date}</Td>
                    <Td className="font-medium">{o.number}</Td>
                    <Td>
                      <div className="flex flex-col">
                        <span className="font-medium">{o.customerName}</span>
                        <span className="text-[11px] text-gray-500">{o.customerEmail}</span>
                      </div>
                    </Td>
                    <Td><StatusBadge status={o.status} /></Td>
                    <Td className="tabular-nums">{itemCount(o)}</Td>
                    <Td className="font-semibold">{UGX(total(o))}</Td>
                    <Td className="text-right">
                      <div className="inline-flex gap-2">
                        <button
                          className="inline-flex h-8 w-8 items-center justify-center rounded-full border hover:bg-[var(--bg-soft)]"
                          aria-label="View / Edit"
                          onClick={() => setEditing(o)}
                        >
                          ✎
                        </button>
                        <button
                          className="inline-flex h-8 w-8 items-center justify-center rounded-full border hover:bg-[var(--bg-soft)]"
                          aria-label="Delete"
                          onClick={() => setConfirmDel(o)}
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
                      No orders found.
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
              <button className="btn" disabled={page === 1} onClick={() => setPage((p) => Math.max(1, p - 1))}>
                Prev
              </button>
              <button className="btn" disabled={page === totalPages} onClick={() => setPage((p) => Math.min(totalPages, p + 1))}>
                Next
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Modals */}
      <OrderModal
        open={!!editing}
        order={editing}          // ✅ FIX 3: pass nullable, component guards internally
        onClose={() => setEditing(null)}
        onSubmit={async (patch) => {
          await updateOrder(patch);
          setEditing(null);
        }}
      />

      <ConfirmModal
        open={!!confirmDel}
        title="Delete Order"
        message={confirmDel ? `Permanently delete ${confirmDel.number} (${confirmDel.customerName})?` : ""}
        confirmText="Delete"
        onCancel={() => setConfirmDel(null)}
        onConfirm={() => {
          if (confirmDel) deleteOrder(confirmDel.id);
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

function StatusBadge({ status }: { status: OrderStatus }) {
  const map: Record<OrderStatus, string> = {
    Pending: "bg-yellow-100 text-yellow-800 border-yellow-200",
    Processing: "bg-blue-100 text-blue-800 border-blue-200",
    Shipped: "bg-sky-100 text-sky-800 border-sky-200",
    Delivered: "bg-green-100 text-green-800 border-green-200",
    Cancelled: "bg-gray-200 text-gray-700 border-gray-300",
    Refunded: "bg-purple-100 text-purple-800 border-purple-200",
  };
  return (
    <span className={`inline-flex items-center rounded-full border px-2 py-[2px] text-[11px] font-semibold ${map[status]}`}>
      {status}
    </span>
  );
}

/* =============================================================================
   Order Modal (View/Edit)
   ========================================================================== */

/* =============================================================================
   Order Modal (View/Edit) — FIXED TS18047
   ========================================================================== */

function OrderModal({
  open,
  order,
  onClose,
  onSubmit,
}: {
  open: boolean;
  order: Order | null; // may be null when closed
  onClose: () => void;
  onSubmit: (patch: Partial<Order> & { id: string }) => Promise<void>;
}) {
  const statusRef = React.useRef<HTMLSelectElement>(null);

  // Keep state derived defensively (works even when order is null during init)
  const [status, setStatus] = React.useState<OrderStatus>(order?.status ?? "Pending");
  const [notes, setNotes] = React.useState(order?.notes ?? "");
  const [err, setErr] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (!open) return;
    setStatus(order?.status ?? "Pending");
    setNotes(order?.notes ?? "");
    setErr(null);
  }, [open, order]);

  // Runtime guard: if no order, render nothing
  if (!open || !order) return null;

  // ✅ Narrow once, use a non-null local alias for JSX/handlers
  const o: Order = order;

  const itemsSubtotal = subTotal(o);
  const grandTotal = total(o);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErr(null);
    try {
      await onSubmit({ id: o.id, status, notes });
    } catch (error: unknown) {
      setErr(error instanceof Error ? error.message : "Something went wrong.");
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      titleId="order-modal-title"
      className="w-[min(780px,92vw)]"
      initialFocus={() => statusRef.current}
    >
      <div className="sizechart-panel">
        <div className="sizechart-header flex items-center justify-between border-b border-[var(--border)] px-4 py-3">
          <h3 id="order-modal-title" className="sizechart-title text-base font-semibold">
            {o.number} — {o.customerName}
          </h3>
          <button className="sizechart-close" onClick={onClose} aria-label="Close">✕</button>
        </div>

        <form onSubmit={handleSubmit} className="grid gap-4 p-4">
          {err && (
            <div className="rounded-md border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-800">
              {err}
            </div>
          )}

          <div className="grid gap-2 sm:grid-cols-2">
            <div className="grid gap-2">
              <label className="form-label" htmlFor="status">Status</label>
              <select
                id="status"
                ref={statusRef}
                className="form-input"
                value={status}
                onChange={(e) => setStatus(e.target.value as OrderStatus)}
              >
                {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>

            <div className="grid gap-2">
              <label className="form-label" htmlFor="channel">Channel</label>
              <input id="channel" className="form-input" value={o.channel} readOnly />
            </div>
          </div>

          {/* Items */}
          <div className="rounded-lg border border-[var(--border)] bg-white">
            <div className="border-b border-[var(--border)] px-3 py-2 text-sm font-semibold">Items</div>
            <div className="divide-y">
              {o.items.map((it) => (
                <div key={it.sku} className="flex items-center justify-between px-3 py-2">
                  <div>
                    <p className="font-medium">{it.name}</p>
                    <p className="text-[12px] text-gray-500">{it.sku}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm">{it.qty} × {UGX(it.price)}</p>
                    <p className="text-sm font-semibold">{UGX(it.price * it.qty)}</p>
                  </div>
                </div>
              ))}
            </div>
            <div className="grid gap-1 border-t border-[var(--border)] p-3 text-sm">
              <RowKV k="Subtotal" v={UGX(itemsSubtotal)} />
              <RowKV k="Shipping" v={UGX(o.shipping?.cost || 0)} />
              <RowKV k="Tax" v={UGX(o.tax || 0)} />
              <RowKV k="Discount" v={`- ${UGX(o.discount || 0)}`} />
              <RowKV k="Grand Total" v={UGX(grandTotal)} bold />
            </div>
          </div>

          <div className="grid gap-2">
            <label className="form-label" htmlFor="notes">Notes</label>
            <textarea
              id="notes"
              className="form-input min-h-[88px]"
              placeholder="Internal notes (visible only to staff)"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </div>

          <div className="mt-2 flex items-center justify-end gap-2">
            <button type="button" className="btn" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn--gold">
              Save Changes
            </button>
          </div>
        </form>
      </div>
    </Modal>
  );
}


function RowKV({ k, v, bold }: { k: string; v: string; bold?: boolean }) {
  return (
    <div className="flex items-center justify-between">
      <span className={bold ? "font-semibold" : ""}>{k}</span>
      <span className={bold ? "font-semibold" : ""}>{v}</span>
    </div>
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
            <button className="btn" onClick={onCancel}>Cancel</button>
            <button ref={confirmBtnRef} className="btn btn--gold" onClick={onConfirm}>
              {confirmText}
            </button>
          </div>
        </div>
      </div>
    </Modal>
  );
}
