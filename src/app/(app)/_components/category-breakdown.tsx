import { CATEGORY_COLOR_ORDER, CATEGORY_COLORS, CategoryIcon } from "@/app/(app)/_components/category-icon";
import type { CategoryName } from "@/app/(app)/_data/sample-expenses";
import type { CategoryTotal } from "@/app/(app)/_data/summary";
import { formatBaht } from "@/utils/money";

// Text inside a solid block: white, except near-black on yellow and gray (see globals.css).
const LABEL_ON_FILL: Record<CategoryName, string> = {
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

export function CategoryBreakdown({ totals, monthTotal }: { totals: readonly CategoryTotal[]; monthTotal: number }) {
  const top = totals[0];
  const largest = top?.total ?? 1;
  return (
    <section aria-labelledby="categories-title" className="rounded-[22px] bg-canvas p-5 shadow-card">
      <h2 id="categories-title" className="text-sm text-body">
        By category
      </h2>
      {top ? (
        <p className="mt-1 text-[17px] font-semibold tracking-[-0.3px]">
          Most on {top.category}{" "}
          <span className="font-normal text-body">· {formatBaht(top.total)}</span>
        </p>
      ) : null}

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
        {CATEGORY_COLOR_ORDER.map((category) => {
          const entry = totals.find((total) => total.category === category);
          if (!entry) return null;
          const share = entry.total / monthTotal;
          return (
            <span
              key={category}
              className="flex min-w-0 items-center overflow-visible rounded-[4px] text-[11px] font-semibold tabular-nums"
              style={{
                flexGrow: entry.total,
                flexBasis: 0,
                backgroundColor: CATEGORY_COLORS[category].solid,
                color: LABEL_ON_FILL[category],
              }}
            >
              {/* Only when it fits: about 10% of the bar is room for "27%". The padding sits
                  on the label, not the block, so every block stays exactly to scale. */}
              {share >= 0.1 ? <span className="pl-1.5">{percent.format(share)}</span> : null}
            </span>
          );
        })}
      </div>
      <ul className="mt-3 divide-y divide-hairline">
        {totals.map((entry) => (
          <li key={entry.category} className="flex items-center gap-3 py-2.5">
            <CategoryIcon category={entry.category} />
            <div className="min-w-0 flex-1">
              <div className="flex items-baseline justify-between gap-3">
                <p className="flex items-center gap-2 text-[15px] font-medium">
                  <span
                    aria-hidden="true"
                    className="size-2 rounded-full"
                    style={{ backgroundColor: CATEGORY_COLORS[entry.category].solid }}
                  />
                  {entry.category}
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
                    backgroundColor: CATEGORY_COLORS[entry.category].solid,
                  }}
                />
              </div>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
