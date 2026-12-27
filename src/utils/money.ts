const bahtFormat = new Intl.NumberFormat("th-TH", { style: "currency", currency: "THB" });

/** Formats whole satang as baht for display only: 4550 → "฿45.50". Never do math on the result. */
export function formatBaht(satang: number): string {
  return bahtFormat.format(satang / 100);
}
