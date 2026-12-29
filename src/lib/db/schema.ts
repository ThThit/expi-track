import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  foreignKey,
  index,
  integer,
  pgTable,
  text,
  timestamp,
  unique,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { user } from "./auth-schema";

// Every time column stores an exact instant (UTC). Bangkok grouping happens in queries.
const createdAt = () =>
  timestamp("created_at", { withTimezone: true }).notNull().defaultNow();

export const categories = pgTable(
  "categories",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    // No foreign key on purpose: deleting a user keeps their categories.
    userId: text("user_id").notNull(),
    name: text("name").notNull(),
    archived: boolean("archived").notNull().default(false),
    createdAt: createdAt(),
  },
  (t) => [
    // lower(name): Food and food count as the same name. The name is stored as typed.
    uniqueIndex("categories_user_name_uq").on(t.userId, sql`lower(${t.name})`),
    // Lets expenses point at (user_id, id), so an expense can only use its owner's categories.
    unique("categories_user_id_uq").on(t.userId, t.id),
  ],
);

export const expenses = pgTable(
  "expenses",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    // cascade: deleting a user deletes their expenses.
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    // Whole satang: ฿45.50 is 4550. Never a float.
    amount: integer("amount").notNull(),
    paidAt: timestamp("paid_at", { withTimezone: true }).notNull(),
    note: text("note"),
    categoryId: uuid("category_id").notNull(),
    refId: text("ref_id"),
    source: text("source", { enum: ["claude", "manual"] }).notNull(),
    createdAt: createdAt(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (t) => [
    check("expenses_amount_positive", sql`${t.amount} > 0`),
    check("expenses_source_valid", sql`${t.source} in ('claude', 'manual')`),
    // The category must belong to the same user as the expense.
    // restrict: the database refuses to delete a category that expenses still use.
    foreignKey({
      name: "expenses_user_category_fk",
      columns: [t.userId, t.categoryId],
      foreignColumns: [categories.userId, categories.id],
    }).onDelete("restrict"),
    // Postgres treats NULLs as distinct, so many expenses can have no refId.
    uniqueIndex("expenses_user_ref_uq").on(t.userId, t.refId),
    index("expenses_user_paid_idx").on(t.userId, t.paidAt),
  ],
);

/**
 * A monthly spending limit, one row per change. A row holds from its month on, until a
 * later row takes over, so changing the limit never rewrites how a past month looked.
 * A null amount means "no limit from this month on".
 */
export const monthlyBudgets = pgTable(
  "monthly_budgets",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    // cascade: deleting a user deletes their limits.
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    // The Bangkok month the limit starts in, "2027-01". Set by the server, never typed.
    startsMonth: text("starts_month").notNull(),
    // Whole satang, like expenses. null: no limit.
    amount: integer("amount"),
    createdAt: createdAt(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (t) => [
    check("monthly_budgets_amount_positive", sql`${t.amount} is null or ${t.amount} > 0`),
    check("monthly_budgets_month_valid", sql`${t.startsMonth} ~ '^[0-9]{4}-(0[1-9]|1[0-2])$'`),
    // One row per user and month. Also the index the "latest row up to this month" lookup uses.
    uniqueIndex("monthly_budgets_user_month_uq").on(t.userId, t.startsMonth),
  ],
);

export type Category = typeof categories.$inferSelect;
export type NewCategory = typeof categories.$inferInsert;
export type Expense = typeof expenses.$inferSelect;
export type NewExpense = typeof expenses.$inferInsert;

// One row per demo started, kept when the demo itself is deleted, so the hourly limit
// counts starts (leaving and starting again doesn't free a slot). No user id: nothing
// here says who started it. Rows older than a day are deleted when a demo starts.
export const demoStarts = pgTable(
  "demo_starts",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    startedAt: timestamp("started_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("demo_starts_started_idx").on(t.startedAt)],
);

/**
 * One row each time a slip is sent to Claude, so reads per user can be capped
 * (features/slips/slip-quota.ts). Only who and when: never the slip or what it said.
 */
export const slipReads = pgTable(
  "slip_reads",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    // cascade: deleting a user deletes their read log.
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    readAt: timestamp("read_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("slip_reads_user_read_idx").on(t.userId, t.readAt)],
);
