"use client";

import Link from "next/link";
import { useId, useRef, useState } from "react";
import { homeHref } from "@/features/expenses/expense-search-params";

const shortMonth = new Intl.DateTimeFormat("en-GB", { month: "short", timeZone: "UTC" });
const MONTHS = Array.from({ length: 12 }, (_, index) => ({
  number: String(index + 1).padStart(2, "0"),
  label: shortMonth.format(new Date(Date.UTC(2000, index, 1))),
}));

type MonthPickerProps = {
  /** The month on screen, "YYYY-MM". */
  monthKey: string;
  /** This month in Bangkok time. Later months can't be picked. */
  currentKey: string;
  label: string;
  /** Months that have at least one expense; they get a dot. */
  monthsWithData: readonly string[];
  /** Finished months that spent more than their limit; their dot is red. */
  monthsOverLimit: readonly string[];
};

// Tap the month name to jump to any month: a native popover, so the browser handles
// opening, closing, Escape, tapping outside and returning focus.
export function MonthPicker({ monthKey, currentKey, label, monthsWithData, monthsOverLimit }: MonthPickerProps) {
  const pickerId = useId();
  const popover = useRef<HTMLDivElement>(null);
  const currentYear = Number(currentKey.slice(0, 4));
  const firstYear = Math.min(
    Number((monthsWithData[0] ?? currentKey).slice(0, 4)),
    Number(monthKey.slice(0, 4)),
  );
  // Starts on the year on screen. The page passes a new key per month, so this resets.
  const [year, setYear] = useState(Number(monthKey.slice(0, 4)));
  const withData = new Set(monthsWithData);
  const overLimit = new Set(monthsOverLimit);

  return (
    <>
      <button
        type="button"
        popoverTarget={pickerId}
        aria-label={`${label} ${monthKey.slice(0, 4)}. Choose a month`}
        className={`month-anchor press -mx-1 inline-flex select-none items-center gap-1.5 rounded-xl px-1 [-webkit-touch-callout:none] focus-ring`}
      >
        {label}
        <svg
          aria-hidden="true"
          viewBox="0 0 16 16"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="mt-1 size-5 text-mute"
        >
          <path d="m4 6 4 4 4-4" />
        </svg>
      </button>

      <div
        ref={popover}
        id={pickerId}
        popover="auto"
        className="menu-pop month-pop w-72 rounded-2xl bg-canvas p-3 text-ink shadow-float"
      >
        <div className="flex items-center justify-between pb-2">
          <YearButton
            label={`Previous year, ${year - 1}`}
            direction="previous"
            disabled={year <= firstYear}
            onClick={() => setYear(year - 1)}
          />
          <p className="text-[17px] font-semibold tabular-nums tracking-[-0.3px]" aria-live="polite">
            {year}
          </p>
          <YearButton
            label={`Next year, ${year + 1}`}
            direction="next"
            disabled={year >= currentYear}
            onClick={() => setYear(year + 1)}
          />
        </div>

        <ul className="grid grid-cols-3 gap-1.5">
          {MONTHS.map((month) => {
            const key = `${year}-${month.number}`;
            const selected = key === monthKey;
            const later = key > currentKey;
            const dot = withData.has(key);
            const over = overLimit.has(key);
            const base = "relative flex h-11 w-full items-center justify-center rounded-xl text-[15px] font-medium";
            return (
              <li key={key}>
                {later ? (
                  <span aria-disabled="true" className={`${base} text-mute opacity-50`}>
                    {month.label}
                  </span>
                ) : (
                  <Link
                    href={homeHref({ month: key === currentKey ? null : key })}
                    replace
                    scroll={false}
                    aria-current={selected ? "date" : undefined}
                    onClick={() => popover.current?.hidePopover()}
                    className={`press ${base} select-none focus-ring ${
                      selected ? "bg-ink text-on-ink" : "hover:bg-canvas-soft-2"
                    }`}
                  >
                    {month.label}
                    {dot && (
                      <span
                        aria-hidden="true"
                        className={`absolute bottom-1.5 rounded-full ${over ? "size-1.5" : "size-1"} ${
                          selected ? "bg-on-ink" : over ? "bg-[var(--bad-fg)]" : "bg-link"
                        }`}
                      />
                    )}
                    {dot && <span className="sr-only">{over ? ", over the limit" : ", has expenses"}</span>}
                  </Link>
                )}
              </li>
            );
          })}
        </ul>

        {/* The key: colour is never the only cue (screen readers hear it per month). */}
        <div aria-hidden="true" className="mt-3 flex gap-4 border-t border-hairline px-1 pt-2.5 text-xs font-normal tracking-normal text-body">
          <span className="inline-flex items-center gap-1.5">
            <span className="size-1 rounded-full bg-link" />
            Has expenses
          </span>
          {monthsOverLimit.length > 0 && (
            <span className="inline-flex items-center gap-1.5">
              <span className="size-1.5 rounded-full bg-[var(--bad-fg)]" />
              Over the limit
            </span>
          )}
        </div>
      </div>
    </>
  );
}

function YearButton({
  label,
  direction,
  disabled,
  onClick,
}: {
  label: string;
  direction: "previous" | "next";
  disabled: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className={`press inline-flex size-11 select-none items-center justify-center rounded-full hover:bg-canvas-soft-2 disabled:opacity-30 focus-ring`}
    >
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
    </button>
  );
}
