import { z } from "zod";
import { expenseInputSchema, type ExpenseInput } from "@/features/expenses/expense-input";

export type ExpenseField = "amount" | "paidAt" | "note" | "categoryId";

/** What the add and edit forms show after a save or delete attempt. */
export type ExpenseFormState =
  | { status: "idle" }
  | { status: "saved"; expenseId: string }
  | { status: "deleted" }
  | {
      status: "error";
      /** One message per field, shown under that field. */
      fieldErrors: Partial<Record<ExpenseField, string>>;
      /** A message for the whole form, when it isn't about one field. */
      formError?: string;
    };

export const IDLE: ExpenseFormState = { status: "idle" };

export function formError(message: string): ExpenseFormState {
  return { status: "error", fieldErrors: {}, formError: message };
}

/**
 * Reads only the four known fields from the form and checks them with the schema.
 * Anything else the browser sends (a userId, a source) is never looked at.
 */
export function readExpenseForm(
  formData: FormData,
): { ok: true; input: ExpenseInput } | { ok: false; state: ExpenseFormState } {
  const parsed = expenseInputSchema.safeParse({
    amount: formData.get("amount") ?? undefined,
    paidAt: formData.get("paidAt") ?? undefined,
    note: formData.get("note") ?? undefined,
    categoryId: formData.get("categoryId") ?? undefined,
  });
  if (parsed.success) return { ok: true, input: parsed.data };
  const { fieldErrors } = z.flattenError(parsed.error);
  return {
    ok: false,
    state: {
      status: "error",
      fieldErrors: {
        amount: fieldErrors.amount?.[0],
        paidAt: fieldErrors.paidAt?.[0],
        note: fieldErrors.note?.[0],
        categoryId: fieldErrors.categoryId?.[0],
      },
    },
  };
}

/** The id of the expense being edited or deleted, from the form's hidden field. */
export const expenseIdSchema = z.uuid();
