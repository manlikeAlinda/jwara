"use client";

/**
 * Profit & Loss (P&L) Statement
 * ---------------------------------------------------------------------------
 * - Self-contained page component that computes a P&L for a selected period
 * - Clear separation of concerns: pure helpers (dates, math, CSV), then React
 * - Robust date presets (This Month / Last Month / YTD) using ISO utilities
 * - Category grouping with configurable COGS mapping
 * - Safer CSV build (simple escaping), consistent currency formatting
 * - Memoized presentational rows/KPIs to avoid needless re-renders
 * - Thorough inline documentation for maintainability
 */

import * as React from "react";

/* =============================================================================
   Types & Constants
   ========================================================================== */

type Row = {
  id: string;
  name: string;
  category: string;
  amount: number; // unit price/cost
  qty: number;
  date: string;   // YYYY-MM-DD
};

type Income = Row;
type Expense = Row;

type MonthlyRow = {
  month: string; // YYYY-MM
  revenue: number;
  cogs: number;
  grossProfit: number;
  opex: number;
  operatingIncome: number;
  netProfit: number;
};

/** Currency formatter (align with other pages) */
const UGX = (n: number) =>
  `UGX ${n.toLocaleString("en-UG", { maximumFractionDigits: 0 })}` as const;

/** Which expense categories are considered COGS (can move to settings later) */
const COGS_CATEGORIES = new Set<string>([
  "Shipping",
  "Packaging",
  "Materials",
  "Merchant Fees",
  "Production",
] as const);

/* =============================================================================
   Demo Data (replace with server data / global state)
   ========================================================================== */

const SEED_INCOMES: Income[] = [
  { id: "i1", name: "Classic Tee",     category: "Online",    amount: 35_000, qty: 24, date: "2025-02-01" },
  { id: "i2", name: "Bulk order #17",  category: "Wholesale", amount: 28_000, qty: 80, date: "2025-02-02" },
  { id: "i3", name: "Alteration",      category: "Services",  amount: 15_000, qty: 6,  date: "2025-02-04" },
  { id: "i4", name: "Walk-in POS",     category: "In-Store",  amount: 40_000, qty: 12, date: "2025-02-05" },
];

const SEED_EXPENSES: Expense[] = [
  { id: "e1", name: "Courier fees",  category: "Shipping",  amount: 18_000,  qty: 12,  date: "2025-02-01" },
  { id: "e2", name: "Poly mailers",  category: "Packaging", amount: 600,     qty: 500, date: "2025-02-03" },
  { id: "e3", name: "Instagram ads", category: "Marketing", amount: 450_000, qty: 1,   date: "2025-02-04" },
  { id: "e4", name: "Electricity",   category: "Utilities", amount: 320_000, qty: 1,   date: "2025-02-05" },
];

/* =============================================================================
   Pure Helpers (no React state)
   ========================================================================== */

/** ISO helpers (YYYY-MM-DD) */
const iso = (d: Date) => d.toISOString().slice(0, 10);
const monthKey = (isoDate: string) => isoDate.slice(0, 7); // YYYY-MM

/** Date presets */
const startOfMonth = (d = new Date()) => new Date(d.getFullYear(), d.getMonth(), 1);
const endOfPrevMonth = (d = new Date()) => new Date(d.getFullYear(), d.getMonth(), 0);
const startOfPrevMonth = (d = new Date()) => new Date(d.getFullYear(), d.getMonth() - 1, 1);
const startOfYear = (d = new Date()) => new Date(d.getFullYear(), 0, 1);

/** Safe string-compare for ISO dates */
const within = (date: string, from: string, to: string) => date >= from && date <= to;

/** Sum of (amount * qty) */
const sum = (rows: Array<{ amount: number; qty: number }>) =>
  rows.reduce((s, r) => s + (Number(r.amount) || 0) * (Number(r.qty) || 0), 0);

/** Percentage as text; em dash when denominator is zero */
const pctText = (numerator: number, denominator: number) => {
  if (!denominator) return "—";
  const v = (numerator / denominator) * 100;
  return `${v.toFixed(1)}%`;
};

/** Group rows by category */
function groupByCategory<T extends { category: string }>(rows: T[]) {
  return rows.reduce<Record<string, T[]>>((acc, r) => {
    (acc[r.category] ||= []).push(r);
    return acc;
  }, {});
}

