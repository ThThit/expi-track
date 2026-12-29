import "server-only";
import { and, asc, count, desc, eq, gte, ilike, lt, sql, type SQL } from "drizzle-orm";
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
  categoryId: string;
  category: string;
  source: "claude" | "manual";
};

/** Which expenses a list covers: one Bangkok month, or a search of notes in every month. */
export type ExpenseScope = { kind: "month"; monthKey: string } | { kind: "search"; query: string };

/** A search shows at most this many matches, newest first. */
export const SEARCH_LIMIT = 200;

// userId always comes from the server session (the caller passes session.user.id),
// never from the request. Every query below filters by it.

/** In LIKE patterns \ % and _ are special; a search for "50%" should find "50%". */
function escapeLike(text: string): string {
  return text.replace(/[\\%_]/g, (char) => `\\${char}`);
}

function scopeCondition(scope: ExpenseScope): SQL | undefined {
  if (scope.kind === "month") {
    const { start, end } = bangkokMonthRange(scope.monthKey);
    return and(gte(expenses.paidAt, start), lt(expenses.paidAt, end));
  }
  // The note is compared the way the search was cleaned (runs of spaces as one), so a note
  // saved with a double space still matches. The stored note is never changed: only this
  // comparison is. The term is a bound parameter, never part of the SQL text.
  const note = sql`regexp_replace(${expenses.note}, '[[:space:]]+', ' ', 'g')`;
  return ilike(note, `%${escapeLike(scope.query)}%`);
}

const expenseColumns = {
  id: expenses.id,
  amount: expenses.amount,
  paidAt: expenses.paidAt,
  note: expenses.note,
  categoryId: expenses.categoryId,
  category: categories.name,
  source: expenses.source,
};

/**
 * The user's expenses in a scope, newest first, optionally in one category. A search stops
 * at SEARCH_LIMIT; `truncated` says there were more.
 */
export async function findExpenses(
  userId: string,
  scope: ExpenseScope,
  categoryId: string | null,
): Promise<{ expenses: ExpenseItem[]; truncated: boolean }> {
  const limit = scope.kind === "search" ? SEARCH_LIMIT : undefined;
  const query = db
    .select(expenseColumns)
    .from(expenses)
    .innerJoin(
      categories,
      and(eq(categories.id, expenses.categoryId), eq(categories.userId, expenses.userId)),
    )
    .where(
      and(
        eq(expenses.userId, userId),
        scopeCondition(scope),
        categoryId ? eq(expenses.categoryId, categoryId) : undefined,
      ),
    )
    // id breaks ties, so two expenses paid in the same second keep their order.
    .orderBy(desc(expenses.paidAt), desc(expenses.id));
  // One more than the limit tells us whether anything was cut off.
  const rows = limit === undefined ? await query : await query.limit(limit + 1);
  return limit !== undefined && rows.length > limit
    ? { expenses: rows.slice(0, limit), truncated: true }
    : { expenses: rows, truncated: false };
}

/** The user's expenses in one Bangkok month, newest first. */
export async function getMonthExpenses(userId: string, monthKey: string): Promise<ExpenseItem[]> {
  const result = await findExpenses(userId, { kind: "month", monthKey }, null);
  return result.expenses;
}

/** One of the user's categories with how much of a scope falls in it. */
export type CategoryCount = { id: string; name: string; count: number; total: number };

/**
 * Every one of the user's categories, archived ones too, with its count and total in the
 * scope (0 when it has none there). Sorted by name; the page picks the order it shows.
 */
export async function getCategoryCounts(userId: string, scope: ExpenseScope): Promise<CategoryCount[]> {
  return db
    .select({
      id: categories.id,
      name: categories.name,
      count: count(expenses.id),
      // sum() of integers is bigint, which pg returns as text. Number() is exact up to
      // 2^53 satang (about ฿90 trillion).
      total: sql<number>`coalesce(sum(${expenses.amount}), 0)`.mapWith(Number),
    })
    .from(categories)
    // The scope goes in the join, not the WHERE, so a category with nothing in it stays (count 0).
    .leftJoin(
      expenses,
      and(
        eq(expenses.categoryId, categories.id),
        eq(expenses.userId, categories.userId),
        scopeCondition(scope),
      ),
    )
    .where(eq(categories.userId, userId))
    .groupBy(categories.id, categories.name)
    .orderBy(asc(categories.name));
}

/** The user's total for one Bangkok month, in satang. */
export async function getMonthTotal(userId: string, monthKey: string): Promise<number> {
  const [row] = await db
    .select({
      total: sql<number>`coalesce(sum(${expenses.amount}), 0)`.mapWith(Number),
    })
    .from(expenses)
    .where(and(eq(expenses.userId, userId), scopeCondition({ kind: "month", monthKey })));
  return row?.total ?? 0;
}

/** Every Bangkok month ("YYYY-MM") the user has an expense in, oldest first. */
export type MonthTotal = { month: string; total: number };

/**
 * Every Bangkok month with at least one expense, oldest first, with what was spent in it
 * (satang). Months with nothing spent are left out.
 */
export async function getMonthTotals(userId: string): Promise<MonthTotal[]> {
  const month = sql<string>`to_char(${expenses.paidAt} at time zone 'Asia/Bangkok', 'YYYY-MM')`;
  // sum() of an integer column is a bigint, which arrives as text: read it as a number.
  const total = sql<number>`sum(${expenses.amount})`.mapWith(Number);
  return db
    .select({ month, total })
    .from(expenses)
    .where(eq(expenses.userId, userId))
    .groupBy(month)
    .orderBy(month);
}
