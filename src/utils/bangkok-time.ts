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

const dayYearLabelFormat = new Intl.DateTimeFormat("en-GB", {
  timeZone: TIME_ZONE,
  weekday: "short",
  day: "numeric",
  month: "short",
  year: "numeric",
});

/** "Sun 27 Dec 2026" in Bangkok time, for dates that may be in another year. */
export function formatBangkokDayWithYear(date: Date): string {
  return dayYearLabelFormat.format(date);
}

/** "12:41" in Bangkok time. */
export function formatBangkokTime(date: Date): string {
  return timeFormat.format(date);
}

const monthLabelFormat = new Intl.DateTimeFormat("en-GB", { timeZone: TIME_ZONE, month: "long" });

/** "December" for a month key such as "2026-12". */
export function formatBangkokMonth(monthKey: string): string {
  return monthLabelFormat.format(new Date(`${monthKey}-15T00:00:00+07:00`));
}

/** "2026-01" from year 2026 and month 1. The year is padded too, so 999 stays a valid key. */
function toMonthKey(year: number, month: number): string {
  return `${String(year).padStart(4, "0")}-${String(month).padStart(2, "0")}`;
}

/** The month key before this one: "2026-12" → "2026-11", "2027-01" → "2026-12". */
export function previousMonthKey(monthKey: string): string {
  const [year, month] = monthKey.split("-").map(Number);
  return month === 1 ? toMonthKey(year - 1, 12) : toMonthKey(year, month - 1);
}

/** Number of days in a month key. */
export function daysInMonth(monthKey: string): number {
  const [year, month] = monthKey.split("-").map(Number);
  // Day 0 of the next month is the last day of this one.
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

/**
 * The exact UTC instants a Bangkok month covers: start inclusive, end exclusive.
 * Bangkok has no daylight saving, so midnight there is always 17:00 UTC the day before.
 */
export function bangkokMonthRange(monthKey: string): { start: Date; end: Date } {
  return {
    start: new Date(`${monthKey}-01T00:00:00+07:00`),
    end: new Date(`${nextMonthKey(monthKey)}-01T00:00:00+07:00`),
  };
}

/** The month key after this one: "2026-12" → "2027-01". */
export function nextMonthKey(monthKey: string): string {
  const [year, month] = monthKey.split("-").map(Number);
  return month === 12 ? toMonthKey(year + 1, 1) : toMonthKey(year, month + 1);
}



/** The Bangkok wall time of a moment, as <input type="datetime-local"> wants it: "2026-12-28T14:30". */
export function toBangkokInputValue(date: Date): string {
  // Bangkok is always UTC+7, so shifting by 7 hours and reading the UTC fields gives its wall time.
  return new Date(date.getTime() + 7 * 60 * 60 * 1000).toISOString().slice(0, 16);
}
