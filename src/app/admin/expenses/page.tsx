// src/app/admin/expenses/page.tsx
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
/* TYPES                                                                      */
/* -------------------------------------------------------------------------- */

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
   amount: number;
   qty: number;
   date: string; // YYYY-MM-DD
};

type SortDir = "asc" | "desc";
type SortKey = "name" | "category" | "amount" | "qty" | "total" | "date";
type SortState = { key: SortKey; dir: SortDir };

type AlertKind = "success" | "error" | "info";
type AlertState = { id: string; type: AlertKind; message: string };

/* -------------------------------------------------------------------------- */
/* CONSTANTS & UTILITIES                                                      */
/* -------------------------------------------------------------------------- */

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

const UGX = (n: number) =>
   `UGX ${Math.round(n).toLocaleString("en-UG", { maximumFractionDigits: 0 })}`;

function safeCsvCell(raw: string | number): string {
   const s = String(raw ?? "");
   const neutral = /^[=+\-@]/.test(s) ? `'${s}` : s;
   return `"${neutral.replaceAll(`"`, `""`)}"`;
}

function valueFor(expense: Expense, key: SortKey): number | string {
   switch (key) {
      case "total": return (expense.amount || 0) * (expense.qty || 0);
      case "amount": return expense.amount || 0;
      case "qty": return expense.qty || 0;
      case "name": return expense.name ?? "";
      case "category": return expense.category ?? "";
      case "date": return expense.date ?? "0000-00-00";
   }
}

function compareValues(a: number | string, b: number | string, dir: SortDir): number {
   const cmp = typeof a === "number" && typeof b === "number"
      ? a - b
      : String(a).localeCompare(String(b), undefined, { sensitivity: "base" });
   return dir === "asc" ? cmp : -cmp;
}

function sortExpenses(rows: Expense[], sort: SortState): Expense[] {
   return [...rows].sort((ra, rb) =>
      compareValues(valueFor(ra, sort.key), valueFor(rb, sort.key), sort.dir)
   );
}

/* -------------------------------------------------------------------------- */
/* MODAL SYSTEM                                                               */
/* -------------------------------------------------------------------------- */

type ModalProps = {
   open: boolean;
   onClose: () => void;
   children: React.ReactNode;
   className?: string;
   initialFocus?: () => HTMLElement | null;
   titleId?: string;
};

function Modal({ open, onClose, children, className = "w-[min(640px,92vw)]", initialFocus, titleId }: ModalProps) {
   const [mounted, setMounted] = React.useState(false);
   const panelRef = React.useRef<HTMLDivElement | null>(null);

   React.useEffect(() => setMounted(true), []);

   React.useEffect(() => {
      if (!open) return;
      const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
      window.addEventListener("keydown", onKey);
      return () => window.removeEventListener("keydown", onKey);
   }, [open, onClose]);

   React.useEffect(() => {
      if (open) {
         const target = (typeof initialFocus === "function" ? initialFocus() : null) ??
            panelRef.current?.querySelector<HTMLElement>("[data-autofocus]") ?? null;
         target?.focus();
      }
   }, [open]);

   if (!mounted || !open) return null;

   return createPortal(
      <div className="fixed inset-0 z-[9999] flex items-center justify-center" role="dialog" aria-modal="true" aria-labelledby={titleId}>
         {/* Backdrop */}
         <div className="absolute inset-0 bg-[#2D2A26]/60 backdrop-blur-sm" onClick={onClose} />
         {/* Panel */}
         <div ref={panelRef} className={`relative z-[10000] max-h-[90vh] overflow-y-auto border border-[#2D2A26]/10 bg-[#F9F7F2] shadow-2xl ${className}`}>
            {children}
         </div>
      </div>,
      document.body
   );
}

/* -------------------------------------------------------------------------- */
/* MAIN PAGE                                                                  */
/* -------------------------------------------------------------------------- */

