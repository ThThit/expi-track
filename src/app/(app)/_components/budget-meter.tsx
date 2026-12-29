import { budgetProgress } from "@/features/budget/budget-summary";
import { formatBaht } from "@/utils/money";

/** "฿15,000" for a whole-baht limit, "฿15,000.50" otherwise. Display only. */
function formatLimit(satang: number): string {
  return formatBaht(satang).replace(/\.00$/, "");
}

type BudgetMeterProps = {
  /** The month's limit in satang, above 0. */
  limit: number;
  /** Spent so far this month, in satang. */
  spent: number;
  /** Days left in the month counting today; null for a past month. */
  daysLeft: number | null;
};

/**
 * Where the month stands against its limit: what is left (or how far over), a bar, and
 * what that leaves per day. The words carry everything; the bar only repeats them.
 * Built from spans, so it can sit inside the button that edits it (BudgetEditor).
 */
export function BudgetMeter({ limit, spent, daysLeft }: BudgetMeterProps) {
  const { left, over, usedPercent, perDay } = budgetProgress({ limit, spent, daysLeft });
  const isPast = daysLeft === null;
  const isOver = over > 0;

  // The figure that matters, then the limit it is measured against, in quieter text.
  let headline: string;
  let against: string;
  if (isOver) {
    headline = `${formatBaht(over)} over`;
    against = ` the ${formatLimit(limit)} limit`;
  } else if (left === 0) {
    headline = "Limit reached";
    against = `: ${formatLimit(limit)}`;
  } else if (isPast) {
    headline = `${formatBaht(left)} under`;
    against = ` the ${formatLimit(limit)} limit`;
  } else {
    headline = `${formatBaht(left)} left`;
    against = ` of ${formatLimit(limit)}`;
  }

  let detail: string | null = null;
  if (!isPast && !isOver && perDay !== null) {
    // Whole baht, rounded down: "about" needs no satang, and never promises more.
    const wholeBaht = Math.floor(perDay / 100) * 100;
    if (daysLeft === 1) detail = "Last day of the month";
    else if (wholeBaht === 0) detail = `Less than ฿1 a day for the ${daysLeft} days left`;
    else detail = `About ${formatLimit(wholeBaht)} a day for the ${daysLeft} days left`;
  }

  return (
    <span className="block min-w-0">
      <span className="block text-[15px] font-medium tabular-nums">
        <span style={isOver ? { color: "var(--bad-fg)" } : undefined}>{headline}</span>
        <span className="font-normal text-body">{against}</span>
      </span>
      <span aria-hidden="true" className="mt-2 block h-1.5 overflow-hidden rounded-full bg-ink/10">
        <span
          className="block h-full rounded-full"
          style={{
            width: `${usedPercent}%`,
            backgroundColor: isOver ? "var(--bad-fg)" : "var(--chart-bar)",
          }}
        />
      </span>
      {detail && <span className="mt-1.5 block text-xs text-body tabular-nums">{detail}</span>}
    </span>
  );
}
