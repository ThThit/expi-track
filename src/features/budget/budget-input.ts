import { z } from "zod";
import { parseBahtToSatang } from "@/utils/money";

// What a person types to set their monthly limit. The server checks it with this schema
// before anything is saved. The user and the month never come from the form.

/** ฿10,000,000 a month: far above any real limit, and well inside the integer column. */
export const MAX_BUDGET_SATANG = 1_000_000_000;

/** Baht as typed → whole satang, the same rules as an expense amount. */
export const budgetAmountSchema = z
  .string({ error: "Enter a limit." })
  .trim()
  .min(1, { error: "Enter a limit." })
  .transform((value, ctx) => {
    const satang = parseBahtToSatang(value);
    if (satang === null) {
      ctx.addIssue({ code: "custom", message: "Use a number like 15000 or 15,000." });
      return z.NEVER;
    }
    if (satang <= 0) {
      ctx.addIssue({ code: "custom", message: "The limit must be more than ฿0." });
      return z.NEVER;
    }
    if (satang > MAX_BUDGET_SATANG) {
      ctx.addIssue({ code: "custom", message: "That's more than ฿10,000,000. Check the amount." });
      return z.NEVER;
    }
    return satang;
  });

/** What the limit sheet shows after a save or remove attempt. */
export type BudgetFormState =
  | { status: "idle" }
  | { status: "saved" }
  | { status: "error"; amountError?: string; formError?: string };

export const BUDGET_IDLE: BudgetFormState = { status: "idle" };
