// src/modules/finance/domain/expense.ts

import type { Category } from "@prisma/client";

export type ExpenseCategory = Category;

export type Expense = {
  id: string;
  name: string;
  amountUgx: number;      // converted from BigInt
  category: ExpenseCategory;
  quantity: number;
  expenseDate: Date;
  notes: string | null;
};
