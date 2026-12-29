// HARDCODED DATA, made up. Used by the local seed (scripts/seed.mts) and by demo mode.
//
// Pure, with no imports, so Node can run it straight from the seed script (type stripping:
// erasable TypeScript only). Money is whole satang; times are UTC instants, drawn in
// Bangkok wall time. Notes are English, like real ones.

export const SAMPLE_CATEGORIES = [
  "Food",
  "Transport",
  "Shopping",
  "Bills",
  "Health",
  "Fun",
  "Sport",
  "Other",
] as const;

export type SampleCategory = (typeof SAMPLE_CATEGORIES)[number];
type Source = "claude" | "manual";

/** One made-up expense. */
export type SampleExpense = {
  amount: number; // whole satang, > 0
  paidAt: Date; // UTC instant
  note: string | null;
  category: SampleCategory;
  source: Source;
  refId: string;
  dayKey: string; // Bangkok YYYY-MM-DD
};

type Draft = Omit<SampleExpense, "refId" | "dayKey" | "paidAt"> & {
  hour: number; // Bangkok wall time
  minute: number;
};

const BANGKOK_OFFSET_HOURS = 7;

// ---------- deterministic random ----------

function hashString(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type Rng = {
  chance: (p: number) => boolean;
  int: (min: number, max: number) => number;
  pick: <T>(items: readonly T[]) => T;
};

function makeRng(seedKey: string): Rng {
  const next = mulberry32(hashString(seedKey));
  const int = (min: number, max: number) => min + Math.floor(next() * (max - min + 1));
  return {
    chance: (p) => next() < p,
    int,
    pick: (items) => items[int(0, items.length - 1)],
  };
}

// ---------- money and time helpers (integers only) ----------

/** Whole baht between min and max, as satang. */
function bahtWhole(rng: Rng, min: number, max: number): number {
  return rng.int(min, max) * 100;
}

/** Baht with satang, like a utility bill (฿1,234.56). */
function bahtWithSatang(rng: Rng, min: number, max: number): number {
  return rng.int(min * 100, max * 100);
}

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

/** Bangkok wall time to the UTC instant (Bangkok is UTC+7, no DST). */
function bangkokToUtc(year: number, month: number, day: number, hour: number, minute: number): Date {
  return new Date(Date.UTC(year, month - 1, day, hour - BANGKOK_OFFSET_HOURS, minute));
}

function bangkokToday(now: Date): { year: number; month: number; day: number } {
  const shifted = new Date(now.getTime() + BANGKOK_OFFSET_HOURS * 3600_000);
  return {
    year: shifted.getUTCFullYear(),
    month: shifted.getUTCMonth() + 1,
    day: shifted.getUTCDate(),
  };
}

function daysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

// ---------- the made-up spending ----------

const BREAKFAST = ["Iced coffee", "Thai tea", "Rice porridge", "Doughnuts + soy milk", "Latte", "Bread"] as const;
const LUNCH = [
  "Chicken rice",
  "Basil chicken with fried egg",
  "Boat noodles",
  "Pork fried rice",
  "Red pork rice",
  "Papaya salad, grilled chicken",
  "Pork leg rice",
  "Lunch",
] as const;
const DINNER = [
  "Shrimp fried rice",
  "Suki soup",
  "Pad thai",
  "Rice soup",
  "Glass noodle salad",
  "Dinner",
  "Omelette rice",
] as const;
const SNACK = ["Bubble tea", "Snacks", "Fruit", "Water", "Iced Americano"] as const;
const WEEKEND_MEAL = ["Brunch", "Shabu", "Thai BBQ", "Japanese food", "Pizza", "Dim sum"] as const;
const TRANSIT = ["BTS", "MRT", "Bus", "Motorbike taxi", "Express boat"] as const;
const SHOPPING = ["T-shirt", "Shoes", "Household items", "Online order", "Trousers", "Earphones"] as const;
const FUN = ["Movie", "Karaoke", "Concert ticket", "Bowling", "Game", "Bar"] as const;
const HEALTH = ["Allergy pills", "Clinic", "Vitamins", "Painkillers", "Gym fee"] as const;
const OTHER = ["Laundry", "Haircut", "Gift", "Temple donation"] as const;

function source(rng: Rng): Source {
  return rng.chance(0.8) ? "claude" : "manual";
}

/** Some slips have no note. */
function maybeNote(rng: Rng, note: string, nullChance = 0.15): string | null {
  return rng.chance(nullChance) ? null : note;
}

// How many full months before the current one to fill.
const MONTHS_BACK = 3;

// Scales the everyday spends (meals, coffee, transit, outings) so a full month lands
// near 50 rows. Bills, Saturday groceries and the rare big items are not scaled.
const EVERYDAY_DENSITY = 0.45;

function draftsForDay(rng: Rng, year: number, month: number, day: number): Draft[] {
  const out: Draft[] = [];
  const weekday = new Date(Date.UTC(year, month - 1, day)).getUTCDay(); // 0 Sun .. 6 Sat
  const weekend = weekday === 0 || weekday === 6;

  const add = (d: Omit<Draft, "source"> & { source?: Source }) =>
    out.push({ ...d, source: d.source ?? source(rng) });

  // Monthly bills near the start of the month.
  if (day === 2) add({ hour: 9, minute: rng.int(0, 59), amount: bahtWithSatang(rng, 780, 1450), note: "Electricity bill", category: "Bills" });
  if (day === 3) add({ hour: 12, minute: rng.int(0, 59), amount: 59900, note: "Internet bill", category: "Bills" });
  if (day === 4) add({ hour: 20, minute: rng.int(0, 59), amount: bahtWithSatang(rng, 110, 210), note: "Water bill", category: "Bills" });
  if (day === 5) add({ hour: 8, minute: rng.int(0, 59), amount: 49900, note: "Phone bill", category: "Bills" });
  if (day === 6) add({ hour: 21, minute: rng.int(0, 59), amount: 41900, note: "Netflix + Spotify", category: "Bills", source: "manual" });

  // Late snack just after midnight on the 1st: in UTC this is still the previous month.
  if (day === 1) add({ hour: 0, minute: rng.int(20, 40), amount: bahtWhole(rng, 45, 90), note: "Late-night rice soup", category: "Food" });

  const everyday = (p: number) => rng.chance(p * EVERYDAY_DENSITY);

  // Some days have nothing at all.
  if (day > 6 && rng.chance(0.07)) return out;

  if (!weekend) {
    if (everyday(0.65)) add({ hour: 7, minute: rng.int(20, 59), amount: bahtWhole(rng, 25, 65), note: maybeNote(rng, rng.pick(BREAKFAST)), category: "Food" });
    if (everyday(0.75)) {
      const t = rng.pick(TRANSIT);
      add({ hour: 8, minute: rng.int(0, 45), amount: bahtWhole(rng, 16, 52), note: maybeNote(rng, t, 0.25), category: "Transport" });
      if (everyday(0.85)) add({ hour: rng.int(17, 19), minute: rng.int(0, 59), amount: bahtWhole(rng, 16, 52), note: maybeNote(rng, t, 0.25), category: "Transport" });
    }
    if (everyday(0.9)) add({ hour: 12, minute: rng.int(0, 50), amount: bahtWhole(rng, 50, 90), note: maybeNote(rng, rng.pick(LUNCH)), category: "Food" });
    if (everyday(0.35)) add({ hour: 15, minute: rng.int(0, 59), amount: bahtWhole(rng, 20, 75), note: maybeNote(rng, rng.pick(SNACK)), category: "Food" });
    if (everyday(0.6)) add({ hour: rng.int(18, 20), minute: rng.int(0, 59), amount: bahtWhole(rng, 50, 140), note: maybeNote(rng, rng.pick(DINNER)), category: "Food" });
    if (everyday(0.12)) add({ hour: rng.int(19, 22), minute: rng.int(0, 59), amount: bahtWhole(rng, 70, 180), note: "Grab", category: "Transport" });
  } else {
    if (everyday(0.6)) add({ hour: rng.int(10, 13), minute: rng.int(0, 59), amount: bahtWhole(rng, 180, 650), note: maybeNote(rng, rng.pick(WEEKEND_MEAL)), category: "Food" });
    if (everyday(0.5)) add({ hour: rng.int(14, 16), minute: rng.int(0, 59), amount: bahtWhole(rng, 55, 140), note: maybeNote(rng, rng.pick(["Coffee", "Cafe", "Cake", "Matcha latte"] as const)), category: "Food" });
    if (everyday(0.55)) add({ hour: rng.int(17, 20), minute: rng.int(0, 59), amount: bahtWhole(rng, 60, 220), note: maybeNote(rng, rng.pick(DINNER)), category: "Food" });
    if (everyday(0.45)) add({ hour: rng.int(11, 21), minute: rng.int(0, 59), amount: bahtWhole(rng, 60, 190), note: "Grab", category: "Transport" });
    if (weekday === 6 && rng.chance(0.85)) add({ hour: rng.int(9, 11), minute: rng.int(0, 59), amount: bahtWithSatang(rng, 380, 1250), note: maybeNote(rng, "Groceries", 0.1), category: "Shopping" });
    if (everyday(0.3)) add({ hour: rng.int(19, 22), minute: rng.int(0, 59), amount: bahtWhole(rng, 220, 1200), note: maybeNote(rng, rng.pick(FUN), 0.1), category: "Fun" });
    if (everyday(0.15)) add({ hour: rng.int(13, 19), minute: rng.int(0, 59), amount: bahtWhole(rng, 290, 1490), note: maybeNote(rng, rng.pick(SHOPPING), 0.1), category: "Shopping" });
  }

  // Occasional extras on any day.
  if (everyday(0.05)) add({ hour: rng.int(10, 20), minute: rng.int(0, 59), amount: bahtWhole(rng, 80, 650), note: maybeNote(rng, rng.pick(HEALTH), 0.1), category: "Health" });
  if (everyday(0.05)) add({ hour: rng.int(10, 20), minute: rng.int(0, 59), amount: bahtWhole(rng, 40, 300), note: maybeNote(rng, rng.pick(OTHER), 0.2), category: "Other" });

  return out;
}

/** The rare large ones: one trip or big purchase per month, on a fixed-per-month day. */
function rareDrafts(rng: Rng): Array<{ day: number; draft: Draft }> {
  const out: Array<{ day: number; draft: Draft }> = [];
  const kind = rng.int(0, 2);
  const day = rng.int(8, 24);
  if (kind === 0) {
    out.push({ day, draft: { hour: 19, minute: rng.int(0, 59), amount: bahtWhole(rng, 2400, 4200), note: "Badminton racket", category: "Sport", source: "claude" } });
  } else if (kind === 1) {
    out.push({ day, draft: { hour: 18, minute: rng.int(0, 59), amount: bahtWhole(rng, 650, 950), note: "Shuttlecocks", category: "Sport", source: "claude" } });
  } else {
    out.push({ day, draft: { hour: 16, minute: rng.int(0, 59), amount: bahtWhole(rng, 1500, 3900), note: "Online shopping", category: "Shopping", source: "claude" } });
  }
  return out;
}

function rowsForMonth(year: number, month: number, lastDay: number, now: Date): SampleExpense[] {
  const monthKey = `${year}-${pad2(month)}`;
  const rng = makeRng(`expi-track-seed-${monthKey}`);
  const total = daysInMonth(year, month);

  // Draw the whole month every time so earlier days stay the same as the month fills in.
  const byDay = new Map<number, Draft[]>();
  for (let day = 1; day <= total; day++) byDay.set(day, draftsForDay(rng, year, month, day));
  for (const { day, draft } of rareDrafts(rng)) byDay.get(Math.min(day, total))?.push(draft);

  // Badminton after work on Tuesdays and Thursdays. It draws from its own random stream, so
  // adding it left every other made-up row the same.
  const sport = makeRng(`expi-track-sport-${monthKey}`);
  for (let day = 1; day <= total; day++) {
    const weekday = new Date(Date.UTC(year, month - 1, day)).getUTCDay();
    if ((weekday === 2 || weekday === 4) && sport.chance(0.45)) {
      byDay.get(day)?.push({
        hour: sport.int(18, 20),
        minute: sport.pick([0, 30] as const),
        amount: bahtWhole(sport, 150, 280),
        note: maybeNote(sport, "Badminton court", 0.1),
        category: "Sport",
        source: source(sport),
      });
    }
  }

  const rows: SampleExpense[] = [];
  for (let day = 1; day <= lastDay; day++) {
    const dayKey = `${monthKey}-${pad2(day)}`;
    const drafts = (byDay.get(day) ?? [])
      .map((d) => ({ ...d, paidAt: bangkokToUtc(year, month, day, d.hour, d.minute) }))
      .filter((d) => d.paidAt.getTime() <= now.getTime())
      .sort((a, b) => a.paidAt.getTime() - b.paidAt.getTime());
    drafts.forEach((d, i) => {
      rows.push({
        amount: d.amount,
        paidAt: d.paidAt,
        note: d.note,
        category: d.category,
        source: d.source,
        refId: `DEMO-${dayKey.replaceAll("-", "")}-${pad2(i + 1)}`,
        dayKey,
      });
    });
  }
  return rows;
}

/**
 * Made-up expenses for the current Bangkok month (up to now) and the MONTHS_BACK months
 * before it, about 50 in a full month. The same date always gives the same rows.
 */
export function buildSampleExpenses(now: Date): SampleExpense[] {
  const today = bangkokToday(now);
  const rows: SampleExpense[] = [];
  for (let back = MONTHS_BACK; back >= 0; back--) {
    const first = new Date(Date.UTC(today.year, today.month - 1 - back, 1));
    const year = first.getUTCFullYear();
    const month = first.getUTCMonth() + 1;
    const lastDay = back === 0 ? today.day : daysInMonth(year, month);
    rows.push(...rowsForMonth(year, month, lastDay, now));
  }
  return rows;
}

/** Throws if a row breaks the rules: an amount that isn't whole satang above 0, or a repeated refId. */
export function checkSampleExpenses(rows: readonly SampleExpense[]): void {
  const refs = new Set<string>();
  for (const r of rows) {
    if (!Number.isInteger(r.amount) || r.amount <= 0) throw new Error(`Bad amount on ${r.refId}`);
    if (refs.has(r.refId)) throw new Error(`Duplicate refId ${r.refId}`);
    refs.add(r.refId);
  }
}
