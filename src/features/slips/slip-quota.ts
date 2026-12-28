import "server-only";
import { and, count, eq, gte, lt } from "drizzle-orm";
import { db } from "@/lib/db";
import { user } from "@/lib/db/auth-schema";
import { slipReads } from "@/lib/db/schema";

// The per-user cap on slip reads (CLAUDE.md: limit uploads per user). The browser already
// reads at most 20 per batch; this is the limit the server enforces, so a looping bug or a
// stolen session can't run up the Claude bill.

/** Reads allowed in any rolling 24 hours: three full batches of 20. */
export const DAILY_SLIP_READS = 60;

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Takes one read from the user's allowance, before Claude is called. false when the
 * last 24 hours already hold DAILY_SLIP_READS. Locking the user's row makes the count and
 * the insert one step, so reads sent at the same moment can't each slip under the cap.
 * A read that then fails still counts: Claude may already have billed it.
 */
export async function reserveSlipRead(userId: string, now = new Date()): Promise<boolean> {
  const since = new Date(now.getTime() - DAY_MS);
  return db.transaction(async (tx) => {
    await tx.select({ id: user.id }).from(user).where(eq(user.id, userId)).for("update");
    // Older rows are never needed again.
    await tx.delete(slipReads).where(and(eq(slipReads.userId, userId), lt(slipReads.readAt, since)));
    const [row] = await tx
      .select({ used: count() })
      .from(slipReads)
      .where(and(eq(slipReads.userId, userId), gte(slipReads.readAt, since)));
    if ((row?.used ?? 0) >= DAILY_SLIP_READS) return false;
    await tx.insert(slipReads).values({ userId, readAt: now });
    return true;
  });
}
