const bahtFormat = new Intl.NumberFormat("th-TH", { style: "currency", currency: "THB" });

/** Formats whole satang as baht for display only: 4550 → "฿45.50". Never do math on the result. */
export function formatBaht(satang: number): string {
  return bahtFormat.format(satang / 100);
}

/**
 * Reads a baht amount typed by a person ("45.5", "1,250.00", "฿99") as whole satang,
 * using only the digits as text, never a float: "45.50" → 4550. Returns null when it
 * isn't a plain amount with at most 2 decimals.
 */
export function parseBahtToSatang(input: string): number | null {
  const cleaned = input.trim().replace(/^฿\s*/, "").replaceAll(",", "");
  const match = /^(\d{1,9})(?:\.(\d{1,2}))?$/.exec(cleaned);
  if (!match) return null;
  const [, whole, fraction = ""] = match;
  return Number(whole) * 100 + Number(fraction.padEnd(2, "0"));
}

/** Whole satang back to what a person would type, for an edit form: 4550 → "45.50", 4500 → "45". */
export function satangToBahtInput(satang: number): string {
  const whole = Math.floor(satang / 100);
  const fraction = satang % 100;
  return fraction === 0 ? String(whole) : `${whole}.${String(fraction).padStart(2, "0")}`;
}
