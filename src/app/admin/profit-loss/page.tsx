"use client";

import * as React from "react";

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

type Row = {
  id: string;
  name: string;
  category: string;
  amount: number; // unit price/cost
  qty: number;
  date: string;   // YYYY-MM-DD
};

type MonthlyRow = {
  month: string; // YYYY-MM
  revenue: number;
  cogs: number;
  grossProfit: number;
  opex: number;
  operatingIncome: number;
  netProfit: number;
};

// Currency Formatter
const UGX = (n: number) =>
  `UGX ${n.toLocaleString("en-UG", { maximumFractionDigits: 0 })}`;

// COGS Categories (Cost of Goods Sold)
const COGS_CATEGORIES = new Set<string>([
  "Shipping",
  "Packaging",
  "Materials",
  "Merchant Fees",
  "Production",
  "Inventory"
]);

/* -------------------------------------------------------------------------- */
/* MOCK DATA (Replace with API calls)                                         */
/* -------------------------------------------------------------------------- */

const SEED_INCOMES: Row[] = [
  { id: "i1", name: "Classic Tee",     category: "Online",    amount: 35_000, qty: 24, date: "2025-02-01" },
  { id: "i2", name: "Bulk order #17",  category: "Wholesale", amount: 28_000, qty: 80, date: "2025-02-02" },
  { id: "i3", name: "Alteration",      category: "Services",  amount: 15_000, qty: 6,  date: "2025-02-04" },
  { id: "i4", name: "Walk-in POS",     category: "In-Store",  amount: 40_000, qty: 12, date: "2025-02-05" },
  { id: "i5", name: "Safari Jacket",   category: "Online",    amount: 120_000, qty: 5, date: "2025-02-10" },
  { id: "i6", name: "Linen Shirt",     category: "Online",    amount: 60_000, qty: 15, date: "2025-01-15" }, // Prev Month
];

const SEED_EXPENSES: Row[] = [
  { id: "e1", name: "Courier fees",  category: "Shipping",  amount: 18_000,  qty: 12,  date: "2025-02-01" },
  { id: "e2", name: "Poly mailers",  category: "Packaging", amount: 600,     qty: 500, date: "2025-02-03" },
  { id: "e3", name: "Instagram ads", category: "Marketing", amount: 450_000, qty: 1,   date: "2025-02-04" },
  { id: "e4", name: "Electricity",   category: "Utilities", amount: 320_000, qty: 1,   date: "2025-02-05" },
  { id: "e5", name: "Fabric Roll",   category: "Materials", amount: 150_000, qty: 4,   date: "2025-02-06" },
  { id: "e6", name: "Shop Rent",     category: "Operations", amount: 1200000, qty: 1,  date: "2025-01-01" }, // Prev Month
];

/* -------------------------------------------------------------------------- */
/* PURE HELPERS                                                               */
/* -------------------------------------------------------------------------- */

const iso = (d: Date) => d.toISOString().slice(0, 10);
const monthKey = (isoDate: string) => isoDate.slice(0, 7); // YYYY-MM

const startOfMonth = (d = new Date()) => new Date(d.getFullYear(), d.getMonth(), 1);
const endOfPrevMonth = (d = new Date()) => new Date(d.getFullYear(), d.getMonth(), 0);
const startOfPrevMonth = (d = new Date()) => new Date(d.getFullYear(), d.getMonth() - 1, 1);
const startOfYear = (d = new Date()) => new Date(d.getFullYear(), 0, 1);

const within = (date: string, from: string, to: string) => date >= from && date <= to;

const sum = (rows: Array<{ amount: number; qty: number }>) =>
  rows.reduce((s, r) => s + (Number(r.amount) || 0) * (Number(r.qty) || 0), 0);

const pctText = (numerator: number, denominator: number) => {
  if (!denominator) return "—";
  const v = (numerator / denominator) * 100;
  return `${v.toFixed(1)}%`;
};

