"use server";

import { and, count, eq } from "drizzle-orm";
import { refresh, revalidatePath } from "next/cache";
import { formError, readExpenseForm, type ExpenseFormState } from "@/features/expenses/expense-form-state";
import { db } from "@/lib/db";
import { user } from "@/lib/db/auth-schema";
import { categories, expenses } from "@/lib/db/schema";
import { DEMO_MAX_EXPENSES, isDemoUser } from "@/lib/demo";
import { getSession } from "@/lib/session";

/**
 * Saves one expense typed by hand, for the signed-in user.
 * Shaped for useActionState: (previous state, form data) → next state.
 */
export async function createExpense(
  _previous: ExpenseFormState,
  formData: FormData,
): Promise<ExpenseFormState> {
  // 1. The user comes from the session cookie, never from the form.
  const session = await getSession();
  if (!session) return formError("You're signed out. Sign in again to save.");
  const userId = session.user.id;

  // 2. Only the four known fields are read, then checked (expense-input.ts).
  const read = readExpenseForm(formData);
  if (!read.ok) return read.state;
  const input = read.input;

  // 3. The category must be this user's, and not archived. The database's
  //    (user_id, category_id) foreign key enforces ownership too; this gives a clear message.
  const [category] = await db
    .select({ id: categories.id })
    .from(categories)
    .where(
      and(
        eq(categories.id, input.categoryId),
        eq(categories.userId, userId),
        eq(categories.archived, false),
      ),
    )
    .limit(1);
  if (!category) {
    return { status: "error", fieldErrors: { categoryId: "Pick one of your categories." } };
  }

  // 4. Save. Amount is already whole satang and paidAt a UTC instant.
  //    A demo account has a ceiling, so a visitor can't fill the database. Locking the
  //    user's row makes the count and the insert one step, so saves sent at the same
  //    moment can't each slip under it.
  const demo = isDemoUser(session.user);
  let expenseId: string;
  try {
    const saved = await db.transaction(async (tx) => {
      if (demo) {
        await tx.select({ id: user.id }).from(user).where(eq(user.id, userId)).for("update");
        const [held] = await tx.select({ total: count() }).from(expenses).where(eq(expenses.userId, userId));
        if ((held?.total ?? 0) >= DEMO_MAX_EXPENSES) return null;
      }
      const [row] = await tx
        .insert(expenses)
        .values({
          userId,
          amount: input.amount,
          paidAt: input.paidAt,
          note: input.note,
          categoryId: category.id,
          source: "manual",
        })
        .returning({ id: expenses.id });
      return row.id;
    });
    if (saved === null) {
      return formError(`The demo holds up to ${DEMO_MAX_EXPENSES} expenses. Reset it to start over.`);
    }
    expenseId = saved;
  } catch {
    // No details to the browser: they could leak database internals.
    return formError("Couldn't save the expense. Try again.");
  }

  // 5. Show it: re-render the page the form is on, and drop stale copies of the others.
  revalidatePath("/home");
  revalidatePath("/expenses");
  refresh();
  return { status: "saved", expenseId };
}
