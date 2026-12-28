"use server";

import { and, eq } from "drizzle-orm";
import { refresh, revalidatePath } from "next/cache";
import {
  expenseIdSchema,
  formError,
  readExpenseForm,
  type ExpenseFormState,
} from "@/features/expenses/expense-form-state";
import { db } from "@/lib/db";
import { categories, expenses } from "@/lib/db/schema";
import { getSession } from "@/lib/session";

/** Saves changes to one of the signed-in user's expenses. Shaped for useActionState. */
export async function updateExpense(
  _previous: ExpenseFormState,
  formData: FormData,
): Promise<ExpenseFormState> {
  const session = await getSession();
  if (!session) return formError("You're signed out. Sign in again to save.");
  const userId = session.user.id;

  const id = expenseIdSchema.safeParse(formData.get("id"));
  if (!id.success) return formError("This expense can't be found.");

  const read = readExpenseForm(formData);
  if (!read.ok) return read.state;
  const input = read.input;

  // The expense must be this user's. Someone else's id looks exactly like a missing one.
  const [current] = await db
    .select({ categoryId: expenses.categoryId })
    .from(expenses)
    .where(and(eq(expenses.id, id.data), eq(expenses.userId, userId)))
    .limit(1);
  if (!current) return formError("This expense can't be found. It may have been deleted.");

  // The category must be this user's: an active one, or the one the expense already has.
  const [category] = await db
    .select({ id: categories.id, archived: categories.archived })
    .from(categories)
    .where(and(eq(categories.id, input.categoryId), eq(categories.userId, userId)))
    .limit(1);
  if (!category || (category.archived && category.id !== current.categoryId)) {
    return { status: "error", fieldErrors: { categoryId: "Pick one of your categories." } };
  }

  // source and refId stay as they were: they record where the expense came from.
  try {
    await db
      .update(expenses)
      .set({ amount: input.amount, paidAt: input.paidAt, note: input.note, categoryId: category.id })
      .where(and(eq(expenses.id, id.data), eq(expenses.userId, userId)));
  } catch {
    return formError("Couldn't save the changes. Try again.");
  }

  revalidatePath("/home");
  revalidatePath("/expenses");
  refresh();
  return { status: "saved", expenseId: id.data };
}
