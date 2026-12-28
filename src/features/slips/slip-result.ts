import { z } from "zod";

// What reading one slip returns, shared by the server (read-slip.ts, the route handler) and
// the review screen, which parses the response with slipReadResultSchema before trusting it.

export const missingFields = ["amount", "paidAt", "note", "category"] as const;

/** A field Claude couldn't read, so the review row asks the user for it. */
export type MissingField = (typeof missingFields)[number];

const draftSchema = z.object({
  /** Baht as text, like the form: "1250.00". Empty means not read. */
  amount: z.string(),
  /** Bangkok wall time, like <input type="datetime-local">: "2026-12-28T14:30". */
  paidAt: z.string(),
  /** Short English note, or empty. */
  note: z.string(),
  /** The bank's transaction reference, or null when the slip shows none. */
  refId: z.string().nullable(),
  categoryId: z.string(),
  missing: z.array(z.enum(missingFields)),
});

/** One slip, ready for the review list. Empty strings are for the user to fill in. */
export type SlipDraft = z.infer<typeof draftSchema>;

export const slipReadResultSchema = z.discriminatedUnion("ok", [
  z.object({ ok: z.literal(true), draft: draftSchema }),
  z.object({ ok: z.literal(false), error: z.string() }),
]);

export type SlipReadResult = z.infer<typeof slipReadResultSchema>;