function groupByCategory<T extends { category: string }>(rows: T[]) {
  return rows.reduce<Record<string, T[]>>((acc, r) => {
    (acc[r.category] ||= []).push(r);
    return acc;
  }, {});
}

const csvField = (v: unknown) => {
  const s = String(v ?? "");
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

function downloadCSV(filename: string, rows: (string | number)[][]) {
  const csv = rows.map((r) => r.map(csvField).join(",")).join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a"); a.href = url; a.download = filename; a.click();
  URL.revokeObjectURL(url);
}

/* -------------------------------------------------------------------------- */
/* PAGE COMPONENT                                                             */
/* -------------------------------------------------------------------------- */

export default function ProfitAndLossPage() {
  // State
  const now = React.useMemo(() => new Date(), []);
  const [from, setFrom] = React.useState(iso(startOfMonth(now)));
  const [to, setTo] = React.useState(iso(now));
  const [showMonthly, setShowMonthly] = React.useState(false);

  // Replace with SWR/React Query in production
  const incomes = SEED_INCOMES;
  const expenses = SEED_EXPENSES;

  /* Scoped Data */
  const scopedIncomes = React.useMemo(() => incomes.filter((r) => within(r.date, from, to)), [incomes, from, to]);
  const scopedExpenses = React.useMemo(() => expenses.filter((r) => within(r.date, from, to)), [expenses, from, to]);

  /* P&L Calculations */
  const revenue = React.useMemo(() => sum(scopedIncomes), [scopedIncomes]);

  const { cogs, opex, cogsByCat, opexByCat } = React.useMemo(() => {
    const cogsRows = scopedExpenses.filter((e) => COGS_CATEGORIES.has(e.category));
    const opexRows = scopedExpenses.filter((e) => !COGS_CATEGORIES.has(e.category));
    return {
      cogs: sum(cogsRows),
      opex: sum(opexRows),
      cogsByCat: groupByCategory(cogsRows),
      opexByCat: groupByCategory(opexRows),
    };
  }, [scopedExpenses]);

  const grossProfit = revenue - cogs;
  const operatingIncome = grossProfit - opex;
  const otherIncome = 0; // Placeholder
  const otherExpense = 0; // Placeholder
  const netProfit = operatingIncome + otherIncome - otherExpense;

  /* Monthly Calculations */
  const monthly: MonthlyRow[] = React.useMemo(() => {
    const monthSet = new Set<string>();
    for (const r of scopedIncomes) monthSet.add(monthKey(r.date));
    for (const r of scopedExpenses) monthSet.add(monthKey(r.date));
    const months = Array.from(monthSet).sort();

    return months.map((m) => {
      const rev = sum(scopedIncomes.filter((r) => monthKey(r.date) === m));
      const cgs = sum(scopedExpenses.filter((r) => monthKey(r.date) === m && COGS_CATEGORIES.has(r.category)));
      const opx = sum(scopedExpenses.filter((r) => monthKey(r.date) === m && !COGS_CATEGORIES.has(r.category)));
      const gp = rev - cgs;
      const op = gp - opx;
      const np = op + otherIncome - otherExpense;
      return { month: m, revenue: rev, cogs: cgs, grossProfit: gp, opex: opx, operatingIncome: op, netProfit: np };
    });
  }, [scopedIncomes, scopedExpenses, otherIncome, otherExpense]);

  /* Actions */
  const setThisMonth = () => { const d = new Date(); setFrom(iso(startOfMonth(d))); setTo(iso(d)); };
  const setLastMonth = () => { const d = new Date(); setFrom(iso(startOfPrevMonth(d))); setTo(iso(endOfPrevMonth(d))); };
  const setYTD = () => { const d = new Date(); setFrom(iso(startOfYear(d))); setTo(iso(d)); };

  const onExportCSV = React.useCallback(() => {
    const lines: (string | number)[][] = [
      ["Line Item", "Amount (UGX)", "% of Revenue"],
      ["Revenue", revenue, pctText(revenue, revenue)],
      ["COGS", cogs, pctText(cogs, revenue)],
      ["Gross Profit", grossProfit, pctText(grossProfit, revenue)],
      ["Operating Expenses", opex, pctText(opex, revenue)],
      ["Operating Income", operatingIncome, pctText(operatingIncome, revenue)],
      ["Net Profit", netProfit, pctText(netProfit, revenue)],
      [],
      ["Breakdown: COGS"],
      ...Object.entries(cogsByCat).sort(([a], [b]) => a.localeCompare(b)).map(([k, rows]) => [k, sum(rows), pctText(sum(rows), revenue)]),
      [],
      ["Breakdown: Operating Expenses"],
      ...Object.entries(opexByCat).sort(([a], [b]) => a.localeCompare(b)).map(([k, rows]) => [k, sum(rows), pctText(sum(rows), revenue)]),
    ];

    if (showMonthly && monthly.length > 0) {
      lines.push([], ["Monthly Breakdown"], ["Month", "Revenue", "COGS", "Gross Profit", "Opex", "Net Profit"]);
      monthly.forEach(m => lines.push([m.month, m.revenue, m.cogs, m.grossProfit, m.opex, m.netProfit]));
    }

    downloadCSV(`profit-loss_${from}_to_${to}.csv`, lines);
  }, [revenue, cogs, grossProfit, opex, operatingIncome, netProfit, cogsByCat, opexByCat, showMonthly, monthly, from, to]);

  return (
    <main className={`min-h-screen ${BG_MAIN} ${TEXT_PRIMARY} pb-20`}>
      {/* HEADER */}
      <header className="sticky top-0 z-30 border-b border-[#2D2A26]/5 bg-[#F9F7F2]/95 backdrop-blur-md">
        <div className="mx-auto max-w-7xl px-6 py-8">
          <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
            <div>
              <p className={`mb-2 text-[10px] uppercase tracking-[0.25em] ${TEXT_ACCENT}`}>Financials</p>
              <h1 className="font-serif text-3xl font-medium tracking-tight md:text-4xl">Profit & Loss</h1>
            </div>
            <div className="flex items-center gap-3">
              <button onClick={() => window.print()} className={`border ${BORDER_STRUCTURAL} bg-white px-4 py-2 text-[10px] font-bold uppercase tracking-widest hover:bg-[#F9F7F2]`}>Print</button>
              <button onClick={onExportCSV} className="bg-[#2D2A26] px-4 py-2 text-[10px] font-bold uppercase tracking-widest text-white hover:bg-[#3E3F29]">Export CSV</button>
            </div>
          </div>
        </div>
      </header>

      {/* CONTROLS */}
      <section className="mx-auto mt-8 max-w-7xl px-6">
        <div className={`border ${BORDER_STRUCTURAL} ${BG_PANEL} p-6`}>
          <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
            <div className="flex flex-wrap items-end gap-4">
              <div>
                <label className={`block text-[10px] font-bold uppercase tracking-widest ${TEXT_SECONDARY} mb-2`}>From</label>
                <input type="date" className={`w-full rounded-none border ${BORDER_STRUCTURAL} bg-[#F9F7F2] px-3 py-2 text-sm uppercase focus:border-[#C05621] focus:outline-none`} value={from} onChange={(e) => setFrom(e.target.value)} />
              </div>
              <div>
                <label className={`block text-[10px] font-bold uppercase tracking-widest ${TEXT_SECONDARY} mb-2`}>To</label>
                <input type="date" className={`w-full rounded-none border ${BORDER_STRUCTURAL} bg-[#F9F7F2] px-3 py-2 text-sm uppercase focus:border-[#C05621] focus:outline-none`} value={to} onChange={(e) => setTo(e.target.value)} />
              </div>
            </div>
            <div className="flex gap-2">
              <button onClick={setThisMonth} className={`border ${BORDER_STRUCTURAL} bg-white px-3 py-2 text-[10px] font-bold uppercase tracking-widest hover:bg-[#F9F7F2]`}>This Month</button>
              <button onClick={setLastMonth} className={`border ${BORDER_STRUCTURAL} bg-white px-3 py-2 text-[10px] font-bold uppercase tracking-widest hover:bg-[#F9F7F2]`}>Last Month</button>
              <button onClick={setYTD} className={`border ${BORDER_STRUCTURAL} bg-white px-3 py-2 text-[10px] font-bold uppercase tracking-widest hover:bg-[#F9F7F2]`}>YTD</button>
            </div>
          </div>
        </div>
      </section>

      {/* KPI CARDS */}
      <section className="mx-auto mt-8 max-w-7xl px-6">
        <div className="grid gap-6 md:grid-cols-3">
          <KpiCard label="Total Revenue" value={UGX(revenue)} sub={`${scopedIncomes.length} transactions`} />
          <KpiCard label="Gross Profit" value={UGX(grossProfit)} sub={`Margin: ${pctText(grossProfit, revenue)}`} />
          <KpiCard label="Net Profit" value={UGX(netProfit)} sub={`Margin: ${pctText(netProfit, revenue)}`} highlight />
        </div>
      </section>

      {/* STATEMENT TABLE */}
      <section className="mx-auto mt-12 max-w-7xl px-6">
        <div className={`border ${BORDER_STRUCTURAL} ${BG_PANEL}`}>
          <div className="border-b border-[#2D2A26]/10 px-6 py-4 flex justify-between items-center">
             <h2 className={`font-serif text-xl font-medium ${TEXT_PRIMARY}`}>Income Statement</h2>
             <label className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-widest cursor-pointer">
                <input type="checkbox" className="accent-[#2D2A26]" checked={showMonthly} onChange={e => setShowMonthly(e.target.checked)} />
                Show Monthly Breakdown
             </label>
          </div>
          
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left">
                  <Th>Line Item</Th>
                  <Th className="text-right">Amount</Th>
                  <Th className="text-right">% of Revenue</Th>
                </tr>
              </thead>
              <tbody>
                {/* Revenue */}
                <PLRow label="Total Revenue" amount={revenue} pct="100.0%" bold />
                
                {/* COGS */}
                <tr><Td colSpan={3} className={`text-[10px] font-bold uppercase tracking-widest ${TEXT_SECONDARY} pt-4 pb-2`}>Cost of Goods Sold</Td></tr>
                {Object.entries(cogsByCat).sort().map(([cat, rows]) => (
                  <PLRow key={cat} label={cat} amount={sum(rows)} pct={pctText(sum(rows), revenue)} indent />
                ))}
                <PLRow label="Total COGS" amount={cogs} pct={pctText(cogs, revenue)} divider />

                {/* Gross Profit */}
                <PLRow label="Gross Profit" amount={grossProfit} pct={pctText(grossProfit, revenue)} bold highlight />

                {/* Opex */}
                <tr><Td colSpan={3} className={`text-[10px] font-bold uppercase tracking-widest ${TEXT_SECONDARY} pt-4 pb-2`}>Operating Expenses</Td></tr>
                {Object.entries(opexByCat).sort().map(([cat, rows]) => (
                  <PLRow key={cat} label={cat} amount={sum(rows)} pct={pctText(sum(rows), revenue)} indent />
                ))}
                <PLRow label="Total Operating Expenses" amount={opex} pct={pctText(opex, revenue)} divider />

                {/* Net Profit */}
                <PLRow label="Operating Income" amount={operatingIncome} pct={pctText(operatingIncome, revenue)} bold />
                <PLRow label="Net Profit" amount={netProfit} pct={pctText(netProfit, revenue)} bold highlight />
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* MONTHLY BREAKDOWN */}
      {showMonthly && (
        <section className="mx-auto mt-12 max-w-7xl px-6">
          <div className={`border ${BORDER_STRUCTURAL} ${BG_PANEL}`}>
            <div className="border-b border-[#2D2A26]/10 px-6 py-4">
              <h2 className={`font-serif text-xl font-medium ${TEXT_PRIMARY}`}>Monthly Breakdown</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left">
                    <Th>Month</Th>
                    <Th className="text-right">Revenue</Th>
                    <Th className="text-right">COGS</Th>
                    <Th className="text-right">Gross Profit</Th>
                    <Th className="text-right">Opex</Th>
                    <Th className="text-right">Net Profit</Th>
                  </tr>
                </thead>
                <tbody className={`divide-y divide-[#2D2A26]/5 ${TEXT_PRIMARY}`}>
                  {monthly.map((m) => (
                    <tr key={m.month} className="hover:bg-[#F9F7F2]">
                      <Td className="font-mono text-xs text-[#5C5A55]">{m.month}</Td>
                      <Td className="text-right font-mono">{UGX(m.revenue)}</Td>
                      <Td className="text-right font-mono">{UGX(m.cogs)}</Td>
                      <Td className="text-right font-mono font-bold">{UGX(m.grossProfit)}</Td>
                      <Td className="text-right font-mono">{UGX(m.opex)}</Td>
                      <Td className="text-right font-mono font-bold text-[#C05621]">{UGX(m.netProfit)}</Td>
                    </tr>
                  ))}
                  {monthly.length === 0 && (
                    <tr><td colSpan={6} className="p-8 text-center text-xs text-[#5C5A55]">No data available for this range.</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      )}
    </main>
  );
}

/* -------------------------------------------------------------------------- */
/* PRESENTATIONAL COMPONENTS                                                  */
/* -------------------------------------------------------------------------- */

function KpiCard({ label, value, sub, highlight }: { label: string, value: string, sub?: string, highlight?: boolean }) {
  return (
    <div className={`border ${BORDER_STRUCTURAL} bg-white p-6 ${highlight ? "border-[#C05621] bg-[#fff8f5]" : ""}`}>
      <p className={`text-[10px] font-bold uppercase tracking-widest ${TEXT_SECONDARY} mb-2`}>{label}</p>
      <p className={`font-serif text-3xl font-medium ${highlight ? TEXT_ACCENT : TEXT_PRIMARY}`}>{value}</p>
      {sub && <p className={`mt-2 text-xs ${TEXT_SECONDARY}`}>{sub}</p>}
    </div>
  );
}

function Th({ children, className = "" }: { children: React.ReactNode, className?: string }) {
  return (
    <th className={`select-none border-b ${BORDER_STRUCTURAL} bg-[#F9F7F2] px-6 py-3 text-[10px] font-bold uppercase tracking-widest ${TEXT_SECONDARY} ${className}`}>
      {children}
    </th>
  );
}

function Td({ children, className = "", colSpan }: { children: React.ReactNode, className?: string, colSpan?: number }) {
  return (
    <td colSpan={colSpan} className={`px-6 py-3 align-middle ${className}`}>
      {children}
    </td>
  );
}

function PLRow({ label, amount, pct, bold, indent, divider, highlight }: { label: string, amount: number, pct: string, bold?: boolean, indent?: boolean, divider?: boolean, highlight?: boolean }) {
  return (
    <tr className={`${divider ? `border-t ${BORDER_STRUCTURAL} bg-[#F9F7F2]/50` : ""} ${highlight ? "bg-[#fff8f5]" : "hover:bg-[#F9F7F2]"}`}>
      <Td className={`${indent ? "pl-10" : ""} ${bold ? "font-serif font-bold text-base" : ""}`}>{label}</Td>
      <Td className={`text-right font-mono ${bold ? "font-bold" : ""}`}>{UGX(amount)}</Td>
      <Td className="text-right font-mono text-xs text-[#5C5A55]">{pct}</Td>
    </tr>
  );
}