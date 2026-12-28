import { EditExpenseSheet } from "@/app/(app)/_components/edit-expense-sheet";
import { getExpense } from "@/features/expenses/get-expense";
import { getFormCategories } from "@/features/expenses/expense-categories";
import { getSession } from "@/lib/session";
import { toBangkokInputValue } from "@/utils/bangkok-time";
import { satangToBahtInput } from "@/utils/money";

/**
 * Opens the edit sheet for ?edit=<id>. Loads the expense only if it is the signed-in
 * user's; any other id (someone else's, deleted, made up) shows nothing.
 */
export async function EditExpenseFromUrl({ editId, closeHref }: { editId: string; closeHref: string }) {
  const session = await getSession();
  if (!session) return null;
  const expense = await getExpense(session.user.id, editId);
  if (!expense) return null;
  const categories = await getFormCategories(session.user.id, expense.categoryId);

  return (
    <EditExpenseSheet
      // A different expense is a fresh sheet, not the last one's form state.
      key={expense.id}
      expenseId={expense.id}
      defaults={{
        amount: satangToBahtInput(expense.amount),
        paidAt: toBangkokInputValue(expense.paidAt),
        note: expense.note ?? "",
        categoryId: expense.categoryId,
      }}
      categories={categories}
      maxPaidAt={toBangkokInputValue(new Date())}
      closeHref={closeHref}
      sourceLabel={expense.source === "claude" ? "Read from a slip by Claude" : "Typed by hand"}
    />
  );
}
