// src/app/admin/orders/page.tsx
"use client";

import * as React from "react";
import { createPortal } from "react-dom";

/* -------------------------------------------------------------------------- */
/* DESIGN TOKENS                                                              */
/* -------------------------------------------------------------------------- */

const BG_MAIN = "bg-[#F9F7F2]"; // Raw Silk
const TEXT_PRIMARY = "text-[#2D2A26]"; // Deep Loam
const TEXT_SECONDARY = "text-[#5C5A55]"; // Weathered Stone
const TEXT_ACCENT = "text-[#C05621]"; // Terracotta
const BORDER_STRUCTURAL = "border-[#2D2A26]/10";
const BG_PANEL = "bg-white";

/* -------------------------------------------------------------------------- */
/* TYPES & CONSTANTS                                                          */
/* -------------------------------------------------------------------------- */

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
  price: number;
  qty: number;
};

type Order = {
  id: string;
  number: string;
  customerName: string;
  customerEmail: string;
  channel: "Online" | "In-Store" | "Wholesale";
  date: string;
  status: OrderStatus;
  items: OrderItem[];
  shipping: { method: string; cost: number };
  discount: number;
  tax: number;
  notes?: string;
};

type SortDir = "asc" | "desc";
type SortKey = "date" | "number" | "customer" | "status" | "items" | "total";
type SortState = { key: SortKey; dir: SortDir };

type ApiOrderItem = {
  id?: number;
  orderId?: string;
  productId?: string;
  variantId?: string | null;
  sku: string;
  name: string;
  unitPriceUgx: number;
  qty: number;
};

type ApiOrder = {
  id: string;
  orderNumber: string;
  customerName: string;
  customerEmail: string;
  customerPhone?: string;
  channel: string;
  status: string;
  paymentStatus?: string;
  paymentMethod?: string | null;
  paymentRef?: string | null;
  subtotalUgx: number;
  shippingUgx: number;
  taxUgx: number;
  discountUgx: number;
  totalUgx: number;
  notes?: string | null;
  createdAt: string;
  updatedAt: string;
  items: ApiOrderItem[];
};

const UGX = (n: number) =>
  `UGX ${n.toLocaleString("en-UG", { maximumFractionDigits: 0 })}`;

const STATUSES: readonly OrderStatus[] = [
  "Pending",
  "Processing",
  "Shipped",
  "Delivered",
  "Cancelled",
  "Refunded",
] as const;

/* -------------------------------------------------------------------------- */
/* SEED DATA                                                                  */
/* -------------------------------------------------------------------------- */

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
      { sku: "SKU-TEE-CL", name: "Classic Tee", price: 35_000, qty: 2 },
      { sku: "SKU-CAP-BLK", name: "Black Cap", price: 18_000, qty: 1 },
    ],
    shipping: { method: "Courier", cost: 12_000 },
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
    items: [{ sku: "SKU-TEE-CL", name: "Classic Tee", price: 28_000, qty: 60 }],
    shipping: { method: "Freight", cost: 80_000 },
    discount: 50_000,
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
      { sku: "SKU-JCK", name: "Light Jacket", price: 120_000, qty: 1 },
      { sku: "SKU-SCS", name: "Scarf", price: 25_000, qty: 1 },
    ],
    shipping: { method: "Pickup", cost: 0 },
    discount: 0,
    tax: 0,
  },
];

/* -------------------------------------------------------------------------- */
/* HELPERS                                                                    */
/* -------------------------------------------------------------------------- */

const itemCount = (o: Order): number =>
  o.items.reduce((s, it) => s + (Number(it.qty) || 0), 0);

const subTotal = (o: Order): number =>
  o.items.reduce((s, it) => s + (Number(it.price) || 0) * (Number(it.qty) || 0), 0);

const total = (o: Order): number =>
  Math.max(0, subTotal(o) + (o.shipping?.cost || 0) + (o.tax || 0) - (o.discount || 0));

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

