"use server";

import { refresh, revalidatePath } from "next/cache";
import { z } from "zod";
import { budgetAmountSchema, type BudgetFormState } from "@/features/budget/budget-input";
import { db } from "@/lib/db";
import { monthlyBudgets } from "@/lib/db/schema";
import { getSession } from "@/lib/session";
import { bangkokMonthKey } from "@/utils/bangkok-time";

const MONTH_CHANGED = "A new month has started since you opened this. Close it and try again.";

/**
 * The month a change starts in: always the server's current Bangkok month. The form says
 * which month it was showing only so a save made across midnight at a month's end is
 * refused instead of landing in a month the person wasn't looking at. null when they differ.
 */
function monthToChange(formData: FormData): string | null {
  const current = bangkokMonthKey(new Date());
  return formData.get("month") === current ? current : null;
}

/**
 * Records the limit from this month on: one row per user and month, so changing it twice
 * in a month keeps only the last. null removes the limit from this month on. Past months
 * keep the limit they had.
 */
async function recordBudget(userId: string, startsMonth: string, amount: number | null): Promise<void> {
  await db
    .insert(monthlyBudgets)
    .values({ userId, startsMonth, amount })
    .onConflictDoUpdate({
      target: [monthlyBudgets.userId, monthlyBudgets.startsMonth],
      set: { amount, updatedAt: new Date() },
    });
}

function showIt() {
  revalidatePath("/home");
  refresh();
}

/** Saves the monthly limit typed in the sheet. Shaped for useActionState. */
export async function saveMonthlyBudget(_previous: BudgetFormState, formData: FormData): Promise<BudgetFormState> {
  // The user comes from the session cookie, never from the form.
  const session = await getSession();
  if (!session) return { status: "error", formError: "You're signed out. Sign in again to save." };

  const month = monthToChange(formData);
  if (!month) return { status: "error", formError: MONTH_CHANGED };

  // Only the amount and the month are read; anything else the browser sends is ignored.
  const parsed = budgetAmountSchema.safeParse(formData.get("amount") ?? undefined);
  if (!parsed.success) {
    return { status: "error", amountError: z.flattenError(parsed.error).formErrors[0] };
  }

  try {
    await recordBudget(session.user.id, month, parsed.data);
  } catch {
    // No details to the browser: they could leak database internals.
    return { status: "error", formError: "Couldn't save the limit. Try again." };
  }
  showIt();
  return { status: "saved" };
}

/** Removes the monthly limit from this month on. Shaped for useActionState. */
export async function removeMonthlyBudget(_previous: BudgetFormState, formData: FormData): Promise<BudgetFormState> {
  const session = await getSession();
  if (!session) return { status: "error", formError: "You're signed out. Sign in again." };
  const month = monthToChange(formData);
  if (!month) return { status: "error", formError: MONTH_CHANGED };
  try {
    await recordBudget(session.user.id, month, null);
  } catch {
    return { status: "error", formError: "Couldn't remove the limit. Try again." };
  }
  showIt();
  return { status: "saved" };
}
