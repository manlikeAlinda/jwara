// src/app/admin/products/page.tsx
"use client";

import * as React from "react";
import { createPortal } from "react-dom";
import { nanoid } from "nanoid";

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
/* TYPES & INTERFACES                                                         */
/* -------------------------------------------------------------------------- */

export type AdminVariantDTO = {
  id: string;
  title: string;
  sku: string;
  price: number;
  cost?: number;
  inventory: {
    track: boolean;
    qty: number;
    reorderPoint?: number;
  };
};

export type AdminProductDTO = {
  id: string;
  title: string;
  status: "Draft" | "Active" | "Archived";
  category?: string | null;
  tags: string[];
  price: number;
  cost?: number;
  variants: AdminVariantDTO[];
  imageUrl?: string | null;
  productDetails?: string | null;
  careMaterials?: string | null;
  shippingInformation?: string | null;
  isFeatured: boolean;
  updatedAt: string;
};

export type AdminCategoryDTO = {
  id: string;
  name: string;
  slug: string;
};

type PublishStatus = AdminProductDTO["status"];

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

type ProductFormValues = {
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
  imageUrl: string;
  productDetails: string;
  careMaterials: string;
  shippingInformation: string;
  isFeatured: boolean;
};

type AlertKind = "success" | "error" | "info";

type AlertState = {
  id: string;
  type: AlertKind;
  message: string;
};

// Discriminated union to handle both deletion types without 'any'
type DeleteTarget =
  | { type: "single"; product: AdminProductDTO }
  | { type: "bulk"; count: number };

/* -------------------------------------------------------------------------- */
/* CONSTANTS & UTILITIES                                                      */
/* -------------------------------------------------------------------------- */

const STATUS: PublishStatus[] = ["Draft", "Active", "Archived"];

const UGX = (n: number) => `UGX ${n.toLocaleString("en-UG", { maximumFractionDigits: 0 })}`;

function cx(...parts: Array<string | false | null | undefined>) {
  return parts.filter(Boolean).join(" ");
}

function marginPct(price: number, cost?: number) {
  if (!price) return "—";
  const c = Number(cost) || 0;
  const pct = ((price - c) / price) * 100;
  return `${pct.toFixed(1)}%`;
}

function variantPrice(v: AdminVariantDTO, p: AdminProductDTO) {
  return Number.isFinite(v.price) ? v.price : p.price;
}

function variantCost(v: AdminVariantDTO, p: AdminProductDTO) {
  return Number.isFinite(v.cost ?? NaN) ? (v.cost as number) : p.cost ?? 0;
}

function sumInventory(p: AdminProductDTO) {
  return p.variants.reduce((s, v) => s + (v.inventory.qty || 0), 0);
}

function isLowStock(p: AdminProductDTO) {
  return p.variants.some(
    (v) => v.inventory.track && (v.inventory.reorderPoint ?? 0) >= v.inventory.qty
  );
}

/* -------------------------------------------------------------------------- */
/* DATA SORTING                                                               */
/* -------------------------------------------------------------------------- */

function sortValue(p: AdminProductDTO, key: SortKey): string | number | Date {
  switch (key) {
    case "title": return p.title ?? "";
    case "status": return p.status ?? "";
    case "category": return p.category ?? "";
    case "price": {
      const minVariant = Math.min(...p.variants.map((v) => variantPrice(v, p)), p.price);
      return Number.isFinite(minVariant) ? minVariant : 0;
    }
    case "cost": {
      const minCost = Math.min(...p.variants.map((v) => variantCost(v, p)), p.cost ?? 0);
      return Number.isFinite(minCost) ? minCost : 0;
    }
    case "margin": {
      const v = p.variants[0];
      const price = variantPrice(v, p);
      const cost = variantCost(v, p);
      if (!price) return 0;
      return ((price - cost) / price) * 100;
    }
    case "inventory": return sumInventory(p);
    case "updatedAt": return new Date(p.updatedAt);
  }
}

function compare(a: string | number | Date, b: string | number | Date, dir: SortDir) {
  let r = 0;
  if (typeof a === "number" && typeof b === "number") r = a - b;
  else if (a instanceof Date && b instanceof Date) r = a.getTime() - b.getTime();
  else r = String(a).toLowerCase().localeCompare(String(b).toLowerCase());
  return dir === "asc" ? r : -r;
}

