// src/app/api/expenses/route.ts
import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { customAlphabet } from "nanoid";

/* ──────────────────────────────────────────────────────────────────────────
   Local types (no dependency on generated types to unblock compilation)
   ────────────────────────────────────────────────────────────────────────── */

const CATEGORY_VALUES = [
  "Operations",
  "Shipping",
  "Packaging",
  "Marketing",
  "Salaries",
  "Utilities",
  "Other",
] as const;

type Category = (typeof CATEGORY_VALUES)[number];

type DBRow = {
  id: string;
  name: string;
  category: Category | string; // accept string during runtime, narrowed in mapper
  amount_ugx: bigint | number | string;
  qty: number;
  expense_date: Date | string;
};

/* ──────────────────────────────────────────────────────────────────────────
   Zod schema for payload validation
   ────────────────────────────────────────────────────────────────────────── */
const ExpenseSchema = z.object({
  id: z.string().optional(),
  name: z.string().min(1).max(200).trim(),
  category: z.enum(CATEGORY_VALUES),
  amount: z.number().int().positive(),
  qty: z.number().int().positive(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/), // YYYY-MM-DD
});

/* ──────────────────────────────────────────────────────────────────────────
   Utilities
   ────────────────────────────────────────────────────────────────────────── */

// Generate 21-char id to satisfy @db.Char(21)
const makeId = customAlphabet(
  "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ_abcdefghijklmnopqrstuvwxyz",
  21
);

// Map DB row -> UI row (no `any`)
function mapRow(r: DBRow) {
  const category = String(r.category) as Category;
  const amount =
    typeof r.amount_ugx === "bigint"
      ? Number(r.amount_ugx)
      : typeof r.amount_ugx === "string"
      ? Number(r.amount_ugx)
      : r.amount_ugx;

  const d = r.expense_date instanceof Date ? r.expense_date : new Date(r.expense_date);

  return {
    id: r.id,
    name: r.name,
    category,
    amount,
    qty: r.qty,
    date: d.toISOString().slice(0, 10),
  };
}

/* ──────────────────────────────────────────────────────────────────────────
   Handlers
   ────────────────────────────────────────────────────────────────────────── */

export async function GET() {
  const rows = await prisma.workshopExpense.findMany({
    orderBy: [{ expense_date: "desc" }, { id: "desc" }],
    select: {
      id: true,
      name: true,
      category: true,
      amount_ugx: true,
      qty: true,
      expense_date: true,
    },
  });

  // rows is unknown-typed at compile-time; map through our DBRow shape
  const data = (rows as unknown as DBRow[]).map(mapRow);
  return NextResponse.json({ rows: data });
}

export async function POST(req: Request) {
  const payload = await req.json();
  const parsed = ExpenseSchema.omit({ id: true }).safeParse(payload);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
  }
  const { name, category, amount, qty, date } = parsed.data;

  const created = await prisma.workshopExpense.create({
    data: {
      id: makeId(), // matches CHAR(21)
      name,
      // Prisma accepts the enum value as a string at runtime
      category,
      amount_ugx: BigInt(amount),
      qty,
      expense_date: new Date(`${date}T00:00:00.000Z`),
    },
    select: { id: true },
  });

  return NextResponse.json({ ok: true, id: created.id });
}

export async function PUT(req: Request) {
  const payload = await req.json();
  const parsed = ExpenseSchema.required({ id: true }).safeParse(payload);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
  }
  const { id, name, category, amount, qty, date } = parsed.data;

  await prisma.workshopExpense.update({
    where: { id },
    data: {
      name,
      category,
      amount_ugx: BigInt(amount),
      qty,
      expense_date: new Date(`${date}T00:00:00.000Z`),
    },
  });

  return NextResponse.json({ ok: true });
}

export async function DELETE(req: Request) {
  const id = new URL(req.url).searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Missing id" }, { status: 400 });

  await prisma.workshopExpense.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