/** Tiny CSV field escaper (handles quotes + commas/newlines) */
const csvField = (v: unknown) => {
  const s = String(v ?? "");
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

/** Build & trigger a CSV file download */
function downloadCSV(filename: string, rows: (string | number)[][]) {
  const csv = rows.map((r) => r.map(csvField).join(",")).join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

/* =============================================================================
   Page Component
   ========================================================================== */

export default function ProfitAndLossPage() {
  // Default range: this month to today
  const now = React.useMemo(() => new Date(), []);
  const [from, setFrom] = React.useState(iso(startOfMonth(now)));
  const [to, setTo] = React.useState(iso(now));
  const [showMonthly, setShowMonthly] = React.useState(false);

  // Replace with real data sources when ready
  const incomes = SEED_INCOMES;
  const expenses = SEED_EXPENSES;

  /* ----------------------- Scoped data for the range ----------------------- */
  const scopedIncomes = React.useMemo(
    () => incomes.filter((r) => within(r.date, from, to)),
    [incomes, from, to]
  );

  const scopedExpenses = React.useMemo(
    () => expenses.filter((r) => within(r.date, from, to)),
    [expenses, from, to]
  );

  /* ----------------------------- P&L sections ------------------------------ */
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

  // Hook up when you have these categories/data
  const otherIncome = 0;
  const otherExpense = 0;

  const netProfit = operatingIncome + otherIncome - otherExpense;

  /* ----------------------------- Monthly view ------------------------------ */
  const monthly: MonthlyRow[] = React.useMemo(() => {
    const monthSet = new Set<string>();
    for (const r of scopedIncomes) monthSet.add(monthKey(r.date));
    for (const r of scopedExpenses) monthSet.add(monthKey(r.date));
    const months = Array.from(monthSet).sort();

    return months.map((m) => {
      const rev = sum(scopedIncomes.filter((r) => monthKey(r.date) === m));
      const cgs = sum(
        scopedExpenses.filter(
          (r) => monthKey(r.date) === m && COGS_CATEGORIES.has(r.category)
        )
      );
      const opx = sum(
        scopedExpenses.filter(
          (r) => monthKey(r.date) === m && !COGS_CATEGORIES.has(r.category)
        )
      );
      const gp = rev - cgs;
      const op = gp - opx;
      const np = op + otherIncome - otherExpense;
      return { month: m, revenue: rev, cogs: cgs, grossProfit: gp, opex: opx, operatingIncome: op, netProfit: np };
    });
  }, [scopedIncomes, scopedExpenses, otherIncome, otherExpense]);

  /* ---------------------------- Preset handlers ---------------------------- */
  const setThisMonth = React.useCallback(() => {
    const d = new Date();
    setFrom(iso(startOfMonth(d)));
    setTo(iso(d));
  }, []);

  const setLastMonth = React.useCallback(() => {
    const d = new Date();
    setFrom(iso(startOfPrevMonth(d)));
    setTo(iso(endOfPrevMonth(d)));
  }, []);

  const setYTD = React.useCallback(() => {
    const d = new Date();
    setFrom(iso(startOfYear(d)));
    setTo(iso(d));
  }, []);

  /* ------------------------------- CSV export ------------------------------ */
  const onExportCSV = React.useCallback(() => {
    const lines: (string | number)[][] = [
      ["Line Item", "Amount (UGX)", "% of Revenue"],
      ["Revenue", revenue, pctText(revenue, revenue)],
      ["COGS", cogs, pctText(cogs, revenue)],
      ["Gross Profit", grossProfit, pctText(grossProfit, revenue)],
      ["Operating Expenses", opex, pctText(opex, revenue)],
      ["Operating Income", operatingIncome, pctText(operatingIncome, revenue)],
      ["Other Income", otherIncome, pctText(otherIncome, revenue)],
      ["Other Expenses", otherExpense, pctText(otherExpense, revenue)],
      ["Net Profit", netProfit, pctText(netProfit, revenue)],
      [],
      ["Breakdown: COGS"],
      ...Object.entries(cogsByCat)
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([k, rows]) => [k, sum(rows), pctText(sum(rows), revenue)]),
      [],
      ["Breakdown: Operating Expenses"],
      ...Object.entries(opexByCat)
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([k, rows]) => [k, sum(rows), pctText(sum(rows), revenue)]),
      [],
    ];

    if (showMonthly && monthly.length > 0) {
      lines.push(["Monthly", "Revenue", "COGS", "Gross Profit", "Opex", "Operating Income", "Net Profit"]);
      monthly.forEach((m) =>
        lines.push([
          m.month,
          m.revenue,
          m.cogs,
          m.grossProfit,
          m.opex,
          m.operatingIncome,
          m.netProfit,
        ])
      );
    }

    const filename = `profit-loss_${from}_to_${to}.csv`;
    downloadCSV(filename, lines);
  }, [
    revenue,
    cogs,
    grossProfit,
    opex,
    operatingIncome,
    otherIncome,
    otherExpense,
    netProfit,
    cogsByCat,
    opexByCat,
    showMonthly,
    monthly,
    from,
    to,
  ]);

  /* ------------------------------------------------------------------------ */

  return (
    <main id="content" className="bg-[var(--brand-bg)] text-[var(--text)]">
      {/* Header */}
      <header className="container-6xl py-6 md:py-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="font-serif text-[clamp(22px,2.6vw,30px)] font-bold">Profit &amp; Loss</h1>
            <p className="text-sm text-muted">Overview of revenue, costs, and profitability for a selected period.</p>
          </div>
          <div className="flex items-center gap-2">
            <button className="btn" onClick={() => window.print()}>Print / PDF</button>
            <button className="btn btn--gold" onClick={onExportCSV}>Export CSV</button>
          </div>
        </div>
      </header>

      {/* Filters */}
      <section className="container-6xl">
        <div className="rounded-xl-soft border border-[var(--border)] bg-white/80 p-4 shadow-soft backdrop-blur">
          <div className="grid gap-3 sm:grid-cols-[repeat(3,auto)_1fr_auto] sm:items-end">
            <DateInput id="from" label="From" value={from} onChange={setFrom} />
            <DateInput id="to" label="To" value={to} onChange={setTo} />

            <div className="flex gap-2">
              <button className="btn" onClick={setThisMonth}>This Month</button>
              <button className="btn" onClick={setLastMonth}>Last Month</button>
              <button className="btn" onClick={setYTD}>YTD</button>
            </div>
          </div>
        </div>
      </section>

      {/* KPIs */}
      <section className="container-6xl pt-6">
        <div className="grid gap-4 md:grid-cols-3">
          <Kpi label="Revenue" value={UGX(revenue)} sub={pctText(revenue, revenue)} />
          <Kpi label="Gross Profit" value={UGX(grossProfit)} sub={pctText(grossProfit, revenue)} />
          <Kpi label="Net Profit" value={UGX(netProfit)} sub={pctText(netProfit, revenue)} />
        </div>
      </section>

      {/* P&L Table */}
      <section className="container-6xl pt-6">
        <div className="rounded-xl-soft border border-[var(--border)] bg-white/80 p-4 shadow-soft backdrop-blur">
          <h2 className="mb-2 font-serif text-[clamp(18px,2.4vw,22px)] font-bold">Statement</h2>
          <table className="w-full border-separate border-spacing-0 text-sm">
            <thead>
              <tr className="text-left">
                <Th>Line Item</Th>
                <Th className="text-right">Amount</Th>
                <Th className="text-right">% of Revenue</Th>
              </tr>
            </thead>
            <tbody>
              <PLRow label="Revenue" amount={revenue} pct={pctText(revenue, revenue)} bold />
              <PLRow label="COGS" amount={cogs} pct={pctText(cogs, revenue)} />
              <PLRow label="Gross Profit" amount={grossProfit} pct={pctText(grossProfit, revenue)} bold divider />

              {/* Operating Expenses */}
              <tr>
                <td className="px-3 pt-3 text-[12px] uppercase tracking-wide text-gray-500" colSpan={3}>
                  Operating Expenses
                </td>
              </tr>
              {Object.entries(opexByCat)
                .sort(([a], [b]) => a.localeCompare(b))
                .map(([cat, rows]) => (
                  <PLRow key={cat} label={`• ${cat}`} amount={sum(rows)} pct={pctText(sum(rows), revenue)} />
                ))}
              <PLRow label="Total Operating Expenses" amount={opex} pct={pctText(opex, revenue)} />

              <PLRow label="Operating Income" amount={operatingIncome} pct={pctText(operatingIncome, revenue)} bold divider />
              <PLRow label="Other Income" amount={otherIncome} pct={pctText(otherIncome, revenue)} />
              <PLRow label="Other Expenses" amount={otherExpense} pct={pctText(otherExpense, revenue)} />
              <PLRow label="Net Profit" amount={netProfit} pct={pctText(netProfit, revenue)} bold />
            </tbody>
          </table>

          {/* Optional: COGS breakdown */}
          {Object.keys(cogsByCat).length > 0 && (
            <div className="mt-5">
              <p className="mb-2 text-xs text-muted">COGS Breakdown</p>
              <ul className="grid gap-2 sm:grid-cols-2">
                {Object.entries(cogsByCat)
                  .sort(([a], [b]) => a.localeCompare(b))
                  .map(([cat, rows]) => (
                    <li
                      key={cat}
                      className="flex items-center justify-between rounded-md border border-[var(--border)] bg-[var(--bg-soft)] px-3 py-2"
                    >
                      <span className="font-medium">{cat}</span>
                      <span className="font-semibold">{UGX(sum(rows))}</span>
                    </li>
                  ))}
              </ul>
            </div>
          )}
        </div>
      </section>

      {/* Monthly breakdown (optional) */}
      {showMonthly && (
        <section className="container-6xl pt-6">
          <div className="rounded-xl-soft border border-[var(--border)] bg-white/80 p-4 shadow-soft backdrop-blur">
            <h2 className="mb-2 font-serif text-[clamp(18px,2.4vw,22px)] font-bold">Monthly Breakdown</h2>
            <div className="overflow-x-auto">
              <table className="w-full border-separate border-spacing-0 text-sm">
                <thead>
                  <tr className="text-left">
                    <Th>Month</Th>
                    <Th className="text-right">Revenue</Th>
                    <Th className="text-right">COGS</Th>
                    <Th className="text-right">Opex</Th>
                    <Th className="text-right">Gross Profit</Th>
                    <Th className="text-right">Operating Income</Th>
                    <Th className="text-right">Net Profit</Th>
                  </tr>
                </thead>
                <tbody>
                  {monthly.map((m) => (
                    <tr key={m.month} className="odd:bg-[rgba(0,0,0,.015)]">
                      <Td>{m.month}</Td>
                      <Td className="text-right">{UGX(m.revenue)}</Td>
                      <Td className="text-right">{UGX(m.cogs)}</Td>
                      <Td className="text-right">{UGX(m.opex)}</Td>
                      <Td className="text-right">{UGX(m.grossProfit)}</Td>
                      <Td className="text-right">{UGX(m.operatingIncome)}</Td>
                      <Td className="text-right font-semibold">{UGX(m.netProfit)}</Td>
                    </tr>
                  ))}
                  {monthly.length === 0 && (
                    <tr>
                      <td className="px-3 py-6 text-center text-muted" colSpan={7}>
                        No data in this range.
                      </td>
                    </tr>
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

/* =============================================================================
   Presentational Components (memoized)
   ========================================================================== */

const Th = React.memo(function Th({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <th className={`border-b border-[var(--border)] bg-[rgba(0,0,0,.02)] px-3 py-2 font-semibold ${className}`}>
      {children}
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

const Kpi = React.memo(function Kpi({
  label,
  value,
  sub,
}: {
  label: string;
  value: string;
  sub?: string;
}) {
  return (
    <div className="rounded-lg border border-[var(--border)] bg-white p-4">
      <p className="text-xs text-muted">{label}</p>
      <p className="mt-1 font-serif text-[22px] font-bold">{value}</p>
      {sub && <p className="text-xs text-muted">{sub}</p>}
    </div>
  );
});

const PLRow = React.memo(function PLRow({
  label,
  amount,
  pct,
  bold,
  divider,
}: {
  label: string;
  amount: number;
  pct: string;
  bold?: boolean;
  divider?: boolean;
}) {
  return (
    <tr className={divider ? "border-b border-[var(--border)]" : undefined}>
      <Td className={bold ? "font-semibold" : undefined}>{label}</Td>
      <Td className={`text-right ${bold ? "font-semibold" : ""}`}>{UGX(amount)}</Td>
      <Td className="text-right">{pct}</Td>
    </tr>
  );
});

function DateInput({
  id,
  label,
  value,
  onChange,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (nextISO: string) => void;
}) {
  return (
    <div>
      <label htmlFor={id} className="text-xs text-gray-600">
        {label}
      </label>
      <input
        id={id}
        type="date"
        className="form-input mt-1"
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  );
}
