import "server-only";
import { and, desc, eq, gte, lt, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { categories, expenses } from "@/lib/db/schema";
import { bangkokMonthRange } from "@/utils/bangkok-time";

/** One expense as the pages show it, with its category's name. */
export type ExpenseItem = {
  id: string;
  /** Whole satang: 5000 is ฿50.00. */
  amount: number;
  /** UTC. Group by day and month in Bangkok time. */
  paidAt: Date;
  note: string | null;
  category: string;
  source: "claude" | "manual";
};

// userId always comes from the server session (the caller passes session.user.id),
// never from the request. Every query below filters by it.

/** The user's expenses in one Bangkok month, newest first. */
export async function getMonthExpenses(userId: string, monthKey: string): Promise<ExpenseItem[]> {
  const { start, end } = bangkokMonthRange(monthKey);
  return db
    .select({
      id: expenses.id,
      amount: expenses.amount,
      paidAt: expenses.paidAt,
      note: expenses.note,
      category: categories.name,
      source: expenses.source,
    })
    .from(expenses)
    .innerJoin(
      categories,
      and(eq(categories.id, expenses.categoryId), eq(categories.userId, expenses.userId)),
    )
    .where(and(eq(expenses.userId, userId), gte(expenses.paidAt, start), lt(expenses.paidAt, end)))
    .orderBy(desc(expenses.paidAt));
}

/** The user's total for one Bangkok month, in satang. */
export async function getMonthTotal(userId: string, monthKey: string): Promise<number> {
  const { start, end } = bangkokMonthRange(monthKey);
  const [row] = await db
    .select({
      // sum() of integers is bigint, which pg returns as text. Number() is exact up to
      // 2^53 satang (about ฿90 trillion), so no 32-bit cast that could overflow.
      total: sql<number>`coalesce(sum(${expenses.amount}), 0)`.mapWith(Number),
    })
    .from(expenses)
    .where(and(eq(expenses.userId, userId), gte(expenses.paidAt, start), lt(expenses.paidAt, end)));
  return row?.total ?? 0;
}

/** Every Bangkok month ("YYYY-MM") the user has an expense in, oldest first. */
export async function getExpenseMonths(userId: string): Promise<string[]> {
  const month = sql<string>`to_char(${expenses.paidAt} at time zone 'Asia/Bangkok', 'YYYY-MM')`;
  const rows = await db
    .selectDistinct({ month })
    .from(expenses)
    .where(eq(expenses.userId, userId))
    .orderBy(month);
  return rows.map((row) => row.month);
}
