import "server-only";
import { and, asc, eq, or } from "drizzle-orm";
import { db } from "@/lib/db";
import { categories } from "@/lib/db/schema";

/** The categories every user starts with (CLAUDE.md), in the order the form shows them. */
const DEFAULT_CATEGORIES = ["Food", "Transport", "Shopping", "Bills", "Health", "Fun", "Travel", "Other"];

export type FormCategory = { id: string; name: string };

/**
 * The categories the expense form offers: the user's active ones, plus `keepId` (an
 * edited expense's own category) even when archived. A user with none yet gets the
 * defaults, so the first expense always has something to pick.
 */
export async function getFormCategories(userId: string, keepId?: string): Promise<FormCategory[]> {
  const load = () =>
    db
      .select({ id: categories.id, name: categories.name })
      .from(categories)
      .where(
        and(
          eq(categories.userId, userId),
          keepId ? or(eq(categories.archived, false), eq(categories.id, keepId)) : eq(categories.archived, false),
        ),
      )
      .orderBy(asc(categories.createdAt), asc(categories.name));

  const found = await load();
  if (found.length > 0) return found;

  // ON CONFLICT DO NOTHING: two first visits at once can't create duplicates (unique on user + name).
  await db
    .insert(categories)
    .values(DEFAULT_CATEGORIES.map((name) => ({ userId, name })))
    .onConflictDoNothing();
  return load();
}
