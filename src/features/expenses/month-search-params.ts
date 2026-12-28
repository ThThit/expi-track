import { z } from "zod";
import { daysInMonth } from "@/utils/bangkok-time";

// ?month=2026-11 and ?day=2026-11-14 come from the URL, so anyone can type anything.
// The schema checks them on the server; a bad value falls back instead of failing the page.

const FIRST_YEAR = 2000;
const LAST_YEAR = 2100;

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

// A repeated param (?month=a&month=b) arrives as an array; anything but one string is ignored.
const monthSearchParams = z.object({
  month: monthKey.optional().catch(undefined),
  day: dayKey.optional().catch(undefined),
  edit: z.uuid().optional().catch(undefined),
});

export type MonthSelection = {
  /** The month to show, "YYYY-MM": the one asked for, or the current month. */
  monthKey: string;
  /** True when monthKey is the current Bangkok month. */
  isCurrent: boolean;
  /** One day of that month to filter to, or null for the whole month. */
  day: string | null;
  /** The expense to open for editing (?edit=), or null. Ownership is checked when it loads. */
  editId: string | null;
};

/**
 * Reads ?month= and ?day=. A missing, malformed or future month is the current month;
 * a day outside the chosen month is dropped.
 */
export function parseMonthSearchParams(raw: unknown, currentKey: string): MonthSelection {
  const params = monthSearchParams.parse(raw ?? {});
  const monthKey = params.month && params.month < currentKey ? params.month : currentKey;
  const day = params.day?.startsWith(`${monthKey}-`) ? params.day : null;
  return { monthKey, isCurrent: monthKey === currentKey, day, editId: params.edit ?? null };
}

/** The ?month= value from the URL for building links, or null. Safe in the browser too. */
export function linkMonth(value: unknown): string | null {
  const result = monthKey.safeParse(value);
  return result.success ? result.data : null;
}
