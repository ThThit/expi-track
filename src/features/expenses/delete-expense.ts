"use server";

import { and, eq } from "drizzle-orm";
import { refresh, revalidatePath } from "next/cache";
import { expenseIdSchema, formError, type ExpenseFormState } from "@/features/expenses/expense-form-state";
import { db } from "@/lib/db";
import { expenses } from "@/lib/db/schema";
import { getSession } from "@/lib/session";

/** Deletes one of the signed-in user's expenses. Shaped for useActionState. */
export async function deleteExpense(
  _previous: ExpenseFormState,
  formData: FormData,
): Promise<ExpenseFormState> {
  const session = await getSession();
  if (!session) return formError("You're signed out. Sign in again to delete.");

  const id = expenseIdSchema.safeParse(formData.get("id"));
  if (!id.success) return formError("This expense can't be found.");

  // The userId filter makes someone else's expense look like one that isn't there.
  let deleted: { id: string }[];
  try {
    deleted = await db
      .delete(expenses)
      .where(and(eq(expenses.id, id.data), eq(expenses.userId, session.user.id)))
      .returning({ id: expenses.id });
  } catch {
    return formError("Couldn't delete the expense. Try again.");
  }
  if (deleted.length === 0) return formError("This expense can't be found. It may already be deleted.");

  revalidatePath("/home");
  revalidatePath("/expenses");
  refresh();
  return { status: "deleted" };
}
