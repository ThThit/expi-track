"use server";

import { and, eq, inArray } from "drizzle-orm";
import { refresh, revalidatePath } from "next/cache";
import { z } from "zod";
import type { ExpenseField } from "@/features/expenses/expense-form-state";
import { expenseInputSchema, type ExpenseInput } from "@/features/expenses/expense-input";
import { db } from "@/lib/db";
import { categories, expenses } from "@/lib/db/schema";
import { isDemoUser } from "@/lib/demo";
import { getSession } from "@/lib/session";

// "Save all" on the Read slips screen: saves the confirmed slip rows for the signed-in user.
// Every row goes through the same checks as an expense typed by hand (expense-input.ts),
// with source "claude" and its refId. Rows that pass are saved in one transaction; a refId
// already saved, or repeated in the same list, is skipped and reported, never saved twice.

/** CLAUDE.md: the most slips per upload, so the most rows per save. */
const MAX_ROWS = 20;

/** The bank's transaction reference, as read-slip.ts accepts it. */
const refIdSchema = z.string().regex(/^[A-Za-z0-9-]{4,64}$/).nullable();

/** One row as the browser sends it. Only these fields are read; nothing else is trusted. */
const rowSchema = z.object({
  key: z.string().min(1).max(64),
  amount: z.string().max(32),
  paidAt: z.string().max(32),
  note: z.string().max(400),
  categoryId: z.string().max(64),
  refId: z.string().max(80).nullable(),
});

export type SlipSaveRow = z.infer<typeof rowSchema>;

export type SlipSaveOutcome =
  | { key: string; status: "saved" }
  /** "saved": already in the user's expenses. "list": the same slip appears earlier in this list. */
  | { key: string; status: "duplicate"; where: "saved" | "list" }
  | { key: string; status: "invalid"; fieldErrors: Partial<Record<ExpenseField, string>>; message?: string };

export type SaveSlipsResult = { ok: true; outcomes: SlipSaveOutcome[] } | { ok: false; error: string };

type Ready = { key: string; input: ExpenseInput; refId: string | null };

export async function saveSlipExpenses(rows: unknown): Promise<SaveSlipsResult> {
  // 1. The user comes from the session cookie, never from the request.
  const session = await getSession();
  if (!session) return { ok: false, error: "You're signed out. Sign in again to save." };
  // Demo visitors can't read slips, so a "claude" expense from one can only be forged.
  if (isDemoUser(session.user)) return { ok: false, error: "Slip saving is off in the demo." };
  const userId = session.user.id;

  const parsedRows = z.array(rowSchema).min(1).max(MAX_ROWS).safeParse(rows);
  if (!parsedRows.success) {
    return { ok: false, error: `Nothing to save, or more than ${MAX_ROWS} slips. Nothing was saved.` };
  }
  // Each outcome is matched to its row by key, so keys must be unique.
  if (new Set(parsedRows.data.map((row) => row.key)).size !== parsedRows.data.length) {
    return { ok: false, error: "Something went wrong with the list. Nothing was saved. Try again." };
  }

  // 2. Check every row on its own, so one bad row never blocks the others.
  const owned = await db
    .select({ id: categories.id })
    .from(categories)
    .where(and(eq(categories.userId, userId), eq(categories.archived, false)));
  const ownedIds = new Set(owned.map((c) => c.id));

  const outcomes = new Map<string, SlipSaveOutcome>();
  const ready: Ready[] = [];
  const seenRefIds = new Set<string>();

  for (const row of parsedRows.data) {
    const parsed = expenseInputSchema.safeParse({
      amount: row.amount,
      paidAt: row.paidAt,
      note: row.note,
      categoryId: row.categoryId,
    });
    if (!parsed.success) {
      const { fieldErrors } = z.flattenError(parsed.error);
      outcomes.set(row.key, {
        key: row.key,
        status: "invalid",
        fieldErrors: {
          amount: fieldErrors.amount?.[0],
          paidAt: fieldErrors.paidAt?.[0],
          note: fieldErrors.note?.[0],
          categoryId: fieldErrors.categoryId?.[0],
        },
      });
      continue;
    }
    if (!ownedIds.has(parsed.data.categoryId)) {
      outcomes.set(row.key, { key: row.key, status: "invalid", fieldErrors: { categoryId: "Pick one of your categories." } });
      continue;
    }
    const refId = refIdSchema.safeParse(row.refId?.trim() || null);
    if (!refId.success) {
      outcomes.set(row.key, {
        key: row.key,
        status: "invalid",
        fieldErrors: {},
        message: "This slip's reference looks wrong. Remove it and read it again.",
      });
      continue;
    }
    // The same slip twice in one list: the first one counts.
    if (refId.data && seenRefIds.has(refId.data)) {
      outcomes.set(row.key, { key: row.key, status: "duplicate", where: "list" });
      continue;
    }
    if (refId.data) seenRefIds.add(refId.data);
    ready.push({ key: row.key, input: parsed.data, refId: refId.data });
  }

  // 3. Save the rows that passed, together. A refId already saved is skipped, and
  //    ON CONFLICT catches one saved by another request in the same moment.
  if (ready.length > 0) {
    try {
      const inserted = await db.transaction(async (tx) => {
        const refIds = ready.flatMap((r) => (r.refId ? [r.refId] : []));
        const existing =
          refIds.length > 0
            ? await tx
                .select({ refId: expenses.refId })
                .from(expenses)
                .where(and(eq(expenses.userId, userId), inArray(expenses.refId, refIds)))
            : [];
        const alreadySaved = new Set(existing.map((e) => e.refId));
        const toInsert = ready.filter((r) => !(r.refId && alreadySaved.has(r.refId)));
        if (toInsert.length === 0) return { toInsert, savedRefIds: new Set<string | null>() };

        const rowsBack = await tx
          .insert(expenses)
          .values(
            toInsert.map((r) => ({
              userId,
              amount: r.input.amount,
              paidAt: r.input.paidAt,
              note: r.input.note,
              categoryId: r.input.categoryId,
              refId: r.refId,
              source: "claude" as const,
            })),
          )
          .onConflictDoNothing({ target: [expenses.userId, expenses.refId] })
          .returning({ refId: expenses.refId });
        return { toInsert, savedRefIds: new Set(rowsBack.map((r) => r.refId)) };
      });

      for (const r of ready) {
        // No refId means no conflict was possible, so it was saved.
        const saved = inserted.toInsert.includes(r) && (r.refId === null || inserted.savedRefIds.has(r.refId));
        outcomes.set(r.key, saved ? { key: r.key, status: "saved" } : { key: r.key, status: "duplicate", where: "saved" });
      }
    } catch {
      // No details to the browser: they could leak database internals.
      return { ok: false, error: "Couldn't save. Nothing was saved. Try again." };
    }
  }

  // 4. Show it on the other pages.
  if ([...outcomes.values()].some((o) => o.status === "saved")) {
    revalidatePath("/home");
    revalidatePath("/expenses");
    refresh();
  }
  return { ok: true, outcomes: parsedRows.data.map((row) => outcomes.get(row.key)!) };
}