function compareValues(a: number | string | Date, b: number | string | Date, dir: SortDir): number {
  let r = 0;
  if (typeof a === "number" && typeof b === "number") r = a - b;
  else if (a instanceof Date && b instanceof Date) r = a.getTime() - b.getTime();
  else r = String(a).toLocaleLowerCase().localeCompare(String(b).toLocaleLowerCase());
  return dir === "asc" ? r : -r;
}

function sortOrders(rows: Order[], sort: SortState): Order[] {
  return [...rows].sort((a, b) =>
    compareValues(valueFor(a, sort.key), valueFor(b, sort.key), sort.dir)
  );
}

const within = (d: string, from: string, to: string): boolean => d >= from && d <= to;

function mapChannel(apiChannel: string): Order["channel"] {
  switch (apiChannel) {
    case "IN_STORE": return "In-Store";
    case "WHOLESALE": return "Wholesale";
    case "ONLINE": default: return "Online";
  }
}

function mapStatus(apiStatus: string): OrderStatus {
  const norm = String(apiStatus).toUpperCase();
  switch (norm) {
    case "PROCESSING": return "Processing";
    case "SHIPPED": return "Shipped";
    case "DELIVERED": return "Delivered";
    case "CANCELLED": return "Cancelled";
    case "REFUNDED": return "Refunded";
    case "PENDING": default: return "Pending";
  }
}

function mapApiOrderToOrder(o: ApiOrder): Order {
  const items: OrderItem[] = (o.items ?? []).map((it) => ({
    sku: it.sku,
    name: it.name,
    price: it.unitPriceUgx,
    qty: it.qty,
  }));

  return {
    id: o.id,
    number: o.orderNumber,
    customerName: o.customerName,
    customerEmail: o.customerEmail,
    channel: mapChannel(o.channel),
    date: o.createdAt.slice(0, 10),
    status: mapStatus(o.status),
    items,
    shipping: { method: "Standard", cost: o.shippingUgx ?? 0 },
    discount: o.discountUgx ?? 0,
    tax: o.taxUgx ?? 0,
    notes: o.notes ?? undefined,
  };
}

/* -------------------------------------------------------------------------- */
/* MODAL INFRASTRUCTURE                                                       */
/* -------------------------------------------------------------------------- */

function useIsomorphicLayoutEffect(effect: React.EffectCallback, deps: React.DependencyList): void {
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
    const target = (typeof initialFocus === "function" ? initialFocus() : null) ?? panelRef.current?.querySelector<HTMLElement>("[data-autofocus]") ?? null;
    target?.focus();
  }, [open]);

  if (!mounted || !open) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center"
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      onMouseDown={onBackdropMouseDown}
    >
      {/* Backdrop: Dark Wash */}
      <div className="absolute inset-0 bg-[#2D2A26]/60 backdrop-blur-sm transition-opacity" />

      {/* Panel: The "Folio" - Sharp, White, Structured */}
      <div
        ref={panelRef}
        className={`relative z-[10000] max-h-[90vh] overflow-y-auto border border-stone-200 bg-[#F9F7F2] shadow-2xl rounded-none ${className}`}
        onMouseDown={(e) => e.stopPropagation()}
      >
        {children}
      </div>
    </div>,
    document.body
  );
}

/* -------------------------------------------------------------------------- */
/* COMPONENTS                                                                 */
/* -------------------------------------------------------------------------- */

const Th = React.memo(function Th({
  children,
  sort,
  setSort,
  k,
  align = "left"
}: {
  children: React.ReactNode;
  sort: SortState;
  setSort: React.Dispatch<React.SetStateAction<SortState>>;
  k: SortKey;
  align?: "left" | "right" | "center";
}) {
  const active = sort.key === k;
  return (
    <th className={`select-none border-b ${BORDER_STRUCTURAL} bg-[#F9F7F2] px-4 py-3 text-[10px] font-bold uppercase tracking-widest ${TEXT_SECONDARY} text-${align}`}>
      <button
        type="button"
        className={`inline-flex items-center gap-1 hover:${TEXT_PRIMARY} transition-colors`}
        onClick={() => setSort((s) => ({ key: k, dir: active ? (s.dir === "asc" ? "desc" : "asc") : "asc" }))}
      >
        {children}
        <span className={`text-[9px] transition-opacity ${active ? "opacity-100" : "opacity-0"}`}>
          {active && (sort.dir === "asc" ? "▲" : "▼")}
        </span>
      </button>
    </th>
  );
});

