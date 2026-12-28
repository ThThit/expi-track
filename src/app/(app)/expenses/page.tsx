import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { DayPicker } from "@/app/(app)/_components/day-picker";
import { EditExpenseFromUrl } from "@/app/(app)/_components/edit-expense-from-url";
import { ExpenseList } from "@/app/(app)/_components/expense-list";
import { LargeTitle, PageShell } from "@/app/(app)/_components/page-shell";
import { SearchField } from "@/app/(app)/_components/search-field";
import { getMonthExpenses } from "@/features/expenses/month-expenses";
import { parseMonthSearchParams } from "@/features/expenses/month-search-params";
import { groupByDay, sumAmounts } from "@/features/expenses/summary";
import { getSession } from "@/lib/session";
import { bangkokDayKey, formatBangkokDay, formatBangkokMonth } from "@/utils/bangkok-time";
import { formatBaht } from "@/utils/money";

export const metadata: Metadata = {
  title: "Expenses · Expi Track",
};

export default function ExpensesPage({ searchParams }: PageProps<"/expenses">) {
  return (
    <PageShell>
      {/* The session and the data are per request, so they stream in behind this boundary. */}
      <Suspense fallback={<p className="py-10 text-center text-sm text-body">Loading your expenses…</p>}>
        <ExpensesContent searchParams={searchParams} />
      </Suspense>
    </PageShell>
  );
}

async function ExpensesContent({
  searchParams,
}: {
  searchParams: PageProps<"/expenses">["searchParams"];
}) {
  const session = await getSession();
  if (!session) redirect("/sign-in");

  // ?month=2026-11 picks the month (Home links here with it). Anything else shows this month.
  // ?day=2026-11-14 filters to one day of that month; a day outside it is ignored.
  const currentKey = bangkokDayKey(new Date()).slice(0, 7);
  const { monthKey, isCurrent, day, editId } = parseMonthSearchParams(await searchParams, currentKey);
  const expenses = await getMonthExpenses(session.user.id, monthKey);
  const allGroups = groupByDay(expenses);
  const dayGroup = day ? allGroups.find((group) => group.key === day) : undefined;
  const groups = dayGroup ? [dayGroup] : allGroups;
  const shown = dayGroup ? dayGroup.expenses : expenses;
  // Links keep the month and day filter; ?edit=<id> opens that expense.
  const expensesHref = (edit?: string) => {
    const query = new URLSearchParams();
    if (!isCurrent) query.set("month", monthKey);
    if (dayGroup) query.set("day", dayGroup.key);
    if (edit) query.set("edit", edit);
    return query.size > 0 ? `/expenses?${query}` : "/expenses";
  };

  return (
    <>
      <LargeTitle eyebrow={`${formatBangkokMonth(monthKey)} ${monthKey.slice(0, 4)}`} title="Expenses" />
      <p className="-mt-2 mb-4 text-sm text-body tabular-nums">
        {dayGroup ? `${formatBangkokDay(dayGroup.date)} · ` : ""}
        {shown.length} {shown.length === 1 ? "expense" : "expenses"} · {formatBaht(sumAmounts(shown))}
      </p>
      <div className="flex max-w-2xl flex-col gap-4">
        <div className="flex items-center gap-2">
          <div className="min-w-0 flex-1">
            <SearchField />
          </div>
          {/* Phones and computers. Oldest day first, like a calendar. */}
          <DayPicker
            days={allGroups.map((group) => ({ key: group.key, total: group.total })).reverse()}
            monthLabel={formatBangkokMonth(monthKey)}
            selectedDay={dayGroup?.key ?? null}
            month={isCurrent ? null : monthKey}
          />
        </div>
        {expenses.length > 0 ? (
          <ExpenseList groups={groups} editHref={expensesHref} />
        ) : (
          <p className="rounded-[18px] bg-canvas px-5 py-8 text-center text-[15px] text-body shadow-card">
            No expenses in {formatBangkokMonth(monthKey)}.
          </p>
        )}
      </div>
      {editId && (
        <Suspense fallback={null}>
          <EditExpenseFromUrl editId={editId} closeHref={expensesHref()} />
        </Suspense>
      )}
    </>
  );
}