export default function ExpensesPage() {
   // Data State
   const [rows, setRows] = React.useState<Expense[]>([]);
   const [loading, setLoading] = React.useState(true);
   const [loadError, setLoadError] = React.useState<string | null>(null);

   // Filters & Sort
   const [q, setQ] = React.useState("");
   const [catFilter, setCatFilter] = React.useState<string>("all");
   const [sort, setSort] = React.useState<SortState>({ key: "date", dir: "desc" });
   const [page, setPage] = React.useState(1);

   // Modals & Alerts
   const [editing, setEditing] = React.useState<Expense | null>(null);
   const [confirmDel, setConfirmDel] = React.useState<Expense | null>(null);
   const [openForm, setOpenForm] = React.useState(false);
   const [alert, setAlert] = React.useState<AlertState | null>(null);

   const notify = React.useCallback((message: string, type: AlertKind = "info") => {
      setAlert({ id: nanoid(), type, message });
   }, []);

   // Data Fetching
   const loadExpenses = React.useCallback(async () => {
      setLoading(true); setLoadError(null);
      try {
         const res = await fetch("/api/expenses", { cache: "no-store" });
         if (!res.ok) throw new Error(`Fetch failed: ${res.status}`);
         const json = await res.json();
         setRows(json.rows ?? []);
      } catch (err) {
         console.error(err);
         setLoadError("Unable to load expenses ledger.");
      } finally {
         setLoading(false);
      }
   }, []);

   React.useEffect(() => { loadExpenses(); }, [loadExpenses]);

   // Derived State
   const filtered = React.useMemo(() => {
      const qlc = q.trim().toLowerCase();
      return rows.filter((r) => {
         const hit = !qlc || r.name.toLowerCase().includes(qlc) || r.category.toLowerCase().includes(qlc);
         const catOk = catFilter === "all" || r.category === catFilter;
         return hit && catOk;
      });
   }, [rows, q, catFilter]);

   const sorted = React.useMemo(() => sortExpenses(filtered, sort), [filtered, sort]);
   const totalPages = Math.max(1, Math.ceil(sorted.length / PAGE_SIZE));
   const paged = React.useMemo(() => sorted.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE), [sorted, page]);
   const grandTotal = React.useMemo(() => rows.reduce((sum, r) => sum + r.amount * r.qty, 0), [rows]);

   React.useEffect(() => { if (page > totalPages) setPage(totalPages); }, [totalPages, page]);

   // Handlers
   const handleSave = async (input: Omit<Expense, "id"> & { id?: string }) => {
      try {
         const method = input.id ? "PUT" : "POST";
         const res = await fetch("/api/expenses", {
            method,
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(input),
         });
         if (!res.ok) throw new Error("Operation failed");
         await loadExpenses();
         notify(input.id ? "Expense updated." : "Expense logged.", "success");
         setOpenForm(false);
      } catch {
         notify("Failed to save record.", "error");
      }
   };

   const handleDelete = async (id: string) => {
      try {
         const res = await fetch(`/api/expenses?id=${encodeURIComponent(id)}`, { method: "DELETE" });
         if (!res.ok) throw new Error("Delete failed");
         await loadExpenses();
         notify("Record struck from ledger.", "success");
         setConfirmDel(null);
      } catch {
         notify("Failed to delete record.", "error");
      }
   };

   const exportCSV = React.useCallback((data: Expense[]) => {
      const header = ["Date", "Name", "Category", "Amount", "Qty", "Total"].map(safeCsvCell).join(",");
      const body = data.map((r) => [
         safeCsvCell(r.date),
         safeCsvCell(r.name),
         safeCsvCell(r.category),
         safeCsvCell(r.amount),
         safeCsvCell(r.qty),
         safeCsvCell(r.amount * r.qty),
      ].join(",")).join("\n");
      const blob = new Blob([[header, body].join("\n")], { type: "text/csv" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a"); a.href = url; a.download = "expenses.csv"; a.click();
   }, []);

   return (
      <main className={`min-h-screen ${BG_MAIN} ${TEXT_PRIMARY} pb-20`}>
         {/* Toast */}
         {alert && (
            <div className="fixed bottom-6 right-6 z-[11000] flex items-center gap-3 border border-[#2D2A26] bg-[#2D2A26] px-4 py-3 text-white shadow-xl">
               <span className="text-xs font-bold uppercase tracking-widest">{alert.message}</span>
               <button onClick={() => setAlert(null)} className="text-white/70 hover:text-white">✕</button>
            </div>
         )}

         {/* Header */}
         <header className="sticky top-0 z-30 border-b border-[#2D2A26]/5 bg-[#F9F7F2]/95 backdrop-blur-md">
            <div className="mx-auto max-w-7xl px-6 py-8">
               <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
                  <div>
                     <p className={`mb-2 text-[10px] uppercase tracking-[0.25em] ${TEXT_ACCENT}`}>Operations</p>
                     <h1 className="font-serif text-3xl font-medium tracking-tight md:text-4xl">Expense Ledger</h1>
                  </div>
                  <div className="flex items-center gap-3">
                     <button onClick={() => setOpenForm(true)} className="bg-[#2D2A26] px-4 py-2 text-[10px] font-bold uppercase tracking-widest text-white hover:bg-[#3E3F29]">Log Expense</button>
                  </div>
               </div>
            </div>
         </header>

         {/* Controls */}
         <section className="mx-auto mt-8 max-w-7xl px-6">
            <div className={`border ${BORDER_STRUCTURAL} ${BG_PANEL} p-6`}>
               <div className="grid gap-6 sm:grid-cols-[1.5fr_1fr_auto]">
                  <div>
                     <label className={`block text-[10px] font-bold uppercase tracking-widest ${TEXT_SECONDARY} mb-2`}>Search Ledger</label>
                     <input
                        className={`w-full rounded-none border ${BORDER_STRUCTURAL} bg-[#F9F7F2] px-3 py-2.5 text-sm focus:border-[#C05621] focus:outline-none`}
                        placeholder="Name or Category..."
                        value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }}
                     />
                  </div>
                  <div>
                     <label className={`block text-[10px] font-bold uppercase tracking-widest ${TEXT_SECONDARY} mb-2`}>Category Filter</label>
                     <select
                        className={`w-full appearance-none rounded-none border ${BORDER_STRUCTURAL} bg-white px-3 py-2.5 text-sm focus:border-[#C05621] focus:outline-none`}
                        value={catFilter} onChange={(e) => { setCatFilter(e.target.value); setPage(1); }}
                     >
                        <option value="all">All Categories</option>
                        {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                     </select>
                  </div>
                  <div className="flex items-end gap-2">
                     <button onClick={() => exportCSV(sorted)} className={`border ${BORDER_STRUCTURAL} bg-white px-4 py-2.5 text-[10px] font-bold uppercase tracking-widest hover:bg-[#F9F7F2]`}>Export CSV</button>
                  </div>
               </div>
            </div>
         </section>

         {/* Table */}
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
                           <Th sort={sort} setSort={setSort} k="date">Date</Th>
                           <Th sort={sort} setSort={setSort} k="name">Description</Th>
                           <Th sort={sort} setSort={setSort} k="category">Category</Th>
                           <Th sort={sort} setSort={setSort} k="amount">Unit Cost</Th>
                           <Th sort={sort} setSort={setSort} k="qty">Qty</Th>
                           <Th sort={sort} setSort={setSort} k="total">Total</Th>
                           <th className={`border-b ${BORDER_STRUCTURAL} bg-[#F9F7F2]`} />
                        </tr>
                     </thead>
                     <tbody className={`divide-y divide-[#2D2A26]/5 ${TEXT_PRIMARY}`}>
                        {paged.map((r) => (
                           <tr key={r.id} className="group hover:bg-[#F9F7F2]">
                              <Td className={`font-mono text-xs ${TEXT_SECONDARY}`}>{r.date}</Td>
                              <Td className="font-medium font-serif">{r.name}</Td>
                              <Td>
                                 <span className={`inline-block border border-[#2D2A26]/20 bg-white px-2 py-1 text-[9px] font-bold uppercase tracking-widest text-[#2D2A26]`}>
                                    {r.category}
                                 </span>
                              </Td>
                              <Td className="font-mono">{UGX(r.amount)}</Td>
                              <Td className="font-mono">{r.qty}</Td>
                              <Td className="font-mono font-bold">{UGX(r.amount * r.qty)}</Td>
                              <Td align="right">
                                 <div className="flex justify-end gap-2 opacity-0 transition-opacity group-hover:opacity-100">
                                    <button onClick={() => { setEditing(r); setOpenForm(true); }} className={`p-2 hover:${TEXT_ACCENT}`} title="Edit">✎</button>
                                    <button onClick={() => setConfirmDel(r)} className="p-2 hover:text-red-700" title="Delete">🗑</button>
                                 </div>
                              </Td>
                           </tr>
                        ))}
                        {paged.length === 0 && !loading && (
                           <tr><td colSpan={7} className={`p-12 text-center text-sm ${TEXT_SECONDARY}`}>No records found.</td></tr>
                        )}
                     </tbody>
                     <tfoot>
                        <tr className={`border-t ${BORDER_STRUCTURAL} bg-[#F9F7F2]`}>
                           <Td colSpan={5} className={`text-right font-bold uppercase text-xs tracking-widest ${TEXT_SECONDARY}`}>Ledger Total</Td>
                           <Td className="font-mono font-bold">{UGX(grandTotal)}</Td>
                           <Td />
                        </tr>
                     </tfoot>
                  </table>
               </div>
               {/* Pagination */}
               <div className={`flex items-center justify-between border-t ${BORDER_STRUCTURAL} bg-[#F9F7F2] px-6 py-4`}>
                  <span className={`text-[10px] uppercase tracking-widest ${TEXT_SECONDARY}`}>Page {page} of {totalPages}</span>
                  <div className="flex gap-2">
                     <button disabled={page === 1} onClick={() => setPage(p => p - 1)} className={`border ${BORDER_STRUCTURAL} bg-white px-3 py-1 text-[10px] font-bold uppercase tracking-widest disabled:opacity-50`}>Prev</button>
                     <button disabled={page === totalPages} onClick={() => setPage(p => p + 1)} className={`border ${BORDER_STRUCTURAL} bg-white px-3 py-1 text-[10px] font-bold uppercase tracking-widest disabled:opacity-50`}>Next</button>
                  </div>
               </div>
            </div>
         </section>

         {/* Report Section */}
         <section className="mx-auto mt-12 max-w-7xl px-6">
            <ReportCard rows={rows} />
         </section>

         {/* Modals */}
         <ExpenseFormModal
            open={openForm}
            initial={editing ?? undefined}
            onClose={() => { setOpenForm(false); setEditing(null); }}
            onSubmit={handleSave}
         />

         <ConfirmModal
            open={!!confirmDel}
            title="Strike Record"
            message={`Permanently remove "${confirmDel?.name}" from the ledger?`}
            onCancel={() => setConfirmDel(null)}
            onConfirm={() => confirmDel && handleDelete(confirmDel.id)}
         />

      </main>
   );
}

