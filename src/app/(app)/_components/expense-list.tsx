import { CategoryIcon } from "@/app/(app)/_components/category-icon";
import type { DayGroup } from "@/features/expenses/summary";
import { formatBangkokDay, formatBangkokTime } from "@/utils/bangkok-time";
import { formatBaht } from "@/utils/money";

export function ExpenseList({ groups }: { groups: readonly DayGroup[] }) {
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
                {formatBangkokDay(group.date)}
              </span>
              <span className="text-[13px] text-body tabular-nums">{formatBaht(group.total)}</span>
            </h3>
            <ul className="divide-y divide-hairline overflow-hidden rounded-[18px] bg-canvas shadow-card">
              {group.expenses.map((expense) => (
                <li key={expense.id} className="flex items-center gap-3 px-4 py-3">
                  <CategoryIcon category={expense.category} />
                  <div className="min-w-0 flex-1">
                    {expense.note ? (
                      <p lang="th" className="truncate text-[15px] font-medium leading-5">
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
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
}
