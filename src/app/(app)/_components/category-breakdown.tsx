import Link from "next/link";
import {
  CategoryIcon,
  categoryColor,
  categoryColorRank,
  categoryLook,
  type DefaultCategory,
} from "@/app/(app)/_components/category-icon";
import type { CategoryTotal } from "@/features/expenses/summary";
import { formatBaht } from "@/utils/money";

// Text inside a solid block: white, except near-black on yellow and gray (see globals.css).
const LABEL_ON_FILL: Record<DefaultCategory, string> = {
  Transport: "var(--on-cat)",
  Food: "var(--on-cat)",
  Travel: "var(--on-cat)",
  Bills: "var(--on-cat-bills)",
  Shopping: "var(--on-cat)",
  Health: "var(--on-cat)",
  Fun: "var(--on-cat)",
  Other: "var(--on-cat-other)",
};

const percent = new Intl.NumberFormat("en-GB", { style: "percent", maximumFractionDigits: 0 });

const focusRing =
  "focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-link";

type CategoryBreakdownProps = {
  totals: readonly CategoryTotal[];
  monthTotal: number;
  /** "December", for the empty month message. */
  monthLabel: string;
  /** The Expenses list filtered to one category for this month. */
  categoryHref: (categoryId: string) => string;
};

export function CategoryBreakdown({ totals, monthTotal, monthLabel, categoryHref }: CategoryBreakdownProps) {
  const top = totals[0];
  if (!top || monthTotal <= 0) {
    return (
      <section aria-labelledby="categories-title" className="rounded-[22px] bg-canvas p-5 shadow-card">
        <h2 id="categories-title" className="text-sm text-body">
          By category
        </h2>
        <p className="mt-1 text-[15px] text-body">Nothing spent in {monthLabel} yet.</p>
      </section>
    );
  }
  const largest = top.total;
  return (
    <section aria-labelledby="categories-title" className="rounded-[22px] bg-canvas p-5 shadow-card">
      <h2 id="categories-title" className="text-sm text-body">
        By category
      </h2>
      <p className="mt-1 text-[17px] font-semibold tracking-[-0.3px]">
        {totals.length === 1 ? "All on" : "Most on"} {top.category}{" "}
        <span className="font-normal text-body">· {formatBaht(top.total)}</span>
      </p>

      {/* Tall split bar: one block per category, its share printed inside where it fits.
          Fixed colour order (the validated one), so neighbours stay colourblind-safe;
          the biggest category is the widest block with the biggest number. */}
      <div
        role="img"
        aria-label={`Share of spending: ${totals
          .map((entry) => `${entry.category} ${percent.format(entry.total / monthTotal)}`)
          .join(", ")}`}
        className="mt-4 flex h-7 gap-0.5"
      >
        {[...totals]
          .sort((a, b) => categoryColorRank(a.category) - categoryColorRank(b.category))
          .map((entry) => {
          const share = entry.total / monthTotal;
          return (
            <span
              key={entry.categoryId}
              className="flex min-w-0 items-center overflow-visible rounded-[4px] text-[11px] font-semibold tabular-nums"
              style={{
                flexGrow: entry.total,
                flexBasis: 0,
                backgroundColor: categoryColor(entry.category).solid,
                color: LABEL_ON_FILL[categoryLook(entry.category)],
              }}
            >
              {/* Only when it fits: about 10% of the bar is room for "27%". The padding sits
                  on the label, not the block, so every block stays exactly to scale. */}
              {share >= 0.1 ? <span className="pl-1.5">{percent.format(share)}</span> : null}
            </span>
          );
        })}
      </div>
      {/* Each row opens this month's expenses in that category, like an iOS disclosure row. */}
      <ul className="-mx-2 mt-3 divide-y divide-hairline">
        {totals.map((entry) => (
          <li key={entry.categoryId}>
            <Link
              href={categoryHref(entry.categoryId)}
              className={`press flex items-center gap-3 rounded-xl px-2 py-2.5 select-none [-webkit-touch-callout:none] hover:bg-canvas-soft-2 ${focusRing}`}
            >
              <CategoryIcon category={entry.category} />
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline justify-between gap-3">
                  <p className="flex min-w-0 items-center gap-2 text-[15px] font-medium">
                    <span
                      aria-hidden="true"
                      className="size-2 shrink-0 rounded-full"
                      style={{ backgroundColor: categoryColor(entry.category).solid }}
                    />
                    <span className="truncate">{entry.category}</span>
                  </p>
                  <p className="text-[15px] font-medium tabular-nums">{formatBaht(entry.total)}</p>
                </div>
                <p className="text-xs text-body tabular-nums">
                  {entry.count} {entry.count === 1 ? "expense" : "expenses"} ·{" "}
                  {percent.format(entry.total / monthTotal)}
                </p>
                {/* Ranked bars on one baseline, scaled to the largest category. */}
                <div aria-hidden="true" className="mt-1.5 h-1.5 rounded-full bg-canvas-soft-2">
                  <div
                    className="h-full rounded-full"
                    style={{
                      width: `${(entry.total / largest) * 100}%`,
                      backgroundColor: categoryColor(entry.category).solid,
                    }}
                  />
                </div>
              </div>
              <svg
                aria-hidden="true"
                viewBox="0 0 16 16"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.75"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="size-4 shrink-0 text-mute"
              >
                <path d="m6 3 5 5-5 5" />
              </svg>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
