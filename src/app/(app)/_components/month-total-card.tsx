import type { ReactNode } from "react";
import { DailyChart } from "@/app/(app)/_components/daily-chart";
import { formatBaht } from "@/utils/money";

type MonthTotalCardProps = {
  total: number;
  count: number;
  /** Daily totals in satang, index 0 = day 1. */
  daily: readonly number[];
  /** Day of the month that is today; later days are still to come. */
  today: number;
  monthShort: string;
  /** "Spent this month", or "Spent in November" for a past month. */
  heading: string;
  previous: { label: string; total: number };
  /** The monthly limit, shown under the total (BudgetMeter). */
  budget?: ReactNode;
};

export function MonthTotalCard({ total, count, daily, today, monthShort, heading, previous, budget }: MonthTotalCardProps) {
  const difference = total - previous.total;
  const dailyAverage = Math.round(total / today);

  return (
    <section
      aria-labelledby="month-total-title"
      className="relative isolate overflow-hidden rounded-[22px] bg-canvas p-5 shadow-card"
    >
      {/* The landing page's mesh, small and faint: this card is the app's hero. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 -right-16 -z-10 h-56 w-72 opacity-30 blur-3xl dark:opacity-20"
        style={{
          background:
            "radial-gradient(closest-side at 30% 50%, #00dfd8, transparent), radial-gradient(closest-side at 70% 50%, #7928ca, transparent)",
        }}
      />
      <h2 id="month-total-title" className="text-sm text-body">
        {heading}
      </h2>
      <p className="mt-1 text-[40px] font-semibold leading-[44px] tracking-[-1.6px]">
        {formatBaht(total)}
      </p>
      {/* Green when spending is down, red when it is up: DESIGN.md's semantic soft fills.
          Exactly the same total (both months empty, most often) gets a plain gray chip. */}
      {difference === 0 ? (
        <p className="mt-3 inline-flex items-center rounded-full bg-canvas-soft-2 px-2.5 py-1 text-xs font-medium text-body">
          Same as {previous.label}
        </p>
      ) : (
        <p
          style={
            difference > 0
              ? { backgroundColor: "var(--bad-bg)", color: "var(--bad-fg)" }
              : { backgroundColor: "var(--good-bg)", color: "var(--good-fg)" }
          }
          className="mt-3 inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium tabular-nums"
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 16 16"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinecap="round"
            strokeLinejoin="round"
            className={`size-3 ${difference > 0 ? "rotate-180" : ""}`}
          >
            <path d="M8 3v10M4 9l4 4 4-4" />
          </svg>
          {formatBaht(Math.abs(difference))} {difference > 0 ? "more" : "less"} than {previous.label}
        </p>
      )}

      {/* The limit sits between the month-on-month chip and the chart: it answers
          "how am I doing" before the chart shows "where it went". */}
      {budget && <div className="mt-3">{budget}</div>}

      <DailyChart daily={daily} today={today} monthShort={monthShort} />

      <dl className="mt-5 grid grid-cols-2 border-t border-hairline pt-4 text-sm">
        <div>
          <dt className="text-body">Expenses</dt>
          <dd className="mt-0.5 font-medium tabular-nums">{count}</dd>
        </div>
        <div className="border-l border-hairline pl-4">
          <dt className="text-body">Daily average</dt>
          <dd className="mt-0.5 font-medium tabular-nums">{formatBaht(dailyAverage)}</dd>
        </div>
      </dl>
    </section>
  );
}