/* -------------------------------------------------------------------------- */
/* COMPONENTS                                                                 */
/* -------------------------------------------------------------------------- */

function ReportCard({ rows }: { rows: Expense[] }) {
   const today = new Date();
   const [from, setFrom] = React.useState(new Date(today.getFullYear(), today.getMonth(), 1).toISOString().slice(0, 10));
   const [to, setTo] = React.useState(today.toISOString().slice(0, 10));
   const [cat, setCat] = React.useState<string>("all");

   const scoped = React.useMemo(() => rows.filter(r => r.date >= from && r.date <= to && (cat === "all" || r.category === cat)), [rows, from, to, cat]);
   const total = React.useMemo(() => scoped.reduce((sum, r) => sum + r.amount * r.qty, 0), [scoped]);

   const byCat = React.useMemo(() => Object.entries(scoped.reduce<Record<string, number>>((acc, r) => {
      acc[r.category] = (acc[r.category] ?? 0) + r.amount * r.qty;
      return acc;
   }, {})).sort((a, b) => b[1] - a[1]), [scoped]);

   return (
      <div className={`border ${BORDER_STRUCTURAL} ${BG_PANEL} p-8`}>
         <div className="mb-6 border-b border-[#2D2A26]/10 pb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
               <h2 className={`font-serif text-xl font-bold ${TEXT_PRIMARY}`}>Financial Statement</h2>
               <p className={`text-sm ${TEXT_SECONDARY}`}>Periodic analysis of operational spend.</p>
            </div>
            <div className="flex gap-4">
               <div>
                  <label className={`block text-[10px] font-bold uppercase tracking-widest ${TEXT_SECONDARY} mb-1`}>From</label>
                  <input type="date" className={`w-32 rounded-none border ${BORDER_STRUCTURAL} bg-[#F9F7F2] px-2 py-1 text-xs uppercase`} value={from} onChange={e => setFrom(e.target.value)} />
               </div>
               <div>
                  <label className={`block text-[10px] font-bold uppercase tracking-widest ${TEXT_SECONDARY} mb-1`}>To</label>
                  <input type="date" className={`w-32 rounded-none border ${BORDER_STRUCTURAL} bg-[#F9F7F2] px-2 py-1 text-xs uppercase`} value={to} onChange={e => setTo(e.target.value)} />
               </div>
               <div>
                  <label className={`block text-[10px] font-bold uppercase tracking-widest ${TEXT_SECONDARY} mb-1`}>Category</label>
                  <select
                     className={`w-32 rounded-none border ${BORDER_STRUCTURAL} bg-[#F9F7F2] px-2 py-1 text-xs uppercase focus:outline-none`}
                     value={cat}
                     onChange={e => setCat(e.target.value)}
                  >
                     <option value="all">All</option>
                     {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
               </div>
            </div>
         </div>

         <div className="grid gap-8 md:grid-cols-3">
            {/* Summary Box */}
            <div className={`bg-[#F9F7F2] p-6 border ${BORDER_STRUCTURAL}`}>
               <p className={`text-[10px] font-bold uppercase tracking-widest ${TEXT_SECONDARY} mb-2`}>Period Total</p>
               <p className={`font-mono text-2xl font-bold ${TEXT_PRIMARY}`}>{UGX(total)}</p>
               <p className={`text-xs ${TEXT_SECONDARY} mt-2`}>{scoped.length} transactions</p>
            </div>

            {/* Breakdown */}
            <div className="md:col-span-2">
               <p className={`text-[10px] font-bold uppercase tracking-widest ${TEXT_SECONDARY} mb-4`}>Category Breakdown</p>
               {byCat.length === 0 ? (
                  <p className={`text-sm italic ${TEXT_SECONDARY}`}>No activity in this period.</p>
               ) : (
                  <div className="space-y-3">
                     {byCat.map(([k, v]) => (
                        <div key={k} className="flex items-center justify-between border-b border-dashed border-[#2D2A26]/10 pb-1">
                           <span className={`text-sm font-medium ${TEXT_PRIMARY}`}>{k}</span>
                           <span className="font-mono text-sm">{UGX(v)}</span>
                        </div>
                     ))}
                  </div>
               )}
            </div>
         </div>
      </div>
   );
}

interface ExpenseFormModalProps {
   open: boolean;
   initial?: Expense;
   onClose: () => void;
   onSubmit: (data: Omit<Expense, "id"> & { id?: string }) => Promise<void>;
}

function ExpenseFormModal({ open, initial, onClose, onSubmit }: ExpenseFormModalProps) {
   const [values, setValues] = React.useState<Partial<Expense>>({
      name: "", category: "Operations", amount: 0, qty: 1, date: new Date().toISOString().slice(0, 10)
   });

   React.useEffect(() => {
      if (open) setValues({
         name: initial?.name ?? "",
         category: initial?.category ?? "Operations",
         amount: initial?.amount ?? 0,
         qty: initial?.qty ?? 1,
         date: initial?.date ?? new Date().toISOString().slice(0, 10)
      });
   }, [open, initial]);

   const handleSubmit = (e: React.FormEvent) => {
      e.preventDefault();
      // We can safely cast here because the form ensures values are present before submission if valid
      onSubmit({
         name: values.name || "",
         category: (values.category || "Operations") as ExpenseCategory,
         amount: values.amount || 0,
         qty: values.qty || 1,
         date: values.date || new Date().toISOString().slice(0, 10),
         id: initial?.id
      });
   };

   return (
      <Modal open={open} onClose={onClose} titleId="form-modal" initialFocus={() => document.getElementById("exp-name")}>
         <div className="flex items-center justify-between border-b border-[#2D2A26]/10 bg-white px-6 py-4">
            <h3 className={`font-serif text-xl font-bold ${TEXT_PRIMARY}`}>{initial ? "Edit Entry" : "Log Expense"}</h3>
            <button onClick={onClose} className="text-xl hover:text-[#C05621]">✕</button>
         </div>
         <form onSubmit={handleSubmit} className="p-6 space-y-6">
            <div className="space-y-4">
               <div className="grid gap-4 sm:grid-cols-2">
                  <div className="col-span-2">
                     <label className={`block text-[10px] font-bold uppercase tracking-widest ${TEXT_SECONDARY} mb-1`}>Description</label>
                     <input id="exp-name" required className={`w-full rounded-none border ${BORDER_STRUCTURAL} bg-white px-3 py-2 text-sm focus:border-[#C05621] focus:outline-none`} value={values.name} onChange={e => setValues(s => ({ ...s, name: e.target.value }))} />
                  </div>
                  <div>
                     <label className={`block text-[10px] font-bold uppercase tracking-widest ${TEXT_SECONDARY} mb-1`}>Category</label>
                     <select className={`w-full rounded-none border ${BORDER_STRUCTURAL} bg-white px-3 py-2 text-sm focus:border-[#C05621] focus:outline-none`} value={values.category} onChange={e => setValues(s => ({ ...s, category: e.target.value as ExpenseCategory }))}>
                        {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                     </select>
                  </div>
                  <div>
                     <label className={`block text-[10px] font-bold uppercase tracking-widest ${TEXT_SECONDARY} mb-1`}>Date</label>
                     <input type="date" required className={`w-full rounded-none border ${BORDER_STRUCTURAL} bg-white px-3 py-2 text-sm focus:border-[#C05621] focus:outline-none`} value={values.date} onChange={e => setValues(s => ({ ...s, date: e.target.value }))} />
                  </div>
                  <div>
                     <label className={`block text-[10px] font-bold uppercase tracking-widest ${TEXT_SECONDARY} mb-1`}>Unit Cost (UGX)</label>
                     <input type="number" min="0" required className={`w-full rounded-none border ${BORDER_STRUCTURAL} bg-white px-3 py-2 text-sm font-mono focus:border-[#C05621] focus:outline-none`} value={values.amount} onChange={e => setValues(s => ({ ...s, amount: Number(e.target.value) }))} />
                  </div>
                  <div>
                     <label className={`block text-[10px] font-bold uppercase tracking-widest ${TEXT_SECONDARY} mb-1`}>Quantity</label>
                     <input type="number" min="1" required className={`w-full rounded-none border ${BORDER_STRUCTURAL} bg-white px-3 py-2 text-sm font-mono focus:border-[#C05621] focus:outline-none`} value={values.qty} onChange={e => setValues(s => ({ ...s, qty: Number(e.target.value) }))} />
                  </div>
               </div>
               <div className={`bg-[#F9F7F2] p-4 text-right border ${BORDER_STRUCTURAL}`}>
                  <span className={`text-[10px] font-bold uppercase tracking-widest ${TEXT_SECONDARY} mr-4`}>Total Value</span>
                  <span className={`font-mono text-lg font-bold ${TEXT_PRIMARY}`}>{UGX((values.amount || 0) * (values.qty || 1))}</span>
               </div>
            </div>
            <div className="flex justify-end gap-3">
               <button type="button" onClick={onClose} className={`px-4 py-2 text-xs font-bold uppercase tracking-widest ${TEXT_SECONDARY} hover:${TEXT_PRIMARY}`}>Cancel</button>
               <button type="submit" className="bg-[#2D2A26] px-6 py-2 text-xs font-bold uppercase tracking-widest text-white hover:bg-[#3E3F29]">{initial ? "Save Changes" : "Log Entry"}</button>
            </div>
         </form>
      </Modal>
   );
}

function ConfirmModal({ open, title, message, onCancel, onConfirm }: { open: boolean, title: string, message: string, onCancel: () => void, onConfirm: () => void }) {
   return (
      <Modal open={open} onClose={onCancel} className="w-[min(480px,90vw)]">
         <div className="bg-white p-8 text-center">
            <h3 className={`font-serif text-xl font-bold ${TEXT_PRIMARY} mb-2`}>{title}</h3>
            <p className={`text-sm ${TEXT_SECONDARY} mb-6`}>{message}</p>
            <div className="flex justify-center gap-4">
               <button onClick={onCancel} className={`px-6 py-2 border ${BORDER_STRUCTURAL} text-xs font-bold uppercase tracking-widest ${TEXT_PRIMARY} hover:bg-[#F9F7F2]`}>Cancel</button>
               <button onClick={onConfirm} className="px-6 py-2 bg-[#C05621] text-white text-xs font-bold uppercase tracking-widest hover:bg-[#A04518]">Confirm</button>
            </div>
         </div>
      </Modal>
   );
}

const Th = React.memo(function Th({ children, k, sort, setSort }: { children: React.ReactNode, k: SortKey, sort: SortState, setSort: React.Dispatch<React.SetStateAction<SortState>> }) {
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

interface TdProps {
   children?: React.ReactNode;
   className?: string;
   align?: "left" | "right";
   colSpan?: number;
}

const Td = React.memo(function Td({ children, className = "", align, colSpan }: TdProps) {
   return <td colSpan={colSpan} className={`px-4 py-4 align-middle ${align === "right" ? "text-right" : "text-left"} ${className}`}>{children}</td>;
});