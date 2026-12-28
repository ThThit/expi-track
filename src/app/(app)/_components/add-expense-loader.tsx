import { AddExpenseSheet } from "@/app/(app)/_components/add-expense";
import { getFormCategories } from "@/features/expenses/expense-categories";
import { getSession } from "@/lib/session";

/** Loads the signed-in user's categories on the server, then mounts the closed add sheet. */
export async function AddExpenseLoader() {
  const session = await getSession();
  if (!session) return null;
  const categories = await getFormCategories(session.user.id);
  return <AddExpenseSheet categories={categories} />;
}
