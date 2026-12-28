import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { CategoryBreakdown } from "@/app/(app)/_components/category-breakdown";
import { EditExpenseFromUrl } from "@/app/(app)/_components/edit-expense-from-url";
import { ExpenseList } from "@/app/(app)/_components/expense-list";
import { MonthPicker } from "@/app/(app)/_components/month-picker";
import { MonthTotalCard } from "@/app/(app)/_components/month-total-card";
import { LargeTitle, PageShell } from "@/app/(app)/_components/page-shell";
import { SearchField } from "@/app/(app)/_components/search-field";
import { getExpenseMonths, getMonthExpenses, getMonthTotal } from "@/features/expenses/expense-queries";
import { expensesHref, parseExpenseSearchParams } from "@/features/expenses/expense-search-params";
import { dailyTotals, groupByDay, sumAmounts, totalsByCategory } from "@/features/expenses/summary";
import { getSession } from "@/lib/session";
import {
  bangkokDayKey,
  daysInMonth,
  formatBangkokMonth,
  nextMonthKey,
  previousMonthKey,
} from "@/utils/bangkok-time";

export const metadata: Metadata = {
  title: "Home · Expi Track",
};

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-link";

export default function HomePage({ searchParams }: PageProps<"/home">) {
  return (
    <PageShell>
      {/* The session and the data are per request, so they stream in behind this boundary. */}
      <Suspense fallback={<p className="py-10 text-center text-sm text-body">Loading your month…</p>}>
        <HomeContent searchParams={searchParams} />
      </Suspense>
    </PageShell>
  );
}

async function HomeContent({ searchParams }: { searchParams: PageProps<"/home">["searchParams"] }) {
  const session = await getSession();
  if (!session) redirect("/sign-in");
  const userId = session.user.id;

  // ?month=2026-11 picks the month. Anything else, or a month still to come, shows this month.
  const todayKey = bangkokDayKey(new Date());
  const currentKey = todayKey.slice(0, 7);
  const { monthKey, isCurrent, editId } = parseExpenseSearchParams(await searchParams, currentKey);
  const month = isCurrent ? null : monthKey;
  // Links keep the month on screen; ?edit=<id> opens that expense (computers show the list here).
  const homeHref = (edit?: string) => {
    const query = new URLSearchParams();
    if (!isCurrent) query.set("month", monthKey);
    if (edit) query.set("edit", edit);
    return query.size > 0 ? `/home?${query}` : "/home";
  };
  const lastMonthKey = previousMonthKey(monthKey);
  const [expenses, previousTotal, monthsWithData] = await Promise.all([
    getMonthExpenses(userId, monthKey),
    getMonthTotal(userId, lastMonthKey),
    getExpenseMonths(userId),
  ]);
  const total = sumAmounts(expenses);
  const label = formatBangkokMonth(monthKey);

  return (
    <>
      <LargeTitle
        eyebrow={monthKey.slice(0, 4)}
        title={
          <MonthPicker
            key={monthKey}
            monthKey={monthKey}
            currentKey={currentKey}
            label={label}
            monthsWithData={monthsWithData}
          />
        }
        actions={
          <nav aria-label="Months" className="flex gap-2 pb-1">
            <MonthLink
              label={`Previous month, ${formatBangkokMonth(lastMonthKey)}`}
              direction="previous"
              href={`/home?month=${lastMonthKey}`}
            />
            {/* No months ahead of this one: nothing is spent there yet. */}
            <MonthLink
              label={`Next month, ${formatBangkokMonth(nextMonthKey(monthKey))}`}
              direction="next"
              href={isCurrent ? null : nextMonthKey(monthKey) === currentKey ? "/home" : `/home?month=${nextMonthKey(monthKey)}`}
            />
          </nav>
        }
      />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,380px)_minmax(0,1fr)] lg:items-start">
        <div className="flex flex-col gap-4 lg:sticky lg:top-20">
          <MonthTotalCard
            // A new month starts the chart fresh instead of keeping the last month's selected day.
            key={monthKey}
            total={total}
            count={expenses.length}
            daily={dailyTotals(expenses, monthKey, daysInMonth(monthKey))}
            // A past month is over, so every day of it counts.
            today={isCurrent ? Number(todayKey.slice(8, 10)) : daysInMonth(monthKey)}
            monthShort={label.slice(0, 3)}
            heading={isCurrent ? "Spent this month" : `Spent in ${label}`}
            previous={{ label: formatBangkokMonth(lastMonthKey), total: previousTotal }}
          />
          <CategoryBreakdown
            totals={totalsByCategory(expenses)}
            monthTotal={total}
            monthLabel={label}
            // Each category opens the Expenses list filtered to it, for this month.
            categoryHref={(categoryId) => expensesHref({ month, categoryId })}
          />

          {/* Phones: the list lives on its own tab; this row leads there, like an iOS disclosure row. */}
          <Link
            href={expensesHref({ month })}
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
          <SearchField query={null} month={month} categoryId={null} />
          <ExpenseList groups={groupByDay(expenses)} editHref={homeHref} />
        </div>
      </div>
      {editId && (
        <Suspense fallback={null}>
          <EditExpenseFromUrl editId={editId} closeHref={homeHref()} />
        </Suspense>
      )}
    </>
  );
}

function MonthLink({
  label,
  direction,
  href,
}: {
  label: string;
  direction: "previous" | "next";
  /** null: there is no month that way. */
  href: string | null;
}) {
  const shape = `inline-flex size-11 select-none items-center justify-center rounded-full bg-canvas text-ink shadow-card`;
  const icon = (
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
  );
  if (!href) {
    return (
      <span aria-disabled="true" aria-label={label} role="link" className={`${shape} opacity-40`}>
        {icon}
      </span>
    );
  }
  return (
    // replace: stepping through months shouldn't fill the Back button with every month seen.
    <Link
      href={href}
      replace
      scroll={false}
      aria-label={label}
      className={`press ${shape} hover:bg-canvas-soft-2 ${focusRing}`}
    >
      {icon}
    </Link>
  );
}
