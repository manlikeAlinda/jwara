// src/app/api/admin/dashboard/route.ts
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";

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
  deltaPct: number;
  hint?: string;
  currency?: boolean;
};

type PLEntry = {
  label: string;
  income: number;
  expenses: number;
  net: number;
};

type DashboardResponse = {
  kpis: KPI[];
  rows: PLEntry[];
};

function parseRange(period: PeriodType, when: string) {
  if (period === "month") {
    // expect YYYY-MM
    const [yStr, mStr] = when.split("-");
    const year = Number(yStr);
    const monthIndex = Number(mStr) - 1;
    if (!year || monthIndex < 0 || monthIndex > 11) {
      throw new Error(`Invalid month format: ${when}`);
    }

    const start = new Date(Date.UTC(year, monthIndex, 1, 0, 0, 0));
    const end = new Date(Date.UTC(year, monthIndex + 1, 1, 0, 0, 0));

    const prevStart = new Date(Date.UTC(year, monthIndex - 1, 1, 0, 0, 0));
    const prevEnd = new Date(Date.UTC(year, monthIndex, 1, 0, 0, 0));

    return { start, end, prevStart, prevEnd };
  }

  // quarter: expect "YYYY-Qn"
  const [yStr, qStr] = when.split("-Q");
  const year = Number(yStr);
  const q = Number(qStr);
  if (!year || q < 1 || q > 4) {
    throw new Error(`Invalid quarter format: ${when}`);
  }

  const startMonth = (q - 1) * 3;
  const start = new Date(Date.UTC(year, startMonth, 1, 0, 0, 0));
  const end = new Date(Date.UTC(year, startMonth + 3, 1, 0, 0, 0));

  const prevStart = new Date(Date.UTC(year, startMonth - 3, 1, 0, 0, 0));
  const prevEnd = new Date(Date.UTC(year, startMonth, 1, 0, 0, 0));

  return { start, end, prevStart, prevEnd };
}

