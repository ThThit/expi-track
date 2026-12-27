import { bangkokDayKey } from "@/utils/bangkok-time";
import type { CategoryName, SampleExpense } from "@/app/(app)/_data/sample-expenses";

// Pure helpers. All money math stays in whole satang (integers).

export function sumAmounts(expenses: readonly SampleExpense[]): number {
  return expenses.reduce((total, expense) => total + expense.amount, 0);
}

export type CategoryTotal = { category: CategoryName; total: number; count: number };

/** Category totals, largest first. */
export function totalsByCategory(expenses: readonly SampleExpense[]): CategoryTotal[] {
  const totals = new Map<CategoryName, CategoryTotal>();
  for (const expense of expenses) {
    const entry = totals.get(expense.category) ?? { category: expense.category, total: 0, count: 0 };
    entry.total += expense.amount;
    entry.count += 1;
    totals.set(expense.category, entry);
  }
  return [...totals.values()].sort((a, b) => b.total - a.total);
}

/** Totals for each day of the month (index 0 = day 1), grouped in Bangkok time. */
export function dailyTotals(
  expenses: readonly SampleExpense[],
  monthKey: string,
  days: number,
): number[] {
  const totals = Array.from({ length: days }, () => 0);
  for (const expense of expenses) {
    const key = bangkokDayKey(expense.paidAt);
    if (!key.startsWith(monthKey)) continue;
    totals[Number(key.slice(8, 10)) - 1] += expense.amount;
  }
  return totals;
}

export type DayGroup = { key: string; date: Date; total: number; expenses: SampleExpense[] };

/** Expenses grouped by Bangkok day, newest day and newest expense first. */
export function groupByDay(expenses: readonly SampleExpense[]): DayGroup[] {
  const sorted = [...expenses].sort((a, b) => b.paidAt.getTime() - a.paidAt.getTime());
  const groups: DayGroup[] = [];
  for (const expense of sorted) {
    const key = bangkokDayKey(expense.paidAt);
    const last = groups.at(-1);
    if (last?.key === key) {
      last.expenses.push(expense);
      last.total += expense.amount;
    } else {
      groups.push({ key, date: expense.paidAt, total: expense.amount, expenses: [expense] });
    }
  }
  return groups;
}