function sortProducts(rows: AdminProductDTO[], sort: SortState): AdminProductDTO[] {
  return [...rows].sort((a, b) =>
    compare(sortValue(a, sort.key), sortValue(b, sort.key), sort.dir)
  );
}

/* -------------------------------------------------------------------------- */
/* MODAL (PORTAL)                                                             */
/* -------------------------------------------------------------------------- */

type ModalProps = {
  open: boolean;
  onClose: () => void;
  titleId?: string;
  initialFocus?: () => HTMLElement | null;
  className?: string;
  children: React.ReactNode;
  closeOnBackdrop?: boolean;
  closeOnEsc?: boolean;
};

function Modal({
  open,
  onClose,
  titleId,
  initialFocus,
  className = "",
  children,
  closeOnBackdrop = true,
  closeOnEsc = true,
}: ModalProps) {
  const [mounted, setMounted] = React.useState(false);
  const panelRef = React.useRef<HTMLDivElement | null>(null);

  React.useEffect(() => setMounted(true), []);

  React.useEffect(() => {
    if (!open || !closeOnEsc) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, closeOnEsc, onClose]);

  const onBackdropMouseDown = React.useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    if (!closeOnBackdrop) return;
    if (panelRef.current && !panelRef.current.contains(e.target as Node)) onClose();
  }, [closeOnBackdrop, onClose]);

  React.useEffect(() => {
    if (open) {
      const el = (typeof initialFocus === "function" ? initialFocus() : null) ??
        panelRef.current?.querySelector<HTMLElement>("[data-autofocus]") ?? null;
      el?.focus();
    }
  }, [open]);

  if (!mounted || !open) return null;

  return createPortal(
    <div className="fixed inset-0 z-[9999] flex items-center justify-center" role="dialog" aria-modal="true" aria-labelledby={titleId} onMouseDown={onBackdropMouseDown}>
      <div className="absolute inset-0 bg-[#2D2A26]/60 backdrop-blur-sm" />
      <div ref={panelRef} className={cx("relative z-[10000] max-h-[90vh] w-full overflow-y-auto border border-[#2D2A26]/10 bg-[#F9F7F2] shadow-2xl", className)}>
        {children}
      </div>
    </div>,
    document.body
  );
}

/* -------------------------------------------------------------------------- */
/* MAIN PAGE                                                                  */
/* -------------------------------------------------------------------------- */