const Td = React.memo(function Td({
  children,
  className = "",
  colSpan,
  align = "left"
}: {
  children: React.ReactNode;
  className?: string;
  colSpan?: number;
  align?: "left" | "right" | "center";
}) {
  return (
    <td className={`px-4 py-4 align-middle text-${align} ${className}`} colSpan={colSpan}>
      {children}
    </td>
  );
});

function StatusBadge({ status }: { status: OrderStatus }) {
  // Design: "Woven Label" style - Rectangular with borders
  const map: Record<OrderStatus, string> = {
    Pending: "border-[#2D2A26]/20 bg-white text-[#2D2A26]",
    Processing: "border-blue-200 bg-blue-50 text-blue-900",
    Shipped: "border-[#BCA88D] bg-[#F9F7F2] text-[#8B7355]",
    Delivered: "border-emerald-200 bg-emerald-50 text-emerald-900",
    Cancelled: "border-stone-200 bg-stone-100 text-stone-500 line-through decoration-stone-400",
    Refunded: "border-purple-200 bg-purple-50 text-purple-900",
  };
  return (
    <span className={`inline-flex items-center border px-2 py-1 text-[9px] font-bold uppercase tracking-widest ${map[status]}`}>
      {status}
    </span>
  );
}

function RowKV({ k, v, bold }: { k: string; v: string; bold?: boolean }) {
  return (
    <div className="flex items-center justify-between py-1">
      <span className={`text-xs uppercase tracking-wider ${bold ? `font-bold ${TEXT_PRIMARY}` : TEXT_SECONDARY}`}>{k}</span>
      <span className={`font-mono text-sm ${bold ? `font-bold ${TEXT_PRIMARY}` : TEXT_PRIMARY}`}>{v}</span>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* MODALS                                                                     */
/* -------------------------------------------------------------------------- */

function OrderModal({
  open,
  order,
  onClose,
  onSubmit,
}: {
  open: boolean;
  order: Order | null;
  onClose: () => void;
  onSubmit: (patch: Partial<Order> & { id: string }) => Promise<void>;
}) {
  const statusRef = React.useRef<HTMLSelectElement>(null);
  const [status, setStatus] = React.useState<OrderStatus>(order?.status ?? "Pending");
  const [notes, setNotes] = React.useState(order?.notes ?? "");
  const [err, setErr] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (!open) return;
    setStatus(order?.status ?? "Pending");
    setNotes(order?.notes ?? "");
    setErr(null);
  }, [open, order]);

  if (!open || !order) return null;
  const o = order;
  const itemsSubtotal = subTotal(o);
  const grandTotal = total(o);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErr(null);
    try { await onSubmit({ id: o.id, status, notes }); }
    catch (error: unknown) { setErr(error instanceof Error ? error.message : "Error"); }
  }

  return (
    <Modal open={open} onClose={onClose} titleId="order-modal" className="w-[min(780px,92vw)]">
      <div className="flex flex-col h-full">
        {/* Header */}
        <div className={`flex items-center justify-between border-b ${BORDER_STRUCTURAL} bg-white px-6 py-4`}>
          <div>
            <p className={`text-[10px] font-bold uppercase tracking-widest ${TEXT_ACCENT}`}>Order Detail</p>
            <h3 id="order-modal" className={`font-serif text-xl font-bold ${TEXT_PRIMARY}`}>
              {o.number}
            </h3>
          </div>
          <button onClick={onClose} className={`${TEXT_PRIMARY} hover:${TEXT_ACCENT} text-xl p-2`}>✕</button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {err && <div className="border border-red-200 bg-red-50 p-3 text-xs text-red-800">{err}</div>}

          <div className="grid gap-6 sm:grid-cols-2">
            <div className="space-y-1">
              <label htmlFor="status" className={`text-[10px] font-bold uppercase tracking-widest ${TEXT_SECONDARY}`}>Status</label>
              <div className="relative">
                <select
                  id="status"
                  ref={statusRef}
                  className={`w-full appearance-none rounded-none border ${BORDER_STRUCTURAL} bg-white px-3 py-2.5 text-sm ${TEXT_PRIMARY} focus:border-[#C05621] focus:outline-none focus:ring-1 focus:ring-[#C05621]`}
                  value={status}
                  onChange={(e) => setStatus(e.target.value as OrderStatus)}
                >
                  {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                </select>
                <div className={`pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 ${TEXT_SECONDARY}`}>▼</div>
              </div>
            </div>

            <div className="space-y-1">
              <label htmlFor="channel" className={`text-[10px] font-bold uppercase tracking-widest ${TEXT_SECONDARY}`}>Channel</label>
              <input
                id="channel"
                className={`w-full border ${BORDER_STRUCTURAL} bg-[#F9F7F2] px-3 py-2.5 text-sm ${TEXT_SECONDARY} cursor-not-allowed rounded-none`}
                value={o.channel}
                readOnly
              />
            </div>
          </div>

          <div className={`border ${BORDER_STRUCTURAL} bg-white`}>
            <div className={`border-b ${BORDER_STRUCTURAL} px-4 py-2 text-[10px] font-bold uppercase tracking-widest ${TEXT_SECONDARY}`}>Manifest</div>
            <div className="divide-y divide-[#2D2A26]/5">
              {o.items.map((it) => (
                <div key={it.sku} className="flex items-center justify-between px-4 py-3">
                  <div>
                    <p className={`font-serif text-sm ${TEXT_PRIMARY}`}>{it.name}</p>
                    <p className={`font-mono text-xs ${TEXT_SECONDARY}`}>{it.sku}</p>
                  </div>
                  <div className="text-right">
                    <p className={`font-mono text-xs ${TEXT_SECONDARY}`}>{it.qty} × {UGX(it.price)}</p>
                    <p className={`font-mono text-sm font-medium ${TEXT_PRIMARY}`}>{UGX(it.price * it.qty)}</p>
                  </div>
                </div>
              ))}
            </div>
            <div className={`border-t ${BORDER_STRUCTURAL} bg-[#F9F7F2] p-4`}>
              <RowKV k="Subtotal" v={UGX(itemsSubtotal)} />
              <RowKV k="Shipping" v={UGX(o.shipping?.cost || 0)} />
              <RowKV k="Tax" v={UGX(o.tax || 0)} />
              <RowKV k="Discount" v={`- ${UGX(o.discount || 0)}`} />
              <div className={`mt-2 border-t ${BORDER_STRUCTURAL} pt-2`}>
                <RowKV k="Grand Total" v={UGX(grandTotal)} bold />
              </div>
            </div>
          </div>

          <div className="space-y-1">
            <label htmlFor="notes" className={`text-[10px] font-bold uppercase tracking-widest ${TEXT_SECONDARY}`}>Internal Notes</label>
            <textarea
              id="notes"
              className={`w-full rounded-none border ${BORDER_STRUCTURAL} bg-white px-3 py-2 text-sm ${TEXT_PRIMARY} focus:border-[#C05621] focus:outline-none focus:ring-1 focus:ring-[#C05621] min-h-[80px]`}
              placeholder="Add context..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </div>

          <div className={`flex items-center justify-end gap-3 border-t ${BORDER_STRUCTURAL} pt-4`}>
            <button type="button" className={`px-4 py-2 text-xs font-bold uppercase tracking-widest ${TEXT_SECONDARY} hover:${TEXT_PRIMARY}`} onClick={onClose}>Cancel</button>
            <button type="submit" className="bg-[#2D2A26] px-6 py-2 text-xs font-bold uppercase tracking-widest text-white hover:bg-[#3E3F29] transition-colors">Save Record</button>
          </div>
        </form>
      </div>
    </Modal>
  );
}

