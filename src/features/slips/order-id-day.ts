import { parseBangkokWallTime } from "@/utils/bangkok-time";

// A Shopee Order ID starts with the day the order was placed: "261227…" is 2026-12-27.
// Used only when the order screen shows no payment or order time, so the expense still lands
// on the right day; the review row then asks the user to check the time.

/** Six digits (YYMMDD), then the rest of the ID: letters and digits, as normalizeRefId leaves it. */
const SHOPEE_ORDER_ID = /^(\d{2})(\d{2})(\d{2})[A-Z0-9]{6,10}$/;

/**
 * The Bangkok day an order ID starts with, as "YYYY-MM-DD", or null when the ID doesn't look
 * like one or its day isn't real (31 Nov), is before 2020, or is after `now` in Bangkok.
 */
export function orderIdDay(refId: string | null, now: Date = new Date()): string | null {
  const match = refId ? SHOPEE_ORDER_ID.exec(refId) : null;
  if (!match) return null;
  const [, yy, mm, dd] = match;
  if (Number(yy) < 20) return null;
  const day = `20${yy}-${mm}-${dd}`;
  // null for a day that doesn't exist, such as 2026-11-31.
  const start = parseBangkokWallTime(`${day}T00:00`);
  if (!start || start.getTime() > now.getTime()) return null;
  return day;
}

/**
 * A placeholder time on that day for the review form: noon, or the start of the day when noon
 * hasn't come yet (an order placed this morning), so it is never in the future.
 */
export function placeholderPaidAt(day: string, now: Date = new Date()): string {
  const noon = new Date(`${day}T12:00:00+07:00`);
  return noon.getTime() <= now.getTime() ? `${day}T12:00` : `${day}T00:00`;
}
