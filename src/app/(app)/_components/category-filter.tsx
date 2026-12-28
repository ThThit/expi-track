import Link from "next/link";
import { categoryColor } from "@/app/(app)/_components/category-icon";

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-link";

type CategoryFilterProps = {
  /** The categories to offer, in the order to show them, each with its filter link. */
  options: readonly { id: string; name: string; count: number; href: string }[];
  /** The category the list is filtered to, or null for all. */
  selectedId: string | null;
  /** The link with no category filter, other filters kept. */
  allHref: string;
};

// A scope bar like iOS Mail's: one row of chips that scrolls sideways on a phone.
// Each chip is a link (?category=), so Back and reload keep the filter.
export function CategoryFilter({ options, selectedId, allHref }: CategoryFilterProps) {
  if (options.length === 0) return null;
  const chip = `press inline-flex h-9 shrink-0 select-none items-center gap-2 rounded-full px-3.5 text-sm font-medium whitespace-nowrap [-webkit-touch-callout:none] ${focusRing}`;
  const on = "bg-ink text-on-ink";
  const off = "bg-canvas text-ink shadow-card hover:bg-canvas-soft-2";

  return (
    <nav aria-label="Filter by category">
      {/* Bleeds to the screen edge on phones so chips scroll out of view instead of being cut
          at the page margin; the padding keeps the first and last chip in line with the page. */}
      <ul className="-mx-4 flex gap-2 overflow-x-auto overscroll-x-contain px-4 py-1 [scrollbar-width:none] lg:mx-0 lg:flex-wrap lg:overflow-visible lg:px-0 [&::-webkit-scrollbar]:hidden">
        <li>
          <Link
            href={allHref}
            replace
            scroll={false}
            aria-current={selectedId ? undefined : "true"}
            className={`${chip} ${selectedId ? off : on}`}
          >
            All
          </Link>
        </li>
        {options.map((option) => {
          const selected = option.id === selectedId;
          return (
            <li key={option.id}>
              {/* Tapping the chosen chip again shows every category. */}
              <Link
                href={selected ? allHref : option.href}
                replace
                scroll={false}
                aria-current={selected ? "true" : undefined}
                aria-label={`${option.name}, ${option.count} ${option.count === 1 ? "expense" : "expenses"}`}
                className={`${chip} ${selected ? on : off}`}
              >
                <span
                  aria-hidden="true"
                  className="size-2 rounded-full"
                  style={{ backgroundColor: categoryColor(option.name).solid }}
                />
                {option.name}
                <span className={`tabular-nums ${selected ? "text-on-ink/70" : "text-body"}`}>
                  {option.count}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
