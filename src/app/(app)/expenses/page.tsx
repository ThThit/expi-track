import type { Metadata } from "next";
import { ExpenseList } from "@/app/(app)/_components/expense-list";
import { LargeTitle, PageShell } from "@/app/(app)/_components/page-shell";
import { SearchField } from "@/app/(app)/_components/search-field";
import { getSampleMonthExpenses, SAMPLE_MONTH } from "@/app/(app)/_data/sample-expenses";
import { groupByDay, sumAmounts } from "@/app/(app)/_data/summary";
import { formatBaht } from "@/utils/money";

export const metadata: Metadata = {
  title: "Expenses · Expi Track",
};

export default function ExpensesPage() {
  // Hardcoded for now; phase 2 loads the signed-in user's expenses, filtered by the search.
  const expenses = getSampleMonthExpenses();

  return (
    <PageShell>
      <LargeTitle
        eyebrow={
          <>
            {SAMPLE_MONTH.label} {SAMPLE_MONTH.year} · <span className="text-ink">Sample data</span>
          </>
        }
        title="Expenses"
      />
      <p className="-mt-2 mb-4 text-sm text-body tabular-nums">
        {expenses.length} expenses · {formatBaht(sumAmounts(expenses))}
      </p>
      <div className="flex max-w-2xl flex-col gap-4">
        <SearchField />
        <ExpenseList groups={groupByDay(expenses)} />
      </div>
    </PageShell>
  );
}
