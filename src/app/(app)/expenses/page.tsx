import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { CategoryFilter } from "@/app/(app)/_components/category-filter";
import { categoryColorRank } from "@/app/(app)/_components/category-icon";
import { DayPicker } from "@/app/(app)/_components/day-picker";
import { EditExpenseFromUrl } from "@/app/(app)/_components/edit-expense-from-url";
import { ExpenseList } from "@/app/(app)/_components/expense-list";
import { LargeTitle, PageShell } from "@/app/(app)/_components/page-shell";
import { SearchField } from "@/app/(app)/_components/search-field";
import {
  findExpenses,
  getCategoryCounts,
  SEARCH_LIMIT,
  type ExpenseScope,
} from "@/features/expenses/expense-queries";
import {
  expensesHref,
  parseExpenseSearchParams,
  type ExpensesView,
} from "@/features/expenses/expense-search-params";
import { groupByDay, sumAmounts } from "@/features/expenses/summary";
import { getSession } from "@/lib/session";
import { bangkokDayKey, formatBangkokDay, formatBangkokMonth } from "@/utils/bangkok-time";
import { formatBaht } from "@/utils/money";

export const metadata: Metadata = {
  title: "Expenses · Expi Track",
};

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-link";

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
  const userId = session.user.id;

  // ?month=2026-11 picks the month (Home links here with it). Anything else shows this month.
  // ?q= searches notes in every month instead. ?category= and ?day= narrow the list.
  const currentKey = bangkokDayKey(new Date()).slice(0, 7);
  const selection = parseExpenseSearchParams(await searchParams, currentKey);
  const { monthKey, isCurrent, query } = selection;
  const monthLabel = formatBangkokMonth(monthKey);
  const scope: ExpenseScope = query ? { kind: "search", query } : { kind: "month", monthKey };

  // Both queries filter by the user, so the raw ?category= id is safe to pass: another
  // user's id finds nothing. The counts hold only the user's own categories, so an id that
  // isn't one of them is dropped from the filter, the chips and the links.
  const [categoryCounts, found] = await Promise.all([
    getCategoryCounts(userId, scope),
    findExpenses(userId, scope, selection.categoryId),
  ]);
  const category = categoryCounts.find((entry) => entry.id === selection.categoryId) ?? null;
  // An id that isn't the user's: show the unfiltered list rather than an empty one.
  const { expenses, truncated } =
    selection.categoryId && !category ? await findExpenses(userId, scope, null) : found;

  // A day belongs to one month, so a search across months ignores it.
  const day = scope.kind === "month" ? selection.day : null;
  const allGroups = groupByDay(expenses);
  const groups = day ? allGroups.filter((group) => group.key === day) : allGroups;
  const shown = groups.flatMap((group) => group.expenses);

  // Every link keeps the rest of the view; each control changes only its own part.
  const view: ExpensesView = {
    month: isCurrent ? null : monthKey,
    query,
    categoryId: category?.id ?? null,
    day,
  };
  const linkTo = (change: Partial<ExpensesView>) => expensesHref({ ...view, ...change });
  const filtered = Boolean(query || category || day);
  const clearHref = expensesHref({ month: view.month });

  // Categories with something to show, plus the chosen one even when it has nothing here.
  // The fixed colour order keeps chips in the same place from month to month.
  const categoryOptions = categoryCounts
    .filter((entry) => entry.count > 0 || entry.id === category?.id)
    .sort(
      (a, b) => categoryColorRank(a.name) - categoryColorRank(b.name) || a.name.localeCompare(b.name),
    )
    .map((entry) => ({
      id: entry.id,
      name: entry.name,
      count: entry.count,
      // Changing category starts the month over: the day chosen may have none of it.
      href: linkTo({ categoryId: entry.id, day: null }),
    }));

  const dayLabel = day ? formatBangkokDay(new Date(`${day}T12:00:00+07:00`)) : null;
  const what = category ? `${category.name} expenses` : "expenses";
  const emptyMessage = query
    ? `No ${category ? `${category.name} ` : ""}notes match “${query}”.`
    : dayLabel
      ? `No ${what} on ${dayLabel}.`
      : `No ${what} in ${monthLabel}.`;

  return (
    <>
      <LargeTitle
        eyebrow={query ? "Search · all months" : `${monthLabel} ${monthKey.slice(0, 4)}`}
        title="Expenses"
      />
      <div className="-mt-2 mb-4 flex items-baseline justify-between gap-3">
        <p className="min-w-0 text-sm text-body tabular-nums">
          {summaryLine({ count: shown.length, total: sumAmounts(shown), query, truncated, dayLabel, category: category?.name ?? null })}
        </p>
        {filtered && (
          <Link
            href={clearHref}
            replace
            scroll={false}
            className={`shrink-0 rounded text-sm font-medium text-link ${focusRing}`}
          >
            Clear
          </Link>
        )}
      </div>

      <div className="flex max-w-2xl flex-col gap-3">
        <div className="flex items-center gap-2">
          <div className="min-w-0 flex-1">
            <SearchField query={query} month={view.month} categoryId={view.categoryId ?? null} />
          </div>
          {/* Phones and computers. Oldest day first, like a calendar. Not while searching:
              results come from every month. */}
          {scope.kind === "month" && (
            <DayPicker
              days={allGroups
                .map((group) => ({ key: group.key, total: group.total, href: linkTo({ day: group.key }) }))
                .reverse()}
              monthLabel={monthLabel}
              selectedDay={day}
              allHref={linkTo({ day: null })}
            />
          )}
        </div>
        <CategoryFilter
          options={categoryOptions}
          selectedId={category?.id ?? null}
          allHref={linkTo({ categoryId: null, day: null })}
        />

        <div className="mt-1">
          {shown.length > 0 ? (
            <ExpenseList groups={groups} editHref={(id) => linkTo({ edit: id })} />
          ) : (
            <div className="rounded-[18px] bg-canvas px-5 py-8 text-center shadow-card">
              <p className="text-[15px] text-body">
                {emptyMessage}
              </p>
              {filtered && (
                <Link
                  href={clearHref}
                  replace
                  scroll={false}
                  className={`press mt-4 inline-flex h-11 select-none items-center rounded-full bg-canvas-soft-2 px-5 text-[15px] font-medium text-ink ${focusRing}`}
                >
                  Show all of {monthLabel}
                </Link>
              )}
            </div>
          )}
          {truncated && (
            <p className="mt-4 text-center text-sm text-body">
              Showing the newest {SEARCH_LIMIT} matches. Add more words to narrow the search.
            </p>
          )}
        </div>
      </div>

      {selection.editId && (
        <Suspense fallback={null}>
          <EditExpenseFromUrl editId={selection.editId} closeHref={linkTo({})} />
        </Suspense>
      )}
    </>
  );
}

/** "Food · 12 expenses · ฿1,240.00", or "3 matches for “coffee” · ฿135.00". */
function summaryLine({
  count,
  total,
  query,
  truncated,
  dayLabel,
  category,
}: {
  count: number;
  total: number;
  query: string | null;
  truncated: boolean;
  dayLabel: string | null;
  category: string | null;
}): string {
  const counted = query
    ? `${truncated ? "Newest " : ""}${count} ${count === 1 ? "match" : "matches"} for “${query}”`
    : `${count} ${count === 1 ? "expense" : "expenses"}`;
  return [dayLabel, category, counted, formatBaht(total)].filter(Boolean).join(" · ");
}
