// Slips are in Asia/Bangkok time and paidAt is stored in UTC, so days and months are
// always grouped in Bangkok time. A payment at 00:30 in Bangkok is still the previous day in UTC.
const TIME_ZONE = "Asia/Bangkok";

// en-CA formats as YYYY-MM-DD, which sorts as text.
const dayKeyFormat = new Intl.DateTimeFormat("en-CA", {
  timeZone: TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});
const dayLabelFormat = new Intl.DateTimeFormat("en-GB", {
  timeZone: TIME_ZONE,
  weekday: "short",
  day: "numeric",
  month: "short",
});
const timeFormat = new Intl.DateTimeFormat("en-GB", {
  timeZone: TIME_ZONE,
  hour: "2-digit",
  minute: "2-digit",
});

/** "2026-12-27" for the Bangkok calendar day of this moment. */
export function bangkokDayKey(date: Date): string {
  return dayKeyFormat.format(date);
}

/** "2026-12" for the Bangkok calendar month of this moment. */
export function bangkokMonthKey(date: Date): string {
  return bangkokDayKey(date).slice(0, 7);
}

/** "Sun 27 Dec" in Bangkok time. */
export function formatBangkokDay(date: Date): string {
  return dayLabelFormat.format(date);
}

/** "12:41" in Bangkok time. */
export function formatBangkokTime(date: Date): string {
  return timeFormat.format(date);
}
