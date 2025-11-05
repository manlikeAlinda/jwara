"use client";

import * as React from "react";

/* ────────────────────────────────────────────────────────────
   Types & helpers
───────────────────────────────────────────────────────────── */
type PeriodType = "month" | "quarter";

type KPI = {
  key:
    | "ordersTotal"
    | "ordersCompleted"
    | "ordersPending"
    | "income"
    | "expenses"
    | "debtors"
    | "Clients Served"
    | "Products Sold";
  label: string;
  value: number;
  deltaPct: number; // vs previous period
  hint?: string;
  currency?: boolean;
};

type PLEntry = { label: string; income: number; expenses: number; net: number };

const UGX = (n: number) =>
  `UGX ${n.toLocaleString("en-UG", { maximumFractionDigits: 0 })}`;
const pct = (n: number) => `${n > 0 ? "+" : ""}${n.toFixed(1)}%`;

/* demo data (replace with API later) */
function genDemo(period: PeriodType, when: string) {
  const seed = [...(period + when)].reduce((s, c) => s + c.charCodeAt(0), 0);
  const rand = (min: number, max: number, t = 1) =>
    Math.round((min + ((Math.sin(seed * t) + 1) / 2) * (max - min)) / 1000) *
    1000;

  const income = rand(28_000_000, 55_000_000, 1);
  const expenses = rand(14_000_000, 29_000_000, 2);

  const kpis: KPI[] = [
    { key: "ordersTotal", label: "Total Orders", value: rand(1200, 1800, 3), deltaPct: +4.8, hint: "All recorded orders" },
    { key: "ordersCompleted", label: "Completed Orders", value: rand(960, 1400, 4), deltaPct: +3.2, hint: "Fulfilled & paid" },
    { key: "ordersPending", label: "Pending Orders", value: rand(120, 280, 5), deltaPct: -1.4, hint: "Awaiting action" },
    { key: "income", label: "Income", value: income, deltaPct: +6.2, hint: "Gross revenue", currency: true },
    { key: "expenses", label: "Expenses", value: expenses, deltaPct: -2.1, hint: "COGS + Ops + Fees", currency: true },
    { key: "debtors", label: "Debtors", value: rand(2_000_000, 6_000_000, 6), deltaPct: +1.1, hint: "Outstanding receivables", currency: true },
    { key: "Clients Served", label: "Clients Served", value: rand(300, 520, 7), deltaPct: +5.4, hint: "Unique customers" },
    { key: "Products Sold", label: "Products Sold", value: rand(1500, 2400, 8), deltaPct: +4.7, hint: "Total items sold" },
  ];

  const labels =
    period === "month" ? ["Week 1", "Week 2", "Week 3", "Week 4"] : ["Q-Part 1", "Q-Part 2", "Q-Part 3"];

  const rows: PLEntry[] = labels.map((label, i) => {
    const inc = Math.round(income * (0.18 + i * 0.06));
    const exp = Math.round(expenses * (0.2 + i * 0.07));
    return { label, income: inc, expenses: exp, net: inc - exp };
  });

  return { kpis, rows };
}