function pctDelta(current: number, previous: number): number {
  if (!previous || !isFinite(previous)) return 0;
  return ((current - previous) / previous) * 100;
}

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const period = (searchParams.get("period") as PeriodType) || "month";
    const whenParam = searchParams.get("when");

    const now = new Date();
    const defaultWhenMonth = `${now.getUTCFullYear()}-${String(
      now.getUTCMonth() + 1
    ).padStart(2, "0")}`;
    const when = whenParam || defaultWhenMonth;

    const { start, end, prevStart, prevEnd } = parseRange(period, when);

    // ── KPI aggregates: current period ──────────────────────────────
    type RawKpis = {
      ordersTotal: bigint | number;
      ordersCompleted: bigint | number;
      ordersPending: bigint | number;
      income: bigint | number;
      debtors: bigint | number;
      clientsServed: bigint | number;
    };

    const [currentKpiRow] = await prisma.$queryRaw<RawKpis[]>`
      SELECT
        COUNT(*) AS ordersTotal,
        SUM(CASE WHEN status IN ('SHIPPED','DELIVERED','REFUNDED') THEN 1 ELSE 0 END) AS ordersCompleted,
        SUM(CASE WHEN status IN ('PENDING','PROCESSING') THEN 1 ELSE 0 END) AS ordersPending,
        COALESCE(SUM(CASE WHEN paymentStatus = 'PAID' THEN totalUgx ELSE 0 END), 0) AS income,
        COALESCE(SUM(CASE WHEN paymentStatus <> 'PAID' THEN totalUgx ELSE 0 END), 0) AS debtors,
        COUNT(DISTINCT customerEmail) AS clientsServed
      FROM \`order\`
      WHERE createdAt >= ${start} AND createdAt < ${end};
    `;

    // Products sold for current period
    type RawProducts = { productsSold: bigint | number };
    const [currentProdRow] = await prisma.$queryRaw<RawProducts[]>`
      SELECT COALESCE(SUM(oi.qty), 0) AS productsSold
      FROM orderitem oi
      JOIN \`order\` o ON oi.orderId = o.id
      WHERE o.createdAt >= ${start} AND o.createdAt < ${end};
    `;

    // Expenses for current period
    type RawExpenses = { expenses: bigint | number };
    const [currentExpRow] = await prisma.$queryRaw<RawExpenses[]>`
      SELECT COALESCE(SUM(amount_ugx * qty), 0) AS expenses
      FROM workshop_expenses
      WHERE expense_date >= ${start} AND expense_date < ${end};
    `;

    // ── KPI aggregates: previous period (for deltas) ────────────────
    const [prevKpiRow] = await prisma.$queryRaw<RawKpis[]>`
      SELECT
        COUNT(*) AS ordersTotal,
        SUM(CASE WHEN status IN ('SHIPPED','DELIVERED','REFUNDED') THEN 1 ELSE 0 END) AS ordersCompleted,
        SUM(CASE WHEN status IN ('PENDING','PROCESSING') THEN 1 ELSE 0 END) AS ordersPending,
        COALESCE(SUM(CASE WHEN paymentStatus = 'PAID' THEN totalUgx ELSE 0 END), 0) AS income,
        COALESCE(SUM(CASE WHEN paymentStatus <> 'PAID' THEN totalUgx ELSE 0 END), 0) AS debtors,
        COUNT(DISTINCT customerEmail) AS clientsServed
      FROM \`order\`
      WHERE createdAt >= ${prevStart} AND createdAt < ${prevEnd};
    `;

    const [prevProdRow] = await prisma.$queryRaw<RawProducts[]>`
      SELECT COALESCE(SUM(oi.qty), 0) AS productsSold
      FROM orderitem oi
      JOIN \`order\` o ON oi.orderId = o.id
      WHERE o.createdAt >= ${prevStart} AND o.createdAt < ${prevEnd};
    `;

    const [prevExpRow] = await prisma.$queryRaw<RawExpenses[]>`
      SELECT COALESCE(SUM(amount_ugx * qty), 0) AS expenses
      FROM workshop_expenses
      WHERE expense_date >= ${prevStart} AND expense_date < ${prevEnd};
    `;

    const cur = currentKpiRow || {
      ordersTotal: 0,
      ordersCompleted: 0,
      ordersPending: 0,
      income: 0,
      debtors: 0,
      clientsServed: 0,
    };
    const prev = prevKpiRow || {
      ordersTotal: 0,
      ordersCompleted: 0,
      ordersPending: 0,
      income: 0,
      debtors: 0,
      clientsServed: 0,
    };

    const curProducts = Number(currentProdRow?.productsSold ?? 0);
    const prevProducts = Number(prevProdRow?.productsSold ?? 0);
    const curExpenses = Number(currentExpRow?.expenses ?? 0);
    const prevExpenses = Number(prevExpRow?.expenses ?? 0);

    const kpis: KPI[] = [
      {
        key: "ordersTotal",
        label: "Total Orders",
        value: Number(cur.ordersTotal ?? 0),
        deltaPct: pctDelta(
          Number(cur.ordersTotal ?? 0),
          Number(prev.ordersTotal ?? 0)
        ),
        hint: "All recorded orders",
      },
      {
        key: "ordersCompleted",
        label: "Completed Orders",
        value: Number(cur.ordersCompleted ?? 0),
        deltaPct: pctDelta(
          Number(cur.ordersCompleted ?? 0),
          Number(prev.ordersCompleted ?? 0)
        ),
        hint: "Fulfilled & paid",
      },
      {
        key: "ordersPending",
        label: "Pending Orders",
        value: Number(cur.ordersPending ?? 0),
        deltaPct: pctDelta(
          Number(cur.ordersPending ?? 0),
          Number(prev.ordersPending ?? 0)
        ),
        hint: "Awaiting action",
      },
      {
        key: "income",
        label: "Income",
        value: Number(cur.income ?? 0),
        deltaPct: pctDelta(Number(cur.income ?? 0), Number(prev.income ?? 0)),
        hint: "Gross revenue",
        currency: true,
      },
      {
        key: "expenses",
        label: "Expenses",
        value: curExpenses,
        deltaPct: pctDelta(curExpenses, prevExpenses),
        hint: "COGS + Ops + Fees",
        currency: true,
      },
      {
        key: "debtors",
        label: "Debtors",
        value: Number(cur.debtors ?? 0),
        deltaPct: pctDelta(Number(cur.debtors ?? 0), Number(prev.debtors ?? 0)),
        hint: "Outstanding receivables",
        currency: true,
      },
      {
        key: "Clients Served",
        label: "Clients Served",
        value: Number(cur.clientsServed ?? 0),
        deltaPct: pctDelta(
          Number(cur.clientsServed ?? 0),
          Number(prev.clientsServed ?? 0)
        ),
        hint: "Unique customers",
      },
      {
        key: "Products Sold",
        label: "Products Sold",
        value: curProducts,
        deltaPct: pctDelta(curProducts, prevProducts),
        hint: "Total items sold",
      },
    ];

    // ── P&L rows: actual income/expenses grouped by day or month ─────
    type RawPL = {
      label: string;
      income: bigint | number;
      expenses: bigint | number;
    };

    let plRows: RawPL[];

    if (period === "month") {
      // group by calendar day within the month
      plRows = await prisma.$queryRaw<RawPL[]>`
        SELECT
          DATE(d) AS label,
          SUM(income) AS income,
          SUM(expenses) AS expenses
        FROM (
          SELECT
            DATE(createdAt) AS d,
            SUM(CASE WHEN paymentStatus = 'PAID' THEN totalUgx ELSE 0 END) AS income,
            0 AS expenses
          FROM \`order\`
          WHERE createdAt >= ${start} AND createdAt < ${end}
          GROUP BY DATE(createdAt)

          UNION ALL

          SELECT
            expense_date AS d,
            0 AS income,
            SUM(amount_ugx * qty) AS expenses
          FROM workshop_expenses
          WHERE expense_date >= ${start} AND expense_date < ${end}
          GROUP BY expense_date
        ) AS t
        GROUP BY DATE(d)
        ORDER BY DATE(d);
      `;
    } else {
      // quarter → group by month (YYYY-MM)
      plRows = await prisma.$queryRaw<RawPL[]>`
        SELECT
          DATE_FORMAT(d, '%Y-%m') AS label,
          SUM(income) AS income,
          SUM(expenses) AS expenses
        FROM (
          SELECT
            createdAt AS d,
            SUM(CASE WHEN paymentStatus = 'PAID' THEN totalUgx ELSE 0 END) AS income,
            0 AS expenses
          FROM \`order\`
          WHERE createdAt >= ${start} AND createdAt < ${end}
          GROUP BY YEAR(createdAt), MONTH(createdAt)

          UNION ALL

          SELECT
            expense_date AS d,
            0 AS income,
            SUM(amount_ugx * qty) AS expenses
          FROM workshop_expenses
          WHERE expense_date >= ${start} AND expense_date < ${end}
          GROUP BY YEAR(expense_date), MONTH(expense_date)
        ) AS t
        GROUP BY DATE_FORMAT(d, '%Y-%m')
        ORDER BY DATE_FORMAT(d, '%Y-%m');
      `;
    }

    const rows: PLEntry[] = plRows.map((r) => {
      const income = Number(r.income ?? 0);
      const expenses = Number(r.expenses ?? 0);
      return {
        label: r.label,
        income,
        expenses,
        net: income - expenses,
      };
    });

    const payload: DashboardResponse = { kpis, rows };
    return NextResponse.json(payload);
  } catch (err) {
    console.error("Dashboard API error", err);
    return NextResponse.json(
      { error: "Failed to load dashboard data" },
      { status: 500 }
    );
  }
}
