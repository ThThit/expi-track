import "server-only";
import { and, count, eq, gte, inArray, lt, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { user } from "@/lib/db/auth-schema";
import { categories, demoStarts, expenses, monthlyBudgets } from "@/lib/db/schema";
import { buildSampleExpenses, checkSampleExpenses, SAMPLE_CATEGORIES } from "@/features/demo/sample-expenses";
import { bangkokMonthKey } from "@/utils/bangkok-time";
import type { DefaultCategory } from "@/utils/default-categories";

/** A demo account and its data are deleted this long after it was made. */
export const DEMO_LIFETIME_HOURS = 24;

/** At most this many new demos an hour, across all visitors, so the database can't be flooded. */
export const MAX_NEW_DEMOS_PER_HOUR = 30;

/** A demo can be reset at most once in this long, so a held-down button can't churn the database. */
const RESET_INTERVAL_MS = 10_000;

const HOUR = 60 * 60 * 1000;

// The demo's monthly limits, in satang. The sample months total about ฿11,000 to ฿12,500, so
// ฿11,500 from the first month leaves some months over and some under, and the raise to
// ฿13,500 this month shows what's left. Two rows also show that past months keep their own.
const DEMO_FIRST_LIMIT = 1_150_000;
const DEMO_CURRENT_LIMIT = 1_350_000;

// Any constant shared by every demo start: holding it makes "count, then record" one step,
// so two visitors starting at the same moment can't both take the last slot.
const DEMO_START_LOCK = 4_242_001;

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];

/**
 * Removes the data of the given demo users. Categories have no foreign key to the user on
 * purpose (a real user's are kept), so they are deleted here, after the expenses that use them.
 * Only anonymous users are touched, whatever ids are passed.
 */
async function deleteDemoUsers(tx: Tx, userIds: readonly string[]): Promise<void> {
  if (userIds.length === 0) return;
  const demoIds = (
    await tx
      .select({ id: user.id })
      .from(user)
      .where(and(inArray(user.id, [...userIds]), eq(user.isAnonymous, true)))
  ).map((row) => row.id);
  if (demoIds.length === 0) return;
  await tx.delete(expenses).where(inArray(expenses.userId, demoIds));
  await tx.delete(categories).where(inArray(categories.userId, demoIds));
  // Sessions and accounts go with the user (on delete cascade).
  await tx.delete(user).where(and(inArray(user.id, demoIds), eq(user.isAnonymous, true)));
}

// The two functions below look across all users on purpose (the rest of the app filters by
// userId): they only ever select anonymous demo users, or the user-less demo_starts log.

/** Deletes demo accounts older than DEMO_LIFETIME_HOURS. Real accounts are never touched. */
export async function deleteExpiredDemos(now = new Date()): Promise<void> {
  const cutoff = new Date(now.getTime() - DEMO_LIFETIME_HOURS * HOUR);
  await db.transaction(async (tx) => {
    const expired = await tx
      .select({ id: user.id })
      .from(user)
      .where(and(eq(user.isAnonymous, true), lt(user.createdAt, cutoff)));
    await deleteDemoUsers(
      tx,
      expired.map((row) => row.id),
    );
  });
}

/**
 * Takes one of the hour's MAX_NEW_DEMOS_PER_HOUR demo starts. false when none are left.
 * Starts are logged apart from the demos, so leaving a demo doesn't give its slot back.
 */
export async function reserveDemoStart(now = new Date()): Promise<boolean> {
  return db.transaction(async (tx) => {
    await tx.execute(sql`select pg_advisory_xact_lock(${DEMO_START_LOCK})`);
    await tx.delete(demoStarts).where(lt(demoStarts.startedAt, new Date(now.getTime() - DEMO_LIFETIME_HOURS * HOUR)));
    const [row] = await tx
      .select({ made: count() })
      .from(demoStarts)
      .where(gte(demoStarts.startedAt, new Date(now.getTime() - HOUR)));
    if ((row?.made ?? 0) >= MAX_NEW_DEMOS_PER_HOUR) return false;
    await tx.insert(demoStarts).values({ startedAt: now });
    return true;
  });
}

/**
 * Gives a demo user a fresh set of made-up expenses: everything they had is replaced.
 * Refuses a real user, so a bug elsewhere can never wipe a real account.
 * With `reset`, does nothing ("too-soon") if the account was filled under RESET_INTERVAL_MS ago.
 */
export async function fillDemoAccount(
  userId: string,
  { now = new Date(), reset = false }: { now?: Date; reset?: boolean } = {},
): Promise<"filled" | "too-soon"> {
  const rows = buildSampleExpenses(now);
  checkSampleExpenses(rows);
  return db.transaction(async (tx) => {
    // The row lock also makes two resets at once run one after the other.
    const [owner] = await tx
      .select({ isAnonymous: user.isAnonymous, updatedAt: user.updatedAt })
      .from(user)
      .where(eq(user.id, userId))
      .for("update");
    if (owner?.isAnonymous !== true) throw new Error("Only a demo account can be filled with sample data.");
    if (reset && now.getTime() - owner.updatedAt.getTime() < RESET_INTERVAL_MS) return "too-soon";
    // updatedAt marks the last fill, for the reset interval above.
    await tx.update(user).set({ updatedAt: now }).where(eq(user.id, userId));

    await tx.delete(expenses).where(eq(expenses.userId, userId));
    await tx.delete(categories).where(eq(categories.userId, userId));
    await tx.delete(monthlyBudgets).where(eq(monthlyBudgets.userId, userId));
    const made = await tx
      .insert(categories)
      // sample-expenses.ts keeps its own list (the seed script runs it with no imports);
      // satisfies makes the build fail if it ever names a category the defaults don't have.
      .values((SAMPLE_CATEGORIES satisfies readonly DefaultCategory[]).map((name) => ({ userId, name })))
      .returning({ id: categories.id, name: categories.name });
    const idByName = new Map(made.map((category) => [category.name, category.id]));

    await tx.insert(expenses).values(
      rows.map((row) => {
        const categoryId = idByName.get(row.category);
        if (!categoryId) throw new Error(`Missing sample category ${row.category}`);
        return {
          userId,
          amount: row.amount,
          paidAt: row.paidAt,
          note: row.note,
          categoryId,
          refId: row.refId,
          source: row.source,
        };
      }),
    );

    const currentMonth = bangkokMonthKey(now);
    const firstMonth = rows.reduce((earliest, row) => (row.dayKey < earliest ? row.dayKey : earliest), currentMonth).slice(0, 7);
    await tx.insert(monthlyBudgets).values(
      firstMonth === currentMonth
        ? [{ userId, startsMonth: currentMonth, amount: DEMO_CURRENT_LIMIT }]
        : [
            { userId, startsMonth: firstMonth, amount: DEMO_FIRST_LIMIT },
            { userId, startsMonth: currentMonth, amount: DEMO_CURRENT_LIMIT },
          ],
    );
    return "filled";
  });
}

/** Deletes one demo user and all their data. Does nothing for a real user. */
export async function deleteDemoAccount(userId: string): Promise<void> {
  await db.transaction((tx) => deleteDemoUsers(tx, [userId]));
}