export default function ProductsPage() {
  // Data
  const [rows, setRows] = React.useState<AdminProductDTO[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [loadError, setLoadError] = React.useState<string | null>(null);

  // Categories
  const [categories, setCategories] = React.useState<AdminCategoryDTO[]>([]);
  const [categoriesLoading, setCategoriesLoading] = React.useState(false);
  const [categoriesError, setCategoriesError] = React.useState<string | null>(null);

  // Controls
  const [q, setQ] = React.useState("");
  const [status, setStatus] = React.useState<"all" | PublishStatus>("all");
  const [categoryFilter, setCategoryFilter] = React.useState<string>("all");
  const [lowStockOnly, setLowStockOnly] = React.useState(false);

  const [sort, setSort] = React.useState<SortState>({ key: "updatedAt", dir: "desc" });
  const [page, setPage] = React.useState(1);
  const pageSize = 8;

  const [selected, setSelected] = React.useState<Set<string>>(new Set());

  // Modals
  const [editing, setEditing] = React.useState<AdminProductDTO | null>(null);
  const [openForm, setOpenForm] = React.useState(false);
  const [confirmDel, setConfirmDel] = React.useState<DeleteTarget | null>(null);

  // Alerts
  const [alert, setAlert] = React.useState<AlertState | null>(null);
  const notify = React.useCallback((message: string, type: AlertKind = "info") => {
    setAlert({ id: nanoid(), type, message });
  }, []);

  /* Data Loading */
  const loadProducts = React.useCallback(async () => {
    setLoading(true); setLoadError(null);
    try {
      const res = await fetch("/api/admin/products", { method: "GET", credentials: "include" });
      if (!res.ok) throw new Error(`Status ${res.status}`);
      const json = await res.json();
      setRows(json.items ?? []);
    } catch (err) {
      console.error(err);
      setLoadError("Unable to fetch products.");
    } finally { setLoading(false); }
  }, []);

  const loadCategories = React.useCallback(async () => {
    setCategoriesLoading(true); setCategoriesError(null);
    try {
      const res = await fetch("/api/admin/categories", { method: "GET", credentials: "include" });
      if (!res.ok) throw new Error(`Status ${res.status}`);
      const json = await res.json();
      setCategories((json.items ?? []) as AdminCategoryDTO[]);
    } catch (err) {
      console.error(err);
      setCategoriesError("Could not load categories.");
    } finally { setCategoriesLoading(false); }
  }, []);

  React.useEffect(() => { loadProducts(); loadCategories(); }, [loadProducts, loadCategories]);

  /* Category Creation */
  const createCategory = React.useCallback(async (name: string): Promise<AdminCategoryDTO | null> => {
    const trimmed = name.trim();
    if (!trimmed) return null;
    try {
      const res = await fetch("/api/admin/categories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ name: trimmed }),
      });
      if (!res.ok) throw new Error("Failed");
      const json = await res.json();
      const created = json.item as AdminCategoryDTO;
      setCategories((prev) => [...prev, created].sort((a, b) => a.name.localeCompare(b.name)));
      notify(`Category “${created.name}” created.`, "success");
      return created;
    } catch {
      notify("Failed to create category.", "error");
      return null;
    }
  }, [notify]);

  /* Derived State */
  const filtered = React.useMemo(() => {
    const qlc = q.trim().toLowerCase();
    return rows.filter((p) => {
      const hitText = !qlc || p.title.toLowerCase().includes(qlc) || p.tags.some((t) => t.toLowerCase().includes(qlc)) || p.variants.some((v) => v.sku.toLowerCase().includes(qlc));
      const statusOk = status === "all" || p.status === status;
      const catOk = categoryFilter === "all" || p.category === categoryFilter;
      const stockOk = !lowStockOnly || isLowStock(p);
      return hitText && statusOk && catOk && stockOk;
    });
  }, [rows, q, status, categoryFilter, lowStockOnly]);

  const sorted = React.useMemo(() => sortProducts(filtered, sort), [filtered, sort]);
  const totalPages = Math.max(1, Math.ceil(sorted.length / pageSize));
  const paged = React.useMemo(() => sorted.slice((page - 1) * pageSize, page * pageSize), [sorted, page]);
  const allSelectedOnPage = paged.length > 0 && paged.every((p) => selected.has(p.id));

  React.useEffect(() => { if (page > totalPages) setPage(totalPages); }, [page, totalPages]);

  /* Actions */
  const toggleSelectAllOnPage = React.useCallback(() => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (allSelectedOnPage) paged.forEach((p) => next.delete(p.id));
      else paged.forEach((p) => next.add(p.id));
      return next;
    });
  }, [allSelectedOnPage, paged]);

  const toggleRow = React.useCallback((id: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  }, []);

  const clearSelection = React.useCallback(() => setSelected(new Set()), []);

  const upsertProduct = React.useCallback(async (payload: Omit<AdminProductDTO, "id" | "updatedAt"> & { id?: string }) => {
    try {
      const isUpdate = !!payload.id;
      const url = isUpdate ? `/api/admin/products/${payload.id}` : "/api/admin/products";
      const res = await fetch(url, {
        method: isUpdate ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(payload),
      });
      if (!res.ok) throw new Error("Failed");
      await loadProducts();
      notify(isUpdate ? "Product updated." : "Product created.", "success");
    } catch {
      notify("Error saving product.", "error");
    }
  }, [loadProducts, notify]);

  const deleteProducts = React.useCallback(async (ids: string[]) => {
    try {
      await Promise.all(ids.map((id) => fetch(`/api/admin/products/${id}`, { method: "DELETE", credentials: "include" })));
      await loadProducts();
      notify("Product(s) deleted.", "success");
    } catch { notify("Error deleting product(s).", "error"); }
  }, [loadProducts, notify]);

  const bulkSetStatus = React.useCallback(async (nextStatus: PublishStatus) => {
    try {
      const affected = rows.filter((p) => selected.has(p.id));
      await Promise.all(affected.map((p) => fetch(`/api/admin/products/${p.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ ...p, status: nextStatus }),
      })));
      clearSelection();
      await loadProducts();
      notify(`Updated ${affected.length} products.`, "success");
    } catch { notify("Bulk update failed.", "error"); }
  }, [rows, selected, clearSelection, loadProducts, notify]);

  const exportCSV = React.useCallback((rowsToExport: AdminProductDTO[]) => {
    const header = ["id", "title", "status", "category", "sku", "price", "qty"];
    const lines = rowsToExport.map(p => [p.id, p.title, p.status, p.category || "", p.variants[0]?.sku || "", p.price, sumInventory(p)].join(","));
    const blob = new Blob([[header.join(","), ...lines].join("\n")], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a"); a.href = url; a.download = "products.csv"; a.click();
  }, []);

  return (
    <main className={`min-h-screen ${BG_MAIN} ${TEXT_PRIMARY} pb-20`}>
      {/* Alert Toast */}
      {alert && (
        <div className="fixed bottom-6 right-6 z-[11000] flex items-center gap-3 border border-[#2D2A26] bg-[#2D2A26] px-4 py-3 text-white shadow-xl">
          <span className="text-xs font-bold uppercase tracking-widest">{alert.message}</span>
          <button onClick={() => setAlert(null)} className="text-white/70 hover:text-white">✕</button>
        </div>
      )}

      {/* HEADER */}
      <header className="sticky top-0 z-30 border-b border-[#2D2A26]/5 bg-[#F9F7F2]/95 backdrop-blur-md">
        <div className="mx-auto max-w-7xl px-6 py-8">
          <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
            <div>
              <p className={`mb-2 text-[10px] uppercase tracking-[0.25em] ${TEXT_ACCENT}`}>Catalog</p>
              <h1 className="font-serif text-3xl font-medium tracking-tight md:text-4xl">Product Ledger</h1>
            </div>
            <div className="flex items-center gap-3">
              {selected.size > 0 && (
                <div className="mr-2 flex items-center gap-2 bg-white border border-[#2D2A26]/10 px-2 py-1">
                  <span className={`text-[10px] font-bold uppercase tracking-widest ${TEXT_SECONDARY} mr-2`}>{selected.size} Selected</span>
                  <button onClick={() => bulkSetStatus("Active")} className="text-[10px] uppercase hover:text-[#C05621]">Active</button>
                  <button onClick={() => bulkSetStatus("Draft")} className="text-[10px] uppercase hover:text-[#C05621]">Draft</button>
                  <button onClick={() => setConfirmDel({ type: "bulk", count: selected.size })} className="text-[10px] uppercase text-red-600 hover:text-red-800">Delete</button>
                </div>
              )}
              <button onClick={() => exportCSV(sorted)} className={`border ${BORDER_STRUCTURAL} bg-white px-4 py-2 text-[10px] font-bold uppercase tracking-widest hover:bg-[#F9F7F2]`}>Export CSV</button>
              <button onClick={() => { setEditing(null); setOpenForm(true); }} className="bg-[#2D2A26] px-4 py-2 text-[10px] font-bold uppercase tracking-widest text-white hover:bg-[#3E3F29]">Add Product</button>
            </div>
          </div>
        </div>
      </header>

      {/* CONTROLS & TABLE */}
      <section className="mx-auto mt-8 max-w-7xl px-6">
        <div className={`border ${BORDER_STRUCTURAL} ${BG_PANEL} p-6`}>
          <div className="grid gap-6 sm:grid-cols-[1.5fr_1fr_1fr_auto]">
            <div>
              <label className={`block text-[10px] font-bold uppercase tracking-widest ${TEXT_SECONDARY} mb-2`}>Search Catalog</label>
              <input
                className={`w-full rounded-none border ${BORDER_STRUCTURAL} bg-[#F9F7F2] px-3 py-2.5 text-sm focus:border-[#C05621] focus:outline-none`}
                placeholder="Name, SKU, Tag..."
                value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }}
              />
            </div>
            <div>
              <label className={`block text-[10px] font-bold uppercase tracking-widest ${TEXT_SECONDARY} mb-2`}>Status</label>
              <select
                className={`w-full appearance-none rounded-none border ${BORDER_STRUCTURAL} bg-white px-3 py-2.5 text-sm focus:border-[#C05621] focus:outline-none`}
                value={status} onChange={(e) => { setStatus(e.target.value as "all" | PublishStatus); setPage(1); }}
              >
                <option value="all">All Statuses</option>
                {STATUS.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className={`block text-[10px] font-bold uppercase tracking-widest ${TEXT_SECONDARY}`}>Category</label>
                {categoriesLoading && <span className="text-[9px] text-[#C05621]">Syncing...</span>}
              </div>
              <select
                className={`w-full appearance-none rounded-none border ${BORDER_STRUCTURAL} bg-white px-3 py-2.5 text-sm focus:border-[#C05621] focus:outline-none`}
                value={categoryFilter} onChange={(e) => { setCategoryFilter(e.target.value); setPage(1); }}
              >
                <option value="all">All Categories</option>
                {categories.map(c => <option key={c.id} value={c.name}>{c.name}</option>)}
              </select>
              {categoriesError && <p className="mt-1 text-[9px] text-red-600">{categoriesError}</p>}
            </div>
            <div className="flex items-end">
              <label className="flex items-center gap-2 cursor-pointer mb-3">
                <input type="checkbox" className="accent-[#2D2A26]" checked={lowStockOnly} onChange={(e) => { setLowStockOnly(e.target.checked); setPage(1); }} />
                <span className={`text-[10px] font-bold uppercase tracking-widest ${TEXT_SECONDARY}`}>Low Stock Only</span>
              </label>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto mt-12 max-w-7xl px-6">
        <div className={`border ${BORDER_STRUCTURAL} ${BG_PANEL}`}>
          {loadError && (
            <div className="p-4 bg-red-50 border-b border-red-100 text-red-800 text-xs text-center">
              {loadError}
            </div>
          )}
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left">
                  <th className={`border-b ${BORDER_STRUCTURAL} bg-[#F9F7F2] px-4 py-3`}>
                    <input type="checkbox" className="accent-[#2D2A26]" checked={allSelectedOnPage} onChange={toggleSelectAllOnPage} />
                  </th>
                  <Th sort={sort} setSort={setSort} k="title">Product</Th>
                  <Th sort={sort} setSort={setSort} k="status">Status</Th>
                  <Th sort={sort} setSort={setSort} k="category">Category</Th>
                  <Th sort={sort} setSort={setSort} k="price">Price</Th>
                  <Th sort={sort} setSort={setSort} k="inventory">Stock</Th>
                  <Th sort={sort} setSort={setSort} k="updatedAt">Updated</Th>
                  <th className={`border-b ${BORDER_STRUCTURAL} bg-[#F9F7F2]`} />
                </tr>
              </thead>
              <tbody className={`divide-y divide-[#2D2A26]/5 ${TEXT_PRIMARY}`}>
                {paged.map((p) => {
                  const first = p.variants[0];
                  const price = first ? variantPrice(first, p) : p.price;
                  const cost = first ? variantCost(first, p) : p.cost;
                  const inv = sumInventory(p);
                  const low = isLowStock(p);
                  return (
                    <tr key={p.id} className="group hover:bg-[#F9F7F2]">
                      <Td><input type="checkbox" className="accent-[#2D2A26]" checked={selected.has(p.id)} onChange={() => toggleRow(p.id)} /></Td>
                      <Td>
                        <div className="flex items-center gap-3">
                          <div className={`h-10 w-10 shrink-0 border ${BORDER_STRUCTURAL} bg-[#F9F7F2] p-0.5`}>
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src={p.imageUrl || "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///ywAAAAAAQABAAACAUwAOw=="} alt="" className="h-full w-full object-cover" />
                          </div>
                          <div>
                            <div className="font-serif font-medium">{p.title}</div>
                            <div className={`font-mono text-xs ${TEXT_SECONDARY}`}>
                              {first?.sku || "—"} • Margin: {marginPct(price, cost)}
                            </div>
                          </div>
                        </div>
                      </Td>
                      <Td>
                        <span className={cx(
                          "inline-flex items-center border px-2 py-1 text-[9px] font-bold uppercase tracking-widest",
                          p.status === "Active" && "border-emerald-200 bg-emerald-50 text-emerald-900",
                          p.status === "Draft" && "border-[#2D2A26]/20 bg-white text-[#2D2A26]",
                          p.status === "Archived" && "border-stone-200 bg-stone-100 text-stone-500 line-through"
                        )}>{p.status}</span>
                      </Td>
                      <Td className={`font-mono text-xs ${TEXT_SECONDARY}`}>{p.category || "—"}</Td>
                      <Td className="font-mono">{UGX(price)}</Td>
                      <Td className="font-mono">
                        {inv}
                        {low && <span className="ml-2 bg-[#C05621] text-white text-[9px] font-bold px-1">LOW</span>}
                      </Td>
                      <Td className={`font-mono text-xs ${TEXT_SECONDARY}`}>{new Date(p.updatedAt).toLocaleDateString()}</Td>
                      <Td align="right">
                        <div className="flex justify-end gap-2 opacity-0 transition-opacity group-hover:opacity-100">
                          <button onClick={() => { setEditing(p); setOpenForm(true); }} className={`p-2 hover:${TEXT_ACCENT}`} title="Edit">✎</button>
                          <button onClick={() => setConfirmDel({ type: "single", product: p })} className="p-2 hover:text-red-700" title="Delete">🗑</button>
                        </div>
                      </Td>
                    </tr>
                  )
                })}
                {paged.length === 0 && !loading && (
                  <tr><td colSpan={8} className={`p-12 text-center text-sm ${TEXT_SECONDARY}`}>No products found.</td></tr>
                )}
              </tbody>
            </table>
          </div>
          {/* Footer */}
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
      <ProductFormModal
        open={openForm}
        initial={editing ?? undefined}
        categories={categories}
        onClose={() => setOpenForm(false)}
        onSubmit={async (p) => { await upsertProduct(p); setOpenForm(false); }}
        onCreateCategory={createCategory}
        onNotify={notify}
      />

      <ConfirmModal
        open={!!confirmDel}
        title="Delete Record"
        message={confirmDel?.type === "bulk" ? `Permanently remove ${confirmDel.count} selected items?` : `Permanently remove "${confirmDel?.product.title}"?`}
        onCancel={() => setConfirmDel(null)}
        onConfirm={async () => {
          if (confirmDel) {
            if (confirmDel.type === "bulk") { await deleteProducts(Array.from(selected)); clearSelection(); }
            else { await deleteProducts([confirmDel.product.id]); }
          }
          setConfirmDel(null);
        }}
      />
    </main>
  );
}

/* -------------------------------------------------------------------------- */
/* PRODUCT FORM MODAL (THE FOLIO)                                             */
/* -------------------------------------------------------------------------- */

interface ProductFormModalProps {
  open: boolean;
  initial?: AdminProductDTO;
  categories: AdminCategoryDTO[];
  onClose: () => void;
  onSubmit: (payload: Omit<AdminProductDTO, "id" | "updatedAt"> & { id?: string }) => Promise<void>;
  onCreateCategory: (name: string) => Promise<AdminCategoryDTO | null>;
  onNotify: (message: string, type?: AlertKind) => void;
}

function ProductFormModal({ open, initial, categories, onClose, onSubmit, onCreateCategory, onNotify }: ProductFormModalProps) {
  const firstInputRef = React.useRef<HTMLInputElement>(null);
  const [values, setValues] = React.useState<ProductFormValues>(() => buildFormValues(initial));
  const [saving, setSaving] = React.useState(false);
  const [newCategoryName, setNewCategoryName] = React.useState("");

  React.useEffect(() => {
    if (!open) return;
    setValues(buildFormValues(initial));
  }, [open, initial]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!values.title.trim()) return onNotify("Title is required", "error");
    setSaving(true);

    const payload = {
      id: values.id,
      title: values.title.trim(),
      status: values.status,
      category: values.category || undefined,
      tags: values.tags.split(",").map(t => t.trim()).filter(Boolean),
      price: values.price,
      cost: values.cost || 0,
      variants: [{
        id: values.id || nanoid(),
        title: "Default",
        sku: values.sku.trim(),
        price: values.price,
        cost: values.cost,
        inventory: { track: values.track, qty: values.qty, reorderPoint: values.reorderPoint || 0 }
      }],
      imageUrl: values.imageUrl || undefined,
      productDetails: values.productDetails || undefined,
      careMaterials: values.careMaterials || undefined,
      shippingInformation: values.shippingInformation || undefined,
      isFeatured: values.isFeatured
    };

    await onSubmit(payload);
    setSaving(false);
  }

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      // Simulate upload
      onNotify("Image selected (Mock Upload)", "info");
    }
  };

  const handleAddCategory = async () => {
    if (!newCategoryName.trim()) return;
    const created = await onCreateCategory(newCategoryName);
    if (created) { setValues(s => ({ ...s, category: created.name })); setNewCategoryName(""); }
  };

  return (
    <Modal open={open} onClose={onClose} titleId="product-form" initialFocus={() => firstInputRef.current} className="w-[min(860px,92vw)]">
      <div className="flex flex-col h-full">
        <div className={`flex items-center justify-between border-b ${BORDER_STRUCTURAL} bg-white px-6 py-4`}>
          <h3 className={`font-serif text-xl font-bold ${TEXT_PRIMARY}`}>{initial ? "Edit Product" : "New Product Entry"}</h3>
          <button onClick={onClose} className="text-xl hover:text-[#C05621]">✕</button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-8">
          <div className="grid gap-8 md:grid-cols-[200px_1fr]">
            {/* Left: Image */}
            <div className="space-y-2">
              <label className={`block text-[10px] font-bold uppercase tracking-widest ${TEXT_SECONDARY}`}>Visual Ref</label>
              <div className={`aspect-square w-full border border-dashed border-[#2D2A26]/30 bg-[#F9F7F2] p-2 flex items-center justify-center hover:border-[#C05621] cursor-pointer relative`}>
                <input type="file" accept="image/*" className="absolute inset-0 opacity-0 cursor-pointer" onChange={handleImageUpload} />
                {values.imageUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={values.imageUrl} alt="Preview" className="h-full w-full object-cover" />
                ) : (
                  <span className={`text-[10px] ${TEXT_SECONDARY} text-center`}>Click to Upload<br />Image</span>
                )}
              </div>
              <input
                placeholder="Or paste URL..."
                className={`w-full rounded-none border ${BORDER_STRUCTURAL} bg-white px-2 py-1 text-xs`}
                value={values.imageUrl} onChange={e => setValues(s => ({ ...s, imageUrl: e.target.value }))}
              />
            </div>

            {/* Right: Data */}
            <div className="space-y-6">
              <section className="space-y-4">
                <h4 className={`border-b ${BORDER_STRUCTURAL} pb-1 text-[10px] font-bold uppercase tracking-widest ${TEXT_ACCENT}`}>Core Info</h4>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="col-span-2">
                    <label className={`block text-[10px] font-bold uppercase tracking-widest ${TEXT_SECONDARY} mb-1`}>Product Title</label>
                    <input
                      ref={firstInputRef}
                      className={`w-full rounded-none border ${BORDER_STRUCTURAL} bg-white px-3 py-2 text-sm focus:border-[#C05621] focus:outline-none`}
                      value={values.title} onChange={e => setValues(s => ({ ...s, title: e.target.value }))}
                    />
                  </div>
                  <div>
                    <label className={`block text-[10px] font-bold uppercase tracking-widest ${TEXT_SECONDARY} mb-1`}>Category</label>
                    <select
                      className={`w-full appearance-none rounded-none border ${BORDER_STRUCTURAL} bg-white px-3 py-2 text-sm focus:border-[#C05621] focus:outline-none`}
                      value={values.category} onChange={e => setValues(s => ({ ...s, category: e.target.value }))}
                    >
                      <option value="">Uncategorized</option>
                      {categories.map((c) => <option key={c.id} value={c.name}>{c.name}</option>)}
                    </select>
                    <div className="mt-1 flex gap-1">
                      <input placeholder="New Category..." className={`flex-1 rounded-none border ${BORDER_STRUCTURAL} px-2 py-1 text-xs`} value={newCategoryName} onChange={e => setNewCategoryName(e.target.value)} />
                      <button type="button" onClick={handleAddCategory} className="bg-[#2D2A26] text-white px-2 py-1 text-[10px] uppercase">Add</button>
                    </div>
                  </div>
                  <div>
                    <label className={`block text-[10px] font-bold uppercase tracking-widest ${TEXT_SECONDARY} mb-1`}>Status</label>
                    <select
                      className={`w-full appearance-none rounded-none border ${BORDER_STRUCTURAL} bg-white px-3 py-2 text-sm focus:border-[#C05621] focus:outline-none`}
                      value={values.status} onChange={e => setValues(s => ({ ...s, status: e.target.value as PublishStatus }))}
                    >
                      {STATUS.map(st => <option key={st} value={st}>{st}</option>)}
                    </select>
                  </div>
                </div>
              </section>

              <section className="space-y-4">
                <h4 className={`border-b ${BORDER_STRUCTURAL} pb-1 text-[10px] font-bold uppercase tracking-widest ${TEXT_ACCENT}`}>Financials & Stock</h4>
                <div className="grid gap-4 sm:grid-cols-3">
                  <div>
                    <label className={`block text-[10px] font-bold uppercase tracking-widest ${TEXT_SECONDARY} mb-1`}>Price (UGX)</label>
                    <input type="number" className={`w-full rounded-none border ${BORDER_STRUCTURAL} bg-white px-3 py-2 text-sm font-mono focus:border-[#C05621] focus:outline-none`} value={values.price} onChange={e => setValues(s => ({ ...s, price: Number(e.target.value) }))} />
                  </div>
                  <div>
                    <label className={`block text-[10px] font-bold uppercase tracking-widest ${TEXT_SECONDARY} mb-1`}>Cost (UGX)</label>
                    <input type="number" className={`w-full rounded-none border ${BORDER_STRUCTURAL} bg-white px-3 py-2 text-sm font-mono focus:border-[#C05621] focus:outline-none`} value={values.cost} onChange={e => setValues(s => ({ ...s, cost: Number(e.target.value) }))} />
                  </div>
                  <div>
                    <label className={`block text-[10px] font-bold uppercase tracking-widest ${TEXT_SECONDARY} mb-1`}>SKU</label>
                    <input className={`w-full rounded-none border ${BORDER_STRUCTURAL} bg-white px-3 py-2 text-sm font-mono focus:border-[#C05621] focus:outline-none`} value={values.sku} onChange={e => setValues(s => ({ ...s, sku: e.target.value }))} />
                  </div>
                  <div>
                    <label className={`block text-[10px] font-bold uppercase tracking-widest ${TEXT_SECONDARY} mb-1`}>Stock Qty</label>
                    <input type="number" className={`w-full rounded-none border ${BORDER_STRUCTURAL} bg-white px-3 py-2 text-sm font-mono focus:border-[#C05621] focus:outline-none`} value={values.qty} onChange={e => setValues(s => ({ ...s, qty: Number(e.target.value) }))} />
                  </div>
                </div>
              </section>
            </div>
          </div>

          <div className={`flex justify-end gap-3 border-t ${BORDER_STRUCTURAL} pt-4`}>
            <button type="button" onClick={onClose} className={`px-4 py-2 text-xs font-bold uppercase tracking-widest ${TEXT_SECONDARY} hover:${TEXT_PRIMARY}`}>Cancel</button>
            <button type="submit" disabled={saving} className="bg-[#2D2A26] px-6 py-2 text-xs font-bold uppercase tracking-widest text-white hover:bg-[#3E3F29]">{saving ? "Saving..." : "Save Record"}</button>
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

function buildFormValues(initial?: AdminProductDTO): ProductFormValues {
  const first = initial?.variants[0];
  return {
    id: initial?.id,
    title: initial?.title ?? "",
    status: initial?.status ?? "Draft",
    category: initial?.category ?? "",
    tags: (initial?.tags ?? []).join(", "),
    price: first ? variantPrice(first, initial!) : initial?.price ?? 0,
    cost: first ? variantCost(first, initial!) : initial?.cost ?? 0,
    sku: first?.sku ?? "",
    track: first?.inventory.track ?? true,
    qty: first?.inventory.qty ?? 0,
    reorderPoint: first?.inventory.reorderPoint ?? 0,
    imageUrl: initial?.imageUrl ?? "",
    productDetails: initial?.productDetails ?? "",
    careMaterials: initial?.careMaterials ?? "",
    shippingInformation: initial?.shippingInformation ?? "",
    isFeatured: initial?.isFeatured ?? false,
  };
}

interface ThProps {
  children: React.ReactNode;
  k: SortKey;
  sort: SortState;
  setSort: React.Dispatch<React.SetStateAction<SortState>>;
}

const Th = React.memo(function Th({ children, k, sort, setSort }: ThProps) {
  const active = sort.key === k;
  return (
    <th className={`select-none border-b ${BORDER_STRUCTURAL} bg-[#F9F7F2] px-4 py-3 text-[10px] font-bold uppercase tracking-widest ${TEXT_SECONDARY}`}>
      <button type="button" className="inline-flex items-center gap-1 hover:text-[#2D2A26]" onClick={() => setSort((s) => ({ key: k, dir: active ? (s.dir === "asc" ? "desc" : "asc") : "asc" }))}>
        {children}
        <span className={`text-[9px] ${active ? "opacity-100" : "opacity-0"}`}>{active && (sort.dir === "asc" ? "▲" : "▼")}</span>
      </button>
    </th>
  );
});

const Td = React.memo(function Td({ children, className = "", align }: { children: React.ReactNode, className?: string, align?: "left" | "right" }) {
  return <td className={cx("px-4 py-4 align-middle", className, align === "right" ? "text-right" : "text-left")}>{children}</td>;
});