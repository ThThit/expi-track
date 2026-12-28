import "server-only";
import { and, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { expenses } from "@/lib/db/schema";

export type EditableExpense = {
  id: string;
  amount: number;
  paidAt: Date;
  note: string | null;
  categoryId: string;
  source: "claude" | "manual";
};

/** One of the user's expenses, or null when it doesn't exist or belongs to someone else. */
export async function getExpense(userId: string, expenseId: string): Promise<EditableExpense | null> {
  const [row] = await db
    .select({
      id: expenses.id,
      amount: expenses.amount,
      paidAt: expenses.paidAt,
      note: expenses.note,
      categoryId: expenses.categoryId,
      source: expenses.source,
    })
    .from(expenses)
    .where(and(eq(expenses.id, expenseId), eq(expenses.userId, userId)))
    .limit(1);
  return row ?? null;
}