interface ConfirmModalProps {
  open: boolean;
  title: string;
  message: string;
  confirmText?: string;
  onCancel: () => void;
  onConfirm: () => void;
}

function ConfirmModal({ open, title, message, confirmText = "Confirm", onCancel, onConfirm }: ConfirmModalProps) {
  return (
    <Modal open={open} onClose={onCancel} className="w-[min(480px,90vw)]">
      <div className="bg-white p-8 text-center">
        <h3 className={`font-serif text-xl font-bold ${TEXT_PRIMARY} mb-2`}>{title}</h3>
        <p className={`text-sm ${TEXT_SECONDARY} mb-6`}>{message}</p>
        <div className="flex justify-center gap-4">
          <button onClick={onCancel} className={`px-6 py-2 border ${BORDER_STRUCTURAL} text-xs font-bold uppercase tracking-widest ${TEXT_PRIMARY} hover:bg-[#F9F7F2]`}>Cancel</button>
          <button onClick={onConfirm} className="px-6 py-2 bg-[#C05621] text-white text-xs font-bold uppercase tracking-widest hover:bg-[#A04518]">{confirmText}</button>
        </div>
      </div>
    </Modal>
  );
}

/* -------------------------------------------------------------------------- */
/* MAIN PAGE                                                                  */
/* -------------------------------------------------------------------------- */

