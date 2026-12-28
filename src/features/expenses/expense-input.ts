import { z } from "zod";
import { parseBahtToSatang } from "@/utils/money";

// What a person types to add or edit an expense by hand. The server checks it with this
// schema before anything is saved; the browser's own checks are only a convenience.
// The user, the source ("manual") and the id never come from here: the server sets them.

/** ฿1,000,000.00 per expense. Well inside the integer column, and far above any real payment. */
export const MAX_AMOUNT_SATANG = 100_000_000;
export const MAX_NOTE_LENGTH = 200;

/** How far ahead of the server clock a time may be: phone and server clocks drift a little. */
const CLOCK_SLACK_MS = 5 * 60 * 1000;
const EARLIEST_PAID_AT = new Date("2000-01-01T00:00:00+07:00");

/** Baht as typed → whole satang. The one place a typed amount becomes money. */
const amount = z
  .string({ error: "Enter an amount." })
  .trim()
  .min(1, { error: "Enter an amount." })
  .transform((value, ctx) => {
    const satang = parseBahtToSatang(value);
    if (satang === null) {
      ctx.addIssue({ code: "custom", message: "Use a number like 45 or 45.50." });
      return z.NEVER;
    }
    if (satang <= 0) {
      ctx.addIssue({ code: "custom", message: "The amount must be more than ฿0." });
      return z.NEVER;
    }
    if (satang > MAX_AMOUNT_SATANG) {
      ctx.addIssue({ code: "custom", message: "That's more than ฿1,000,000. Check the amount." });
      return z.NEVER;
    }
    return satang;
  });

/**
 * Bangkok wall time from <input type="datetime-local">, "2026-12-28T14:30" (seconds
 * optional) → the exact moment, stored in UTC. Bangkok is always UTC+7, no daylight saving.
 */
const paidAt = z
  .string({ error: "Pick a date and time." })
  .regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?$/, { error: "Pick a date and time." })
  .transform((value, ctx) => {
    const date = new Date(`${value}+07:00`);
    // Catches impossible dates such as 31 Nov, which Date would roll into December.
    const roundTrip = new Date(date.getTime() + 7 * 60 * 60 * 1000).toISOString().slice(0, value.length);
    if (Number.isNaN(date.getTime()) || roundTrip !== value) {
      ctx.addIssue({ code: "custom", message: "That date doesn't exist." });
      return z.NEVER;
    }
    if (date < EARLIEST_PAID_AT) {
      ctx.addIssue({ code: "custom", message: "Pick a date from 2000 on." });
      return z.NEVER;
    }
    if (date.getTime() > Date.now() + CLOCK_SLACK_MS) {
      ctx.addIssue({ code: "custom", message: "That time hasn't happened yet." });
      return z.NEVER;
    }
    return date;
  });

/** Kept as written; only the ends are trimmed. Empty means no note. Notes are in English. */
const note = z
  .string()
  .trim()
  .max(MAX_NOTE_LENGTH, { error: `Keep the note under ${MAX_NOTE_LENGTH} characters.` })
  .optional()
  .transform((value) => (value ? value : null));

/** Only the id's shape is checked here; the server checks it is one of this user's categories. */
const categoryId = z.uuid({ error: "Pick a category." });

export const expenseInputSchema = z.object({
  amount,
  paidAt,
  note,
  categoryId,
});

/** What the form sends: all text, as typed. */
export type ExpenseFormValues = z.input<typeof expenseInputSchema>;

/** What the server saves after checking: satang, a UTC Date, a note or null, a category id. */
export type ExpenseInput = z.output<typeof expenseInputSchema>;
