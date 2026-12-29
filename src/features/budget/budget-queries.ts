import "server-only";
import { and, asc, desc, eq, lte } from "drizzle-orm";
import { db } from "@/lib/db";
import { monthlyBudgets } from "@/lib/db/schema";

/**
 * The limit that holds in a Bangkok month ("2026-12"), in satang: the latest change made
 * in that month or before it. null when there is none, or the latest change removed it.
 * Month keys are zero-padded, so comparing them as text puts them in date order.
 */
export async function getMonthBudget(userId: string, monthKey: string): Promise<number | null> {
  const [row] = await db
    .select({ amount: monthlyBudgets.amount })
    .from(monthlyBudgets)
    .where(and(eq(monthlyBudgets.userId, userId), lte(monthlyBudgets.startsMonth, monthKey)))
    .orderBy(desc(monthlyBudgets.startsMonth))
    .limit(1);
  return row?.amount ?? null;
}

export type BudgetChange = { startsMonth: string; amount: number | null };

/** Every limit change for the user, oldest first. A null amount removed the limit. */
export async function getBudgetChanges(userId: string): Promise<BudgetChange[]> {
  return db
    .select({ startsMonth: monthlyBudgets.startsMonth, amount: monthlyBudgets.amount })
    .from(monthlyBudgets)
    .where(eq(monthlyBudgets.userId, userId))
    .orderBy(asc(monthlyBudgets.startsMonth));
}