export default function OrdersPage() {
  const [rows, setRows] = React.useState<Order[]>(seedOrders);
  const [loading, setLoading] = React.useState<boolean>(true);
  const [loadError, setLoadError] = React.useState<string | null>(null);

  // Filter States
  const [q, setQ] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState<"all" | OrderStatus>("all");
  const [from, setFrom] = React.useState<string>(() => new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().slice(0, 10));
  const [to, setTo] = React.useState<string>(() => new Date().toISOString().slice(0, 10));

  const [sort, setSort] = React.useState<SortState>({ key: "date", dir: "desc" });
  const [page, setPage] = React.useState<number>(1);
  const pageSize = 8;

  const [editing, setEditing] = React.useState<Order | null>(null);
  const [confirmDel, setConfirmDel] = React.useState<Order | null>(null);

  // Data Fetching
  React.useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true); setLoadError(null);
      try {
        const res = await fetch("/api/orders", { cache: "no-store" });
        if (!res.ok) {
          if (cancelled) return;
          // Use seed data if API fails
          setLoading(false);
          return;
        }
        const data = (await res.json()) as ApiOrder[];
        if (cancelled) return;
        if (Array.isArray(data) && data.length > 0) {
          setRows(data.map(mapApiOrderToOrder));
        }
      } catch (e) { if (!cancelled) setLoadError(e instanceof Error ? e.message : "Error"); }
      finally { if (!cancelled) setLoading(false); }
    }
    load();
    return () => { cancelled = true; };
  }, []);

  const filtered = React.useMemo(() => {
    const qlc = q.trim().toLowerCase();
    return rows.filter((o) => {
      const matchesQ = !qlc || o.number.toLowerCase().includes(qlc) || o.customerName.toLowerCase().includes(qlc) || o.customerEmail.toLowerCase().includes(qlc);
      const matchesStatus = statusFilter === "all" || o.status === statusFilter;
      const inRange = within(o.date, from, to);
      return matchesQ && matchesStatus && inRange;
    });
  }, [rows, q, statusFilter, from, to]);

  const sorted = React.useMemo(() => sortOrders(filtered, sort), [filtered, sort]);
  const totalPages = Math.max(1, Math.ceil(sorted.length / pageSize));
  const paged = React.useMemo(() => sorted.slice((page - 1) * pageSize, page * pageSize), [sorted, page]);

  React.useEffect(() => { if (page > totalPages) setPage(totalPages); }, [totalPages, page]);

  const exportCSV = React.useCallback((orders: Order[]) => {
    const header = ["Date", "Order #", "Customer", "Total"];
    const lines = orders.map((o) => [o.date, o.number, o.customerName, total(o)].join(","));
    const blob = new Blob([[header.join(","), ...lines].join("\n")], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a"); a.href = url; a.download = "orders.csv"; a.click();
  }, []);

  // Update & Delete Handlers
  const updateOrder = async (patch: Partial<Order> & { id: string }) => {
    try {
      const res = await fetch(`/api/orders/${patch.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: patch.status,
          notes: patch.notes,
        }),
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || "Failed to update order");
      }

      setRows((prev) =>
        prev.map((o) => (o.id === patch.id ? { ...o, ...patch } : o))
      );
    } catch (error) {
      console.error("Update error:", error);
      throw error;
    }
  };
  const deleteOrder = async (id: string) => {
    try {
      const res = await fetch(`/api/orders/${id}`, {
        method: "DELETE",
      });

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || "Failed to delete order");
      }

      setRows((prev) => prev.filter((o) => o.id !== id));
    } catch (error) {
      console.error("Delete error:", error);
      alert(error instanceof Error ? error.message : "Failed to delete order");
    }
  };

  return (
    <main id="content" className={`min-h-screen ${BG_MAIN} ${TEXT_PRIMARY} pb-20`}>

      {/* HEADER: Command Center */}
      <header className="sticky top-0 z-30 border-b border-[#2D2A26]/5 bg-[#F9F7F2]/95 backdrop-blur-md">
        <div className="mx-auto max-w-7xl px-6 py-8">
          <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
            <div>
              <p className={`mb-2 text-[10px] uppercase tracking-[0.25em] ${TEXT_ACCENT}`}>Transactions</p>
              <h1 className="font-serif text-3xl font-medium tracking-tight md:text-4xl">Order Log</h1>
            </div>
            <div className="flex items-center gap-3">
              <button onClick={() => window.print()} className={`border ${BORDER_STRUCTURAL} bg-white px-4 py-2 text-[10px] font-bold uppercase tracking-widest hover:bg-[#F9F7F2]`}>Print View</button>
              <button onClick={() => exportCSV(sorted)} className="bg-[#2D2A26] px-4 py-2 text-[10px] font-bold uppercase tracking-widest text-white hover:bg-[#3E3F29]">Export CSV</button>
            </div>
          </div>
        </div>
      </header>

      {/* FILTERS: Structural Bar */}
      <section className="mx-auto mt-8 max-w-7xl px-6">
        <div className={`border ${BORDER_STRUCTURAL} ${BG_PANEL} p-6`}>
          <div className="grid gap-6 sm:grid-cols-[1.5fr_1fr_auto_auto]">
            <div>
              <label className={`block text-[10px] font-bold uppercase tracking-widest ${TEXT_SECONDARY} mb-2`}>Search Query</label>
              <input
                className={`w-full rounded-none border ${BORDER_STRUCTURAL} bg-[#F9F7F2] px-3 py-2.5 text-sm focus:border-[#C05621] focus:outline-none`}
                placeholder="Order ID, Customer Name..."
                value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }}
              />
            </div>
            <div>
              <label className={`block text-[10px] font-bold uppercase tracking-widest ${TEXT_SECONDARY} mb-2`}>Status Filter</label>
              <div className="relative">
                <select
                  className={`w-full appearance-none rounded-none border ${BORDER_STRUCTURAL} bg-white px-3 py-2.5 text-sm focus:border-[#C05621] focus:outline-none`}
                  value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value as "all" | OrderStatus); setPage(1); }}
                >
                  <option value="all">View All Statuses</option>
                  {STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
                <div className={`pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[10px] ${TEXT_SECONDARY}`}>▼</div>
              </div>
            </div>
            <div>
              <label className={`block text-[10px] font-bold uppercase tracking-widest ${TEXT_SECONDARY} mb-2`}>From</label>
              <input type="date" className={`w-full rounded-none border ${BORDER_STRUCTURAL} bg-white px-3 py-2.5 text-sm uppercase focus:border-[#C05621] focus:outline-none`} value={from} onChange={(e) => setFrom(e.target.value)} />
            </div>
            <div>
              <label className={`block text-[10px] font-bold uppercase tracking-widest ${TEXT_SECONDARY} mb-2`}>To</label>
              <input type="date" className={`w-full rounded-none border ${BORDER_STRUCTURAL} bg-white px-3 py-2.5 text-sm uppercase focus:border-[#C05621] focus:outline-none`} value={to} onChange={(e) => setTo(e.target.value)} />
            </div>
          </div>
          {/* Loading / Error Feedback */}
          {loading && <p className={`mt-4 text-xs font-medium ${TEXT_SECONDARY}`}>Syncing ledger...</p>}
          {loadError && <p className="mt-4 text-xs font-medium text-red-600">Error: {loadError}</p>}
        </div>
      </section>

      {/* THE LEDGER TABLE */}
      <section className="mx-auto mt-12 max-w-7xl px-6">
        <div className={`border ${BORDER_STRUCTURAL} ${BG_PANEL}`}>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left">
                  <Th sort={sort} setSort={setSort} k="date">Date</Th>
                  <Th sort={sort} setSort={setSort} k="number">Reference</Th>
                  <Th sort={sort} setSort={setSort} k="customer">Client</Th>
                  <Th sort={sort} setSort={setSort} k="status">Status</Th>
                  <Th sort={sort} setSort={setSort} k="items" align="right">Items</Th>
                  <Th sort={sort} setSort={setSort} k="total" align="right">Value</Th>
                  <th className={`border-b ${BORDER_STRUCTURAL} bg-[#F9F7F2]`} />
                </tr>
              </thead>
              <tbody className={`divide-y divide-[#2D2A26]/5 ${TEXT_PRIMARY}`}>
                {paged.map((o) => (
                  <tr key={o.id} className="group hover:bg-[#F9F7F2]">
                    <Td className={`font-mono text-xs ${TEXT_SECONDARY}`}>{o.date}</Td>
                    <Td className="font-mono font-medium">{o.number}</Td>
                    <Td>
                      <div className="flex flex-col">
                        <span className="font-serif">{o.customerName}</span>
                        <span className={`text-[10px] ${TEXT_SECONDARY}`}>{o.customerEmail}</span>
                      </div>
                    </Td>
                    <Td><StatusBadge status={o.status} /></Td>
                    <Td align="right" className="font-mono text-xs">{itemCount(o)}</Td>
                    <Td align="right" className="font-mono font-medium">{UGX(total(o))}</Td>
                    <Td align="right">
                      <div className="flex justify-end gap-2 opacity-0 transition-opacity group-hover:opacity-100">
                        <button onClick={() => setEditing(o)} className={`p-2 hover:${TEXT_ACCENT}`} title="Edit Record">✎</button>
                        <button onClick={() => setConfirmDel(o)} className="p-2 hover:text-red-700" title="Delete Record">🗑</button>
                      </div>
                    </Td>
                  </tr>
                ))}
                {paged.length === 0 && !loading && (
                  <tr>
                    <td colSpan={7} className={`p-12 text-center text-sm ${TEXT_SECONDARY}`}>No records found matching criteria.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination Footer */}
          <div className={`flex items-center justify-between border-t ${BORDER_STRUCTURAL} bg-[#F9F7F2] px-6 py-4`}>
            <span className={`text-[10px] uppercase tracking-widest ${TEXT_SECONDARY}`}>Page {page} of {totalPages}</span>
            <div className="flex gap-2">
              <button disabled={page === 1} onClick={() => setPage(p => p - 1)} className={`border ${BORDER_STRUCTURAL} bg-white px-3 py-1 text-[10px] font-bold uppercase tracking-widest disabled:opacity-50`}>Prev</button>
              <button disabled={page === totalPages} onClick={() => setPage(p => p + 1)} className={`border ${BORDER_STRUCTURAL} bg-white px-3 py-1 text-[10px] font-bold uppercase tracking-widest disabled:opacity-50`}>Next</button>
            </div>
          </div>
        </div>
      </section>

      {/* Modals */}
      <OrderModal open={!!editing} order={editing} onClose={() => setEditing(null)} onSubmit={async (p) => { await updateOrder(p); setEditing(null); }} />
      <ConfirmModal open={!!confirmDel} title="Strike Record" message={`Permanently remove ${confirmDel?.number} from the ledger?`} onCancel={() => setConfirmDel(null)} onConfirm={() => { if (confirmDel) deleteOrder(confirmDel.id); setConfirmDel(null); }} />
    </main>
  );
}