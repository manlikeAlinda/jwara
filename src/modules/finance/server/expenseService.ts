// src/modules/finance/server/expenseService.ts

import { prisma } from "@/lib/db";
import type { Expense } from "../domain/expense";
import type { Category } from "@prisma/client";

export async function listExpenses(): Promise<Expense[]> {
  const rows = await prisma.workshopExpense.findMany({
    orderBy: { expense_date: "desc" },
  });

  return rows.map((row) => ({
    id: row.id,
    name: row.name,
    amountUgx: Number(row.amount_ugx),
    category: row.category as Category,
    quantity: row.qty,
    expenseDate: row.expense_date,
    notes: row.notes,
  }));
}