function downloadCSV(filename: string, rows: PLEntry[]) {
  const header = ["Label", "Income", "Expenses", "Net"];
  const lines = rows.map((r) => [r.label, r.income, r.expenses, r.net].join(","));
  const blob = new Blob([header.join(",") + "\n" + lines.join("\n")], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = filename; a.click();
  URL.revokeObjectURL(url);
}

/* ────────────────────────────────────────────────────────────
   Page
───────────────────────────────────────────────────────────── */
export default function AdminDashboardPage() {
  const [period, setPeriod] = React.useState<PeriodType>("month");
  const [when, setWhen] = React.useState<string>(new Date().toISOString().slice(0, 7)); // YYYY-MM

  const data = React.useMemo(() => genDemo(period, when), [period, when]);

  const totals = React.useMemo(() => {
    const income = data.rows.reduce((s, r) => s + r.income, 0);
    const expenses = data.rows.reduce((s, r) => s + r.expenses, 0);
    return { income, expenses, net: income - expenses };
  }, [data.rows]);

  return (
    <main id="content" className="bg-[var(--brand-bg)] text-[var(--text)]">
      {/* Header */}
      <header className="container-6xl py-6 md:py-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="font-serif text-[clamp(22px,2.8vw,32px)] font-bold tracking-tight">
              Administrator Dashboard
            </h1>
            <p className="text-sm text-muted">System overview & financial performance</p>
          </div>

          {/* Filters */}
          <div className="flex items-center gap-2">
            <select
              aria-label="Period"
              className="rounded-md border border-[var(--border)] bg-white px-3 py-2 text-sm"
              value={period}
              onChange={(e) => setPeriod(e.target.value as PeriodType)}
            >
              <option value="month">By Month</option>
              <option value="quarter">By Quarter</option>
            </select>

            {period === "month" ? (
              <input
                aria-label="Month"
                type="month"
                className="rounded-md border border-[var(--border)] bg-white px-3 py-2 text-sm"
                value={when}
                onChange={(e) => setWhen(e.target.value)}
              />
            ) : (
              <QuarterPicker value={when} onChange={setWhen} />
            )}
          </div>
        </div>
      </header>

      {/* KPI grid — 4 cards / row, equal size */}
      <section className="container-6xl pb-4">
        <ul
          role="list"
          className="
            grid gap-4 sm:gap-5
            grid-cols-1 sm:grid-cols-2 lg:grid-cols-4
            [--kpi-h:168px]       /* tweak once; all cards use this height */
            auto-rows-[var(--kpi-h)]
          "
        >
          {data.kpis.map((k) => (
            <li key={k.key} className="min-w-0">
              <KPICard kpi={k} />
            </li>
          ))}
        </ul>
      </section>

      {/* Profit & Loss (table only) */}
      <section className="container-6xl py-6 md:py-10">
        <div className="rounded-xl-soft border border-[var(--border)] bg-white/80 p-5 shadow-soft backdrop-blur">
          <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="font-serif text-[clamp(18px,2.4vw,24px)] font-bold">
                Monthly Financial Statement — Profit &amp; Loss
              </h2>
              <p className="text-sm text-muted">Net profit = Income − Expenses</p>
            </div>

            <div className="flex items-center gap-2">
              <button className="btn" onClick={() => window.print()} title="Print / Save PDF">
                Print / PDF
              </button>
              <button
                className="btn btn--gold"
                onClick={() => downloadCSV(`pl-${period}-${when}.csv`, data.rows)}
                title="Export CSV"
              >
                Export CSV
              </button>
            </div>
          </div>

          <div className="rounded-lg border border-[var(--border)] bg-white p-4">
            <PLTable rows={data.rows} totals={totals} />
          </div>
        </div>
      </section>
    </main>
  );
}

/* ────────────────────────────────────────────────────────────
   Components
───────────────────────────────────────────────────────────── */

function KPICard({ kpi }: { kpi: KPI }) {
  const positive = kpi.deltaPct >= 0;
  const valueTxt = kpi.currency ? UGX(kpi.value) : kpi.value.toLocaleString();

  return (
    <article
      className="
        group grid h-full w-full
        grid-rows-[auto_1fr_auto] gap-2
        rounded-xl-soft border border-[var(--border)]
        bg-white/80 p-4 shadow-soft transition
        hover:shadow-lg
      "
      role="region"
      aria-label={kpi.label}
      title={kpi.hint}
    >
      <div className="flex items-center justify-between">
        <h3 className="text-[13px] font-semibold text-[var(--brand-primary)]/90">
          {kpi.label}
        </h3>

        <span
          className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold
            ${positive ? "bg-green-50 text-green-700 border border-green-200"
                       : "bg-red-50 text-red-700 border border-red-200"}`}
          aria-label={`Change ${pct(kpi.deltaPct)} ${positive ? "up" : "down"} vs previous`}
        >
          <svg width="10" height="10" viewBox="0 0 12 12" aria-hidden>
            {positive
              ? <path d="M6 2l4 4H7v4H5V6H2l4-4z" fill="currentColor" />
              : <path d="M6 10l-4-4h3V2h2v4h3l-4 4z" fill="currentColor" />}
          </svg>
          {pct(kpi.deltaPct)}
        </span>
      </div>

      <div className="self-center font-serif text-[clamp(18px,2.2vw,22px)] font-bold tracking-tight">
        {valueTxt}
      </div>

      <div className="mt-1 h-1 rounded-full bg-[var(--bg-soft)]">
        <div
          className="h-1 rounded-full bg-gradient-to-r from-[var(--gold-500)] to-[var(--gold-700)]"
          style={{ width: `${Math.min(100, Math.abs(kpi.deltaPct) * 3)}%` }}
          aria-hidden
        />
      </div>
    </article>
  );
}

/* Table-only P&L */
function PLTable({
  rows,
  totals,
}: {
  rows: PLEntry[];
  totals: { income: number; expenses: number; net: number };
}) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full border-separate border-spacing-0 text-sm">
        <thead>
          <tr className="text-left">
            <Th>Period</Th>
            <Th>Income</Th>
            <Th>Expenses</Th>
            <Th>Net</Th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={r.label} className={i % 2 ? "bg-[rgba(0,0,0,.015)]" : ""}>
              <Td>{r.label}</Td>
              <Td>{UGX(r.income)}</Td>
              <Td>{UGX(r.expenses)}</Td>
              <Td className={r.net >= 0 ? "text-emerald-700" : "text-red-700"}>
                {UGX(r.net)}
              </Td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr className="border-t border-[var(--border)]">
            <Td className="font-semibold">Total</Td>
            <Td className="font-semibold">{UGX(totals.income)}</Td>
            <Td className="font-semibold">{UGX(totals.expenses)}</Td>
            <Td className={`font-semibold ${totals.net >= 0 ? "text-emerald-700" : "text-red-700"}`}>
              {UGX(totals.net)}
            </Td>
          </tr>
        </tfoot>
      </table>
    </div>
  );
}

function Th({ children }: { children: React.ReactNode }) {
  return (
    <th className="border-b border-[var(--border)] bg-[rgba(0,0,0,.02)] px-3 py-2 font-semibold">
      {children}
    </th>
  );
}
function Td({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <td className={`px-3 py-2 align-middle ${className}`}>{children}</td>;
}

/* Quarter picker → returns "YYYY-Qn" */
function QuarterPicker({
  
  onChange,
}: {
  value: string;
  onChange: (v: string) => void;
}) {
  const [yyyy, setYyyy] = React.useState(() => new Date().getFullYear());
  const [q, setQ] = React.useState<number>(() => Math.floor(new Date().getMonth() / 3) + 1);

  React.useEffect(() => { onChange(`${yyyy}-Q${q}`); }, [yyyy, q, onChange]);

  return (
    <div className="flex items-center gap-2">
      <input
        aria-label="Year"
        type="number"
        className="w-24 rounded-md border border-[var(--border)] bg-white px-3 py-2 text-sm"
        value={yyyy}
        onChange={(e) => setYyyy(Number(e.target.value))}
      />
      <select
        aria-label="Quarter"
        className="rounded-md border border-[var(--border)] bg-white px-3 py-2 text-sm"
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
