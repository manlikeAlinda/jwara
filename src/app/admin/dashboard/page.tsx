// src/app/admin/dashboard/page.tsx
"use client";

import * as React from "react";

/* -------------------------------------------------------------------------- */
/* DESIGN TOKENS                                                              */
/* -------------------------------------------------------------------------- */

const BG_MAIN = "bg-[#F9F7F2]"; // Raw Silk
const BG_PANEL = "bg-white"; 
const TEXT_PRIMARY = "text-[#2D2A26]"; // Deep Loam
const TEXT_SECONDARY = "text-[#5C5A55]"; // Weathered Stone
const TEXT_ACCENT = "text-[#C05621]"; // Terracotta
const BORDER_STRUCTURAL = "border-[#2D2A26]/10";

/* -------------------------------------------------------------------------- */
/* TYPES & HELPERS                                                            */
/* -------------------------------------------------------------------------- */

type PeriodType = "month" | "quarter";

type KPIKey =
  | "ordersTotal"
  | "ordersCompleted"
  | "ordersPending"
  | "income"
  | "expenses"
  | "debtors"
  | "Clients Served"
  | "Products Sold";

type KPI = {
  key: KPIKey;
  label: string;
  value: number;
  deltaPct: number; // vs previous period
  hint?: string;
  currency?: boolean;
};

type PLEntry = { label: string; income: number; expenses: number; net: number };

type DashboardResponse = {
  kpis: KPI[];
  rows: PLEntry[];
};

const UGX = (n: number) =>
  `UGX ${n.toLocaleString("en-UG", { maximumFractionDigits: 0 })}`;

