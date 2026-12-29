import { z } from "zod";
import { daysInMonth } from "@/utils/bangkok-time";

// ?month=2026-11, ?day=2026-11-14, ?q=coffee and ?category=<id> come from the URL, so anyone
// can type anything. The schema checks them on the server; a bad value falls back instead
// of failing the page.

const FIRST_YEAR = 2000;
const LAST_YEAR = 2100;

/** The longest search the field accepts. A longer ?q= is cut to this. */
export const MAX_SEARCH_LENGTH = 100;

const monthKey = z
  .string()
  .regex(/^\d{4}-(0[1-9]|1[0-2])$/)
  .refine((value) => {
    const year = Number(value.slice(0, 4));
    return year >= FIRST_YEAR && year <= LAST_YEAR;
  });

const dayKey = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .refine((value) => monthKey.safeParse(value.slice(0, 7)).success)
  .refine((value) => {
    const day = Number(value.slice(8));
    return day >= 1 && day <= daysInMonth(value.slice(0, 7));
  });

// Runs of spaces become one, so "iced  coffee" finds "iced coffee".
const searchTerm = z
  .string()
  .transform((value) => value.replace(/\s+/g, " ").trim().slice(0, MAX_SEARCH_LENGTH).trim())
  .pipe(z.string().min(1));

// A repeated param (?month=a&month=b) arrives as an array; anything but one string is ignored.
const expenseSearchParams = z.object({
  month: monthKey.optional().catch(undefined),
  day: dayKey.optional().catch(undefined),
  q: searchTerm.optional().catch(undefined),
  category: z.uuid().optional().catch(undefined),
  edit: z.uuid().optional().catch(undefined),
});

export type ExpenseSelection = {
  /** The month to show, "YYYY-MM": the one asked for, or the current month. */
  monthKey: string;
  /** True when monthKey is the current Bangkok month. */
  isCurrent: boolean;
  /** One day of that month to filter to, or null for the whole month. */
  day: string | null;
  /** Words to find in notes, across every month, or null. */
  query: string | null;
  /** A category id to filter to, or null. Ownership is checked when it is used. */
  categoryId: string | null;
  /** The expense to open for editing (?edit=), or null. Ownership is checked when it loads. */
  editId: string | null;
};

/**
 * Reads the Expenses and Home search params. A missing, malformed or future month is the
 * current month; a day outside the chosen month is dropped.
 */
export function parseExpenseSearchParams(raw: unknown, currentKey: string): ExpenseSelection {
  const params = expenseSearchParams.parse(raw ?? {});
  const monthKey = params.month && params.month < currentKey ? params.month : currentKey;
  const day = params.day?.startsWith(`${monthKey}-`) ? params.day : null;
  return {
    monthKey,
    isCurrent: monthKey === currentKey,
    day,
    query: params.q ?? null,
    categoryId: params.category ?? null,
    editId: params.edit ?? null,
  };
}

/** The ?month= value from the URL for building links, or null. Safe in the browser too. */
export function linkMonth(value: unknown): string | null {
  const result = monthKey.safeParse(value);
  return result.success ? result.data : null;
}

/**
 * The Home URL for a month (null for the current one, which has no ?month=), optionally with
 * one expense open for editing. Safe in the browser too.
 */
export function homeHref({ month, edit }: { month: string | null; edit?: string | null }): string {
  const params = new URLSearchParams();
  if (month) params.set("month", month);
  if (edit) params.set("edit", edit);
  return params.size > 0 ? `/home?${params}` : "/home";
}

export type ExpensesView = {
  /** null for the current month, which has no ?month=. */
  month: string | null;
  query?: string | null;
  categoryId?: string | null;
  day?: string | null;
  edit?: string | null;
};

/**
 * The Expenses URL for a view. Every link on the page is built here, so a filter is never
 * dropped by accident. Safe in the browser too.
 */
export function expensesHref({ month, query, categoryId, day, edit }: ExpensesView): string {
  const params = new URLSearchParams();
  if (month) params.set("month", month);
  if (query) params.set("q", query);
  if (categoryId) params.set("category", categoryId);
  if (day) params.set("day", day);
  if (edit) params.set("edit", edit);
  return params.size > 0 ? `/expenses?${params}` : "/expenses";
}
