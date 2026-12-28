"use client";

import Link from "next/link";
import { useId, useRef } from "react";
import { formatBaht } from "@/utils/money";

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-link";

// A day key ("2026-12-27") is a Bangkok calendar date, so read it as a plain date in UTC.
const weekdayFormat = new Intl.DateTimeFormat("en-GB", { weekday: "short", timeZone: "UTC" });

type DayPickerProps = {
  /** Only the days that have spending, oldest first. */
  days: readonly { key: string; total: number }[];
  monthLabel: string;
  /** The day the list is filtered to, or null for the whole month. */
  selectedDay: string | null;
  /** The month in the URL, or null when it is the current month (no ?month=). */
  month: string | null;
};

/** The Expenses URL for one day of the month, or the whole month when day is null. */
function expensesHref(month: string | null, day: string | null): string {
  const params = new URLSearchParams();
  if (month) params.set("month", month);
  if (day) params.set("day", day);
  const query = params.toString();
  return query ? `/expenses?${query}` : "/expenses";
}

// Filters the list to one day, kept in the URL (?day=) so Back and reload
// keep it. Days with no spending aren't offered: they would show an empty list.
export function DayPicker({ days, monthLabel, selectedDay, month }: DayPickerProps) {
  const pickerId = useId();
  const popover = useRef<HTMLDivElement>(null);
  const close = () => popover.current?.hidePopover();

  if (days.length === 0) return null;

  return (
    <>
      <button
        type="button"
        popoverTarget={pickerId}
        aria-label={`Filter ${monthLabel} by day`}
        className={`day-anchor press inline-flex h-11 shrink-0 select-none items-center gap-2 rounded-xl px-3 text-[15px] font-medium [-webkit-touch-callout:none] ${focusRing} ${
          selectedDay ? "bg-ink text-on-ink" : "bg-canvas-soft-2 text-ink"
        }`}
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 16 16"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="size-4"
        >
          <rect x="2.5" y="3.5" width="11" height="10" rx="2" />
          <path d="M2.5 7h11M5.5 2v3M10.5 2v3" />
        </svg>
        {selectedDay ? Number(selectedDay.slice(8)) : "Day"}
      </button>

      <div
        ref={popover}
        id={pickerId}
        popover="auto"
        className="menu-pop day-pop w-[min(20rem,calc(100vw-2rem))] rounded-2xl bg-canvas p-3 text-ink shadow-float"
      >
        <div className="flex items-center justify-between gap-2 px-1 pb-2">
          <p className="text-sm text-body">
            {days.length} {days.length === 1 ? "day" : "days"} with spending
          </p>
          <Link
            href={expensesHref(month, null)}
            replace
            scroll={false}
            onClick={close}
            aria-current={selectedDay ? undefined : "true"}
            className={`press inline-flex h-9 select-none items-center rounded-full px-3 text-sm font-medium ${focusRing} ${
              selectedDay ? "bg-canvas-soft-2 text-ink" : "bg-ink text-on-ink"
            }`}
          >
            All of {monthLabel}
          </Link>
        </div>
        {/* Scrolls inside itself without moving the page behind it. */}
        <ul className="grid max-h-[50dvh] grid-cols-4 gap-1.5 overflow-y-auto overscroll-contain">
          {days.map((day) => {
            const date = new Date(`${day.key}T00:00:00Z`);
            const selected = day.key === selectedDay;
            return (
              <li key={day.key}>
                <Link
                  href={expensesHref(month, day.key)}
                  replace
                  scroll={false}
                  onClick={close}
                  aria-current={selected ? "date" : undefined}
                  aria-label={`${weekdayFormat.format(date)} ${Number(day.key.slice(8))}, ${formatBaht(day.total)}`}
                  className={`press flex h-14 w-full select-none flex-col items-center justify-center rounded-xl ${focusRing} ${
                    selected ? "bg-ink text-on-ink" : "hover:bg-canvas-soft-2"
                  }`}
                >
                  <span className={`text-[11px] uppercase ${selected ? "text-on-ink/70" : "text-body"}`}>
                    {weekdayFormat.format(date)}
                  </span>
                  <span className="text-[17px] font-semibold tabular-nums leading-6">
                    {Number(day.key.slice(8))}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </>
  );
}
