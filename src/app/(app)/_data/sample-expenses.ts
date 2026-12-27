import { bangkokMonthKey } from "@/utils/bangkok-time";

// HARDCODED DATA, made up. Phase 2 replaces this file with real queries filtered by userId.
// Amounts are whole satang and paidAt is UTC, the same shapes the database uses.

export const CATEGORY_NAMES = [
  "Food",
  "Transport",
  "Shopping",
  "Bills",
  "Health",
  "Fun",
  "Travel",
  "Other",
] as const;

export type CategoryName = (typeof CATEGORY_NAMES)[number];

export type SampleExpense = {
  id: string;
  /** Whole satang: 5000 is ฿50.00. */
  amount: number;
  /** UTC. Bangkok time is 7 hours ahead. */
  paidAt: Date;
  note: string | null;
  category: CategoryName;
  source: "claude" | "manual";
};

/** The month the sample shows, and how far into it "today" is. */
export const SAMPLE_MONTH = { key: "2026-12", label: "December", year: 2026, days: 31, today: 27 };

/** Last month's total in satang, for the comparison. */
export const SAMPLE_PREVIOUS_MONTH = { label: "November", total: 980_000 };

export const sampleExpenses: SampleExpense[] = [
  { id: "e01", amount: 5_000, paidAt: new Date("2026-12-27T05:41:00Z"), note: "ข้าวมันไก่", category: "Food", source: "claude" },
  { id: "e02", amount: 6_500, paidAt: new Date("2026-12-27T01:15:00Z"), note: "กาแฟเย็น", category: "Food", source: "claude" },
  { id: "e03", amount: 4_700, paidAt: new Date("2026-12-27T00:52:00Z"), note: "BTS ไปทำงาน", category: "Transport", source: "claude" },
  { id: "e04", amount: 48_000, paidAt: new Date("2026-12-26T12:30:00Z"), note: "ดูหนังกับเพื่อน", category: "Fun", source: "claude" },
  { id: "e05", amount: 12_000, paidAt: new Date("2026-12-26T06:05:00Z"), note: "ส้มตำไก่ย่าง", category: "Food", source: "claude" },
  { id: "e06", amount: 89_000, paidAt: new Date("2026-12-25T14:10:00Z"), note: "Lazada หูฟัง", category: "Shopping", source: "claude" },
  // 00:30 on 25 Dec in Bangkok, still 24 Dec in UTC: it must group under 25 Dec.
  { id: "e07", amount: 18_500, paidAt: new Date("2026-12-24T17:30:00Z"), note: "Grab กลับบ้าน", category: "Transport", source: "claude" },
  { id: "e08", amount: 6_000, paidAt: new Date("2026-12-24T05:20:00Z"), note: "ก๋วยเตี๋ยวเรือ", category: "Food", source: "manual" },
  { id: "e09", amount: 124_000, paidAt: new Date("2026-12-23T03:00:00Z"), note: "ค่าไฟเดือนธันวา", category: "Bills", source: "claude" },
  { id: "e10", amount: 18_000, paidAt: new Date("2026-12-22T11:45:00Z"), note: "ยาแก้แพ้", category: "Health", source: "claude" },
  { id: "e11", amount: 215_000, paidAt: new Date("2026-12-21T02:10:00Z"), note: "ตั๋วเครื่องบินเชียงใหม่", category: "Travel", source: "claude" },
  { id: "e12", amount: 8_900, paidAt: new Date("2026-12-20T05:30:00Z"), note: "7-Eleven", category: "Food", source: "manual" },
  { id: "e13", amount: 39_900, paidAt: new Date("2026-12-18T13:00:00Z"), note: "ค่าโทรศัพท์", category: "Bills", source: "claude" },
  { id: "e14", amount: 32_900, paidAt: new Date("2026-12-15T08:20:00Z"), note: "Shopee เสื้อ", category: "Shopping", source: "claude" },
  { id: "e15", amount: 5_500, paidAt: new Date("2026-12-12T05:00:00Z"), note: "ข้าวกะเพรา", category: "Food", source: "claude" },
  { id: "e16", amount: 4_200, paidAt: new Date("2026-12-10T01:30:00Z"), note: "MRT", category: "Transport", source: "claude" },
  { id: "e17", amount: 99_000, paidAt: new Date("2026-12-08T12:00:00Z"), note: "ฟิตเนสรายเดือน", category: "Health", source: "claude" },
  { id: "e18", amount: 15_000, paidAt: new Date("2026-12-05T04:00:00Z"), note: null, category: "Bills", source: "manual" },
  { id: "e19", amount: 50_000, paidAt: new Date("2026-12-03T06:00:00Z"), note: "ของขวัญวันเกิดแม่", category: "Other", source: "claude" },
  { id: "e20", amount: 6_000, paidAt: new Date("2026-12-01T05:10:00Z"), note: "ข้าวผัด", category: "Food", source: "claude" },
];

/** The sample month's expenses. Phase 2 replaces this with a query for the signed-in user. */
export function getSampleMonthExpenses(): SampleExpense[] {
  return sampleExpenses.filter((expense) => bangkokMonthKey(expense.paidAt) === SAMPLE_MONTH.key);
}
