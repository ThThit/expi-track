// Pure money math for the monthly limit. Everything is whole satang (integers).

export type BudgetProgress = {
  /** What is left to spend; 0 once the limit is reached. */
  left: number;
  /** How far past the limit; 0 while under it. */
  over: number;
  /** Share of the limit spent, 0–100, for the bar. Capped at 100. */
  usedPercent: number;
  /** What is left per remaining day, rounded down so it never promises more than is there.
   *  null for a past month, or when nothing is left. */
  perDay: number | null;
};

/**
 * Where a month stands against its limit. `daysLeft` counts today; null for a month that
 * is over. `limit` is above 0 (the database checks it).
 */
export function budgetProgress({
  limit,
  spent,
  daysLeft,
}: {
  limit: number;
  spent: number;
  daysLeft: number | null;
}): BudgetProgress {
  const remaining = limit - spent;
  return {
    left: Math.max(0, remaining),
    over: Math.max(0, -remaining),
    usedPercent: Math.min(100, Math.floor((spent * 100) / limit)),
    perDay: daysLeft !== null && daysLeft > 0 && remaining > 0 ? Math.floor(remaining / daysLeft) : null,
  };
}

/**
 * The finished months (before `currentMonth`) that spent more than the limit they had.
 * `changes` are the limit changes, oldest first; each holds from its month until the next
 * (a null amount: no limit). `totals` are what each month spent, in satang. Month keys
 * are "YYYY-MM", so comparing them as text puts them in date order.
 */
export function monthsOverLimit(
  totals: readonly { month: string; total: number }[],
  changes: readonly { startsMonth: string; amount: number | null }[],
  currentMonth: string,
): string[] {
  return totals
    .filter(({ month, total }) => {
      if (month >= currentMonth) return false;
      const limit = changes.findLast((change) => change.startsMonth <= month)?.amount ?? null;
      return limit !== null && total > limit;
    })
    .map(({ month }) => month);
}
