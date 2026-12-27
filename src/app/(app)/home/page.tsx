import type { Metadata } from "next";
import Link from "next/link";
import { CategoryBreakdown } from "@/app/(app)/_components/category-breakdown";
import { ExpenseList } from "@/app/(app)/_components/expense-list";
import { MonthTotalCard } from "@/app/(app)/_components/month-total-card";
import { LargeTitle, PageShell } from "@/app/(app)/_components/page-shell";
import { SearchField } from "@/app/(app)/_components/search-field";
import {
  getSampleMonthExpenses,
  SAMPLE_MONTH,
  SAMPLE_PREVIOUS_MONTH,
} from "@/app/(app)/_data/sample-expenses";
import { dailyTotals, groupByDay, sumAmounts, totalsByCategory } from "@/app/(app)/_data/summary";

export const metadata: Metadata = {
  title: "Home · Expi Track",
};

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-link";

export default function HomePage() {
  // Hardcoded for now; phase 2 loads the signed-in user's expenses for the chosen month.
  const expenses = getSampleMonthExpenses();
  const total = sumAmounts(expenses);

  return (
    <PageShell>
      <LargeTitle
        eyebrow={
          <>
            {SAMPLE_MONTH.year} · <span className="text-ink">Sample data</span>
          </>
        }
        title={SAMPLE_MONTH.label}
        actions={
          // UI only: month switching arrives in phase 2.
          <div className="flex gap-2 pb-1">
            <MonthButton label="Previous month" direction="previous" />
            <MonthButton label="Next month" direction="next" />
          </div>
        }
      />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,380px)_minmax(0,1fr)] lg:items-start">
        <div className="flex flex-col gap-4 lg:sticky lg:top-20">
          <MonthTotalCard
            total={total}
            count={expenses.length}
            daily={dailyTotals(expenses, SAMPLE_MONTH.key, SAMPLE_MONTH.days)}
            today={SAMPLE_MONTH.today}
            monthShort={SAMPLE_MONTH.label.slice(0, 3)}
            previous={SAMPLE_PREVIOUS_MONTH}
          />
          <CategoryBreakdown totals={totalsByCategory(expenses)} monthTotal={total} />

          {/* Phones: the list lives on its own tab; this row leads there, like an iOS disclosure row. */}
          <Link
            href="/expenses"
            className={`press flex items-center justify-between rounded-[18px] bg-canvas px-5 py-4 shadow-card select-none [-webkit-touch-callout:none] lg:hidden ${focusRing}`}
          >
            <span className="text-[15px] font-medium">See all expenses</span>
            <span className="flex items-center gap-2 text-[15px] text-body tabular-nums">
              {expenses.length}
              <svg
                aria-hidden="true"
                viewBox="0 0 16 16"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.75"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="size-4 text-mute"
              >
                <path d="m6 3 5 5-5 5" />
              </svg>
            </span>
          </Link>
        </div>

        {/* Computers have room for the list beside the summary. */}
        <div className="hidden flex-col gap-4 lg:flex">
          <SearchField />
          <ExpenseList groups={groupByDay(expenses)} />
        </div>
      </div>
    </PageShell>
  );
}

function MonthButton({ label, direction }: { label: string; direction: "previous" | "next" }) {
  return (
    <button
      type="button"
      aria-label={label}
      className={`press inline-flex size-11 select-none items-center justify-center rounded-full bg-canvas text-ink shadow-card hover:bg-canvas-soft-2 ${focusRing}`}
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 16 16"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="size-4"
      >
        <path d={direction === "previous" ? "M10 3 5 8l5 5" : "m6 3 5 5-5 5"} />
      </svg>
    </button>
  );
}