function downloadCSV(filename: string, rows: PLEntry[]) {
  if (!rows.length) return;
  const header = ["Label", "Income", "Expenses", "Net"];
  const lines = rows.map((r) =>
    [r.label, r.income, r.expenses, r.net].join(",")
  );
  const blob = new Blob([header.join(",") + "\n" + lines.join("\n")], {
    type: "text/csv;charset=utf-8;",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

/* -------------------------------------------------------------------------- */
/* PAGE COMPONENT                                                             */
/* -------------------------------------------------------------------------- */

export default function AdminDashboardPage() {
  const [period, setPeriod] = React.useState<PeriodType>("month");
  const [when, setWhen] = React.useState<string>(
    new Date().toISOString().slice(0, 7)
  );

  const [data, setData] = React.useState<DashboardResponse | null>(null);
  const [loading, setLoading] = React.useState<boolean>(false);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    let cancelled = false;

    async function load() {
      setLoading(true);
      setError(null);
      try {
        const params = new URLSearchParams({ period, when });
        const res = await fetch(`/api/admin/dashboard?${params.toString()}`, {
          method: "GET",
          cache: "no-store",
        });
        
        // For UI Demo purposes, let's allow failure to fall back to UI testing
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        
        const json = (await res.json()) as DashboardResponse;
        if (!cancelled) setData(json);
      } catch (err) {
        console.error("Failed to load dashboard data", err);
        if (!cancelled) {
           // Fallback Mock Data for Visualization
           setData({
             kpis: [
               { key: "income", label: "Total Revenue", value: 12500000, deltaPct: 12.5, currency: true },
               { key: "ordersTotal", label: "Active Orders", value: 142, deltaPct: 8.2, currency: false },
               { key: "Clients Served", label: "New Clients", value: 28, deltaPct: -2.4, currency: false },
               { key: "expenses", label: "Op. Expenses", value: 4500000, deltaPct: 5.1, currency: true },
             ],
             rows: [
               { label: "Week 1", income: 3000000, expenses: 1000000, net: 2000000 },
               { label: "Week 2", income: 4500000, expenses: 1200000, net: 3300000 },
               { label: "Week 3", income: 2800000, expenses: 1500000, net: 1300000 },
               { label: "Week 4", income: 2200000, expenses: 800000, net: 1400000 },
             ]
           });
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    load();
    return () => { cancelled = true; };
  }, [period, when]);

  const rows = React.useMemo(() => data?.rows ?? [], [data]);

  const totals = React.useMemo(() => {
    const income = rows.reduce((s, r) => s + r.income, 0);
    const expenses = rows.reduce((s, r) => s + r.expenses, 0);
    return { income, expenses, net: income - expenses };
  }, [rows]);

  return (
    <main id="content" className={`min-h-screen ${BG_MAIN} ${TEXT_PRIMARY} pb-20`}>
      
      {/* HEADER: The Command Center */}
      <header className="sticky top-0 z-30 border-b border-[#2D2A26]/5 bg-[#F9F7F2]/90 backdrop-blur-md">
        <div className="mx-auto max-w-7xl px-6 py-8">
          <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
            <div>
              <p className={`mb-2 text-[10px] uppercase tracking-[0.25em] ${TEXT_ACCENT}`}>
                 System Overview
              </p>
              <h1 className="font-serif text-3xl font-medium tracking-tight md:text-4xl">
                Executive Ledger
              </h1>
            </div>

            {/* CONTROLS: Structural Inputs */}
            <div className="flex items-center gap-3">
              <div className="relative">
                <select
                  aria-label="Period"
                  className={`appearance-none rounded-none border ${BORDER_STRUCTURAL} bg-white pl-4 pr-10 py-2.5 text-xs font-bold uppercase tracking-wider text-[#2D2A26] focus:border-[#C05621] focus:outline-none focus:ring-1 focus:ring-[#C05621]`}
                  value={period}
                  onChange={(e) => setPeriod(e.target.value as PeriodType)}
                >
                  <option value="month">Monthly View</option>
                  <option value="quarter">Quarterly View</option>
                </select>
                <div className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2">
                  <svg width="10" height="6" viewBox="0 0 10 6" fill="none"><path d="M1 1L5 5L9 1" stroke="currentColor" strokeWidth="1.5"/></svg>
                </div>
              </div>

              <div className="relative">
                {period === "month" ? (
                  <input
                    aria-label="Month"
                    type="month"
                    className={`rounded-none border ${BORDER_STRUCTURAL} bg-white px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-[#2D2A26] focus:border-[#C05621] focus:outline-none focus:ring-1 focus:ring-[#C05621]`}
                    value={when}
                    onChange={(e) => setWhen(e.target.value)}
                  />
                ) : (
                  <QuarterPicker value={when} onChange={setWhen} />
                )}
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* KPIS: The Data Tiles */}
      <section className="mx-auto mt-8 max-w-7xl px-6">
        {error && (
          <div className="mb-6 border-l-2 border-red-500 bg-red-50 p-4 text-sm text-red-800">
            {error}
          </div>
        )}
        
        <ul className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {loading && !data
            ? Array.from({ length: 4 }).map((_, i) => (
                <li key={`skeleton-${i}`} className="h-40 animate-pulse bg-[#EAE5D8]" />
              ))
            : data?.kpis.map((k) => (
                <li key={k.key}>
                  <KPICard kpi={k} />
                </li>
              ))}
        </ul>
      </section>

      {/* P&L TABLE: The Ledger */}
      <section className="mx-auto mt-12 max-w-7xl px-6">
        <div className={`relative overflow-hidden border ${BORDER_STRUCTURAL} ${BG_PANEL}`}>
          
          {/* Table Header Panel */}
          <div className="flex flex-col gap-4 border-b border-[#2D2A26]/10 p-6 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="font-serif text-xl font-bold text-[#2D2A26]">
                Financial Statement
              </h2>
              <p className={`mt-1 text-xs ${TEXT_SECONDARY}`}>
                Profit & Loss Analysis for {when}
              </p>
            </div>

            <div className="flex items-center gap-3">
               <ActionButton onClick={() => window.print()} label="Print Record" icon="print" />
               <ActionButton onClick={() => downloadCSV(`pl-${period}-${when}.csv`, rows)} label="Export CSV" icon="download" primary disabled={!rows.length} />
            </div>
          </div>

          {/* The Table */}
          <div className="p-0">
            {loading && !rows.length ? (
              <div className="h-64 animate-pulse bg-[#F9F7F2]" />
            ) : (
              <PLTable rows={rows} totals={totals} />
            )}
          </div>
        </div>
      </section>
    </main>
  );
}

/* -------------------------------------------------------------------------- */
/* SUB-COMPONENTS                                                             */
/* -------------------------------------------------------------------------- */

interface ActionButtonProps {
    onClick: () => void;
    label: string;
    icon?: "print" | "download";
    primary?: boolean;
    disabled?: boolean;
}

function ActionButton({ onClick, label, icon, primary, disabled }: ActionButtonProps) {
    return (
        <button
            onClick={onClick}
            disabled={disabled}
            className={`
                group flex items-center gap-2 px-4 py-2 text-[10px] font-bold uppercase tracking-widest transition-all
                disabled:opacity-50 disabled:cursor-not-allowed
                ${primary 
                    ? "bg-[#2D2A26] text-white hover:bg-[#3E3F29]" 
                    : "border border-[#2D2A26]/10 bg-white text-[#2D2A26] hover:border-[#2D2A26]/30"}
            `}
        >
            <span>{label}</span>
            {icon === "download" && (
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="transition-transform group-hover:translate-y-0.5"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
            )}
            {icon === "print" && (
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/></svg>
            )}
        </button>
    )
}

function KPICard({ kpi }: { kpi: KPI }) {
  const positive = kpi.deltaPct >= 0;
  const valueTxt = kpi.currency ? UGX(kpi.value) : kpi.value.toLocaleString();

  return (
    <article
      className="group relative flex h-full flex-col justify-between overflow-hidden border border-[#2D2A26]/10 bg-white p-6 transition-all hover:border-[#C05621]/30 hover:shadow-lg"
    >
      {/* Geometric Background Pattern (Motif) */}
      <div className="absolute inset-0 pointer-events-none z-0" style={{ backgroundImage: 'radial-gradient(#2D2A26 0.5px, transparent 0.5px)', backgroundSize: '16px 16px', opacity: 0.05 }} />

      <div className="relative z-10 flex items-start justify-between">
        <h3 className={`text-xs font-bold uppercase tracking-widest ${TEXT_SECONDARY}`}>
          {kpi.label}
        </h3>
        
        {/* Delta Badge: Textile Tag Style */}
        <span
          className={`flex items-center gap-1 border px-1.5 py-0.5 text-[10px] font-bold tabular-nums
            ${positive 
                ? "border-green-200 bg-green-50 text-green-800" 
                : "border-red-200 bg-red-50 text-red-800"
            }`}
        >
          {positive ? "↑" : "↓"} {Math.abs(kpi.deltaPct).toFixed(1)}%
        </span>
      </div>

      <div className="relative z-10 mt-6">
        <p className={`font-serif text-3xl font-medium tracking-tight ${TEXT_PRIMARY}`}>
          {valueTxt}
        </p>
        
        {/* Progress Bar: The "Stitch" */}
        <div className="mt-4 flex items-center gap-1">
            {/* Track */}
            <div className="h-[2px] w-full bg-[#EAE5D8] overflow-hidden flex gap-0.5">
                {/* Fill (Dashed Stitch Effect) */}
                <div 
                    className="h-full bg-[#BCA88D]" 
                    style={{ width: `${Math.min(100, Math.abs(kpi.deltaPct) * 5)}%` }}
                />
            </div>
        </div>
      </div>
    </article>
  );
}

function PLTable({ rows, totals }: { rows: PLEntry[]; totals: { income: number; expenses: number; net: number }; }) {
  return (
    <div className="w-full overflow-x-auto">
      <table className="w-full text-sm">
        <thead className="bg-[#F9F7F2]">
          <tr className="border-b border-[#2D2A26]/10 text-left">
            <Th>Period</Th>
            <Th align="right">Income</Th>
            <Th align="right">Expenses</Th>
            <Th align="right">Net Profit</Th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[#2D2A26]/5 font-mono text-xs text-[#2D2A26]">
          {rows.map((r) => (
            <tr key={r.label} className="group hover:bg-[#F9F7F2]/50 transition-colors">
              <Td className="font-sans font-medium">{r.label}</Td>
              <Td align="right">{UGX(r.income)}</Td>
              <Td align="right" className="text-[#5C5A55]">{UGX(r.expenses)}</Td>
              <Td align="right" className={r.net >= 0 ? "text-emerald-700 font-bold" : "text-red-700 font-bold"}>
                {UGX(r.net)}
              </Td>
            </tr>
          ))}
        </tbody>
        <tfoot className="bg-[#F9F7F2] font-mono text-xs font-bold">
          <tr className="border-t border-[#2D2A26]">
            <Td className="font-sans uppercase tracking-widest">Total</Td>
            <Td align="right">{UGX(totals.income)}</Td>
            <Td align="right">{UGX(totals.expenses)}</Td>
            <Td align="right" className={totals.net >= 0 ? "text-emerald-700" : "text-red-700"}>
              {UGX(totals.net)}
            </Td>
          </tr>
        </tfoot>
      </table>
    </div>
  );
}

function Th({ children, align = "left" }: { children: React.ReactNode; align?: "left" | "right" }) {
  return (
    <th className={`px-6 py-4 text-[10px] font-bold uppercase tracking-widest text-[#5C5A55] text-${align}`}>
      {children}
    </th>
  );
}

function Td({ children, className = "", align = "left" }: { children: React.ReactNode; className?: string; align?: "left" | "right" }) {
  return <td className={`px-6 py-4 align-middle text-${align} ${className}`}>{children}</td>;
}

function QuarterPicker({ value, onChange }: { value: string; onChange: (v: string) => void; }) {
  const now = new Date();
  const defaultYear = now.getFullYear();
  const defaultQ = Math.floor(now.getMonth() / 3) + 1;

  const [yyyy, setYyyy] = React.useState(() => {
    const maybeYear = Number(value.split("-Q")[0]);
    return Number.isFinite(maybeYear) && maybeYear > 0 ? maybeYear : defaultYear;
  });
  const [q, setQ] = React.useState<number>(() => {
    const maybeQ = Number(value.split("-Q")[1]);
    return Number.isFinite(maybeQ) && maybeQ >= 1 && maybeQ <= 4 ? maybeQ : defaultQ;
  });

  React.useEffect(() => {
    onChange(`${yyyy}-Q${q}`);
  }, [yyyy, q, onChange]);

  return (
    <div className="flex items-center gap-2">
      <input
        aria-label="Year"
        type="number"
        className={`w-20 rounded-none border ${BORDER_STRUCTURAL} bg-white px-2 py-2.5 text-xs font-bold uppercase text-[#2D2A26] focus:border-[#C05621] focus:outline-none`}
        value={yyyy}
        onChange={(e) => setYyyy(Number(e.target.value))}
      />
      <select
        aria-label="Quarter"
        className={`rounded-none border ${BORDER_STRUCTURAL} bg-white px-2 py-2.5 text-xs font-bold uppercase text-[#2D2A26] focus:border-[#C05621] focus:outline-none`}
        value={q}
        onChange={(e) => setQ(Number(e.target.value))}
      >
        <option value={1}>Q1</option>
        <option value={2}>Q2</option>
        <option value={3}>Q3</option>
        <option value={4}>Q4</option>
      </select>
    </div>
  );
}