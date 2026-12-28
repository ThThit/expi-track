import Link from "next/link";
import { CategoryIcon } from "@/app/(app)/_components/category-icon";
import type { DayGroup } from "@/features/expenses/summary";
import {
  bangkokDayKey,
  formatBangkokDay,
  formatBangkokDayWithYear,
  formatBangkokTime,
} from "@/utils/bangkok-time";
import { formatBaht } from "@/utils/money";

const focusRing =
  "focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-link";

type ExpenseListProps = {
  groups: readonly DayGroup[];
  /** The link that opens an expense for editing: this page with ?edit=<id>. */
  editHref: (expenseId: string) => string;
};

export function ExpenseList({ groups, editHref }: ExpenseListProps) {
  // Search results can reach back into another year; only those days need the year.
  const thisYear = bangkokDayKey(new Date()).slice(0, 4);
  return (
    <section aria-labelledby="expenses-title">
      <h2 id="expenses-title" className="sr-only">
        Expenses by day
      </h2>
      <div className="flex flex-col gap-5">
        {groups.map((group) => (
          <div key={group.key}>
            {/* Sticks under the frosted top bar while its day scrolls, like iOS list headers. */}
            <h3 className="sticky top-[calc(3.5rem+env(safe-area-inset-top))] z-10 -mx-1 flex items-baseline justify-between bg-canvas-soft/85 px-1 py-2 backdrop-blur-xl">
              <span className="text-[13px] font-semibold uppercase tracking-[0.2px] text-body">
                {group.key.startsWith(thisYear)
                  ? formatBangkokDay(group.date)
                  : formatBangkokDayWithYear(group.date)}
              </span>
              <span className="text-[13px] text-body tabular-nums">{formatBaht(group.total)}</span>
            </h3>
            <ul className="divide-y divide-hairline overflow-hidden rounded-[18px] bg-canvas shadow-card">
              {group.expenses.map((expense) => (
                <li key={expense.id}>
                  {/* replace + no scroll: opening an expense keeps your place in the list. */}
                  <Link
                    href={editHref(expense.id)}
                    replace
                    scroll={false}
                    className={`press flex items-center gap-3 px-4 py-3 select-none [-webkit-touch-callout:none] hover:bg-canvas-soft-2 ${focusRing}`}
                  >
                    <CategoryIcon category={expense.category} />
                    <div className="min-w-0 flex-1">
                      {expense.note ? (
                        <p className="truncate text-[15px] font-medium leading-5">
                          {expense.note}
                        </p>
                      ) : (
                        <p className="truncate text-[15px] leading-5 text-body italic">No note</p>
                      )}
                      <p className="mt-0.5 text-xs text-body tabular-nums">
                        {expense.category} · {formatBangkokTime(expense.paidAt)} ·{" "}
                        {expense.source === "claude" ? "Claude" : "Manual"}
                      </p>
                    </div>
                    <p className="text-[15px] font-medium tabular-nums">{formatBaht(expense.amount)}</p>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
}
