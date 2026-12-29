"use client";

import { useState, type KeyboardEvent } from "react";
import { formatBaht } from "@/utils/money";

type DailyChartProps = {
  /** Daily totals in satang, index 0 = day 1. */
  daily: readonly number[];
  /** Day of the month that is today; later days are still to come. */
  today: number;
  monthShort: string;
};

// Geometry in SVG units; the viewBox scales to the card width (about 1 unit = 1px on a phone).
const WIDTH = 320;
const PLOT_TOP = 16;
const PLOT_HEIGHT = 120;
const BASELINE = PLOT_TOP + PLOT_HEIGHT;
// Dot matrix, like the landing page's background: one column of dots per day, on a
// faint grid of smaller dots. Dots sit on a square pitch, one column slot wide.
const DOT_RADIUS = 0.32; // share of the pitch: bar dots
const GRID_DOT_RADIUS = 0.11; // share of the pitch: the faint grid behind them
const MIN_PART = 0.35; // smallest top dot, as a share of a full one, so small days still show
// Grid steps in satang: ฿1,000, ฿2,000, ฿5,000, ฿10,000 and so on. One big day (a flight)
// picks a wider step instead of stacking a gridline for every ฿1,000.
const TICK_STEPS = [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000].map((baht) => baht * 100_000);
const MAX_TICKS = 4;
const WIDEST_STEP = 100_000_000; // ฿1,000,000

/** The smallest step that fits the highest day in at most MAX_TICKS gridlines. */
function tickStep(highest: number): number {
  // Past ฿4 million in one day the widest step is used and the gridlines stack: no real month gets there.
  return TICK_STEPS.find((step) => Math.ceil(highest / step) <= MAX_TICKS) ?? WIDEST_STEP;
}

const BAR = "var(--chart-bar)";
const TEXT_SECONDARY = "var(--body)";
const GRID = "var(--hairline)";
// The landing canvas's dot colour, so the grid matches it in light and dark.
const GRID_DOT = "rgb(var(--dot-ink) / 0.13)";
const GRID_LINE = "rgb(var(--dot-ink) / 0.3)";

/**
 * Spending per day as dot columns, one hue. Each full dot is one step of the scale; the
 * top dot shrinks to the part of a step that's left, so heights stay exact to compare. Tap or hover a day to read it in the header line,
 * like the iOS Health charts; arrow keys do the same. A hidden table carries every value.
 */
export function DailyChart({ daily, today, monthShort }: DailyChartProps) {
  const [selected, setSelected] = useState<number | null>(null);

  const days = daily.length;
  const highest = Math.max(...daily);
  const highestIndex = daily.indexOf(highest);
  const step = tickStep(highest);
  const top = Math.max(step, Math.ceil(highest / step) * step);
  const ticks = Array.from({ length: top / step }, (_, i) => (i + 1) * step);
  const slot = WIDTH / days;
  // As many whole rows of dots as fit; the scale spans exactly those rows.
  const rows = Math.floor(PLOT_HEIGHT / slot);
  const plotHeight = rows * slot;
  const y = (amount: number) => BASELINE - (amount / top) * plotHeight;
  const rowY = (row: number) => BASELINE - slot / 2 - row * slot;

  const shown = selected ?? highestIndex;
  // An empty month has no highest day; say so instead of "Highest day ฿0.00 · 1 Dec".
  const nothingSpent = highest === 0;
  const label = selected !== null ? "Selected day" : nothingSpent ? "No spending yet" : "Highest day";

  function select(index: number) {
    setSelected(Math.min(today - 1, Math.max(0, index)));
  }

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === "ArrowRight") select((selected ?? highestIndex) + 1);
    else if (event.key === "ArrowLeft") select((selected ?? highestIndex) - 1);
    else if (event.key === "Escape") setSelected(null);
    else return;
    event.preventDefault();
  }

  return (
    <figure className="mt-6">
      {/* Values lead, labels follow. */}
      <figcaption aria-live="polite" className="flex items-baseline justify-between gap-3">
        <span className="text-xs text-body">{label}</span>
        {nothingSpent && selected === null ? null : (
          <span className="text-sm">
            <span className="font-semibold tabular-nums">{formatBaht(daily[shown])}</span>{" "}
            <span className="text-body">
              · {shown + 1} {monthShort}
            </span>
          </span>
        )}
      </figcaption>

      <div
        tabIndex={0}
        role="group"
        aria-label="Spending per day. Use the left and right arrow keys to read a day."
        onKeyDown={onKeyDown}
        onPointerLeave={(event) => {
          if (event.pointerType === "mouse") setSelected(null);
        }}
        className="mt-2 rounded-md focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-link"
      >
        <svg aria-hidden="true" viewBox={`0 0 ${WIDTH} ${BASELINE + 1}`} className="block h-auto w-full touch-pan-y">
          {/* The faint dot grid, for the days so far only: where it stops, the month is up to. */}
          {daily.map((_, index) =>
            index + 1 <= today
              ? Array.from({ length: rows }, (_, row) => (
                  <circle
                    key={`grid-${index}-${row}`}
                    cx={index * slot + slot / 2}
                    cy={rowY(row)}
                    r={slot * GRID_DOT_RADIUS}
                    style={{ fill: GRID_DOT }}
                  />
                ))
              : null,
          )}

          {/* Recessive grid: dotted lines at clean baht steps, labels in secondary text. */}
          {ticks.map((tick) => (
            <g key={tick}>
              {/* Dotted, like the dot grid: round caps on zero-length dashes draw the dots, on
                  each column and halfway between, so they line up with the grid. */}
              <line
                x1={slot / 2}
                x2={WIDTH}
                y1={y(tick)}
                y2={y(tick)}
                style={{ stroke: GRID_LINE }}
                strokeWidth={1.25}
                strokeLinecap="round"
                strokeDasharray={`0 ${slot / 2}`}
              />
              {/* A card-coloured backing keeps the label clear of the dots behind it. Its
                  width is estimated (about 6 units a character at this size), no measuring. */}
              <rect
                x={WIDTH - formatBaht(tick).replace(".00", "").length * 6 - 6}
                y={y(tick) - 15}
                width={formatBaht(tick).replace(".00", "").length * 6 + 6}
                height={13}
                rx={3}
                style={{ fill: "var(--canvas)" }}
              />
              <text x={WIDTH} y={y(tick) - 4} textAnchor="end" fontSize={10} style={{ fill: TEXT_SECONDARY }} className="tabular-nums">
                {formatBaht(tick).replace(".00", "")}
              </text>
            </g>
          ))}

          {daily.map((amount, index) => {
            if (amount === 0) return null;
            const isSelected = index === selected;
            const filled = (amount / top) * rows;
            const whole = Math.floor(filled);
            // The part of a step above the last whole dot, drawn as a smaller dot.
            const part = filled - whole;
            const dots = Array.from({ length: whole }, () => 1);
            if (part > 0.05 || whole === 0) dots.push(Math.max(MIN_PART, Math.sqrt(part)));
            return (
              <g
                key={index}
                style={{ fill: BAR }}
                // Emphasis: once a day is picked, the others step back.
                fillOpacity={selected === null || isSelected ? 1 : 0.3}
                className="transition-[fill-opacity] duration-150"
              >
                {dots.map((size, row) => (
                  <circle key={row} cx={index * slot + slot / 2} cy={rowY(row)} r={slot * DOT_RADIUS * size} />
                ))}
              </g>
            );
          })}

          {/* Days still to come: a faint dot on the baseline so the month's length reads. */}
          {daily.map((_, index) =>
            index + 1 > today ? (
              <circle key={`future-${index}`} cx={index * slot + slot / 2} cy={BASELINE - 2} r={1.5} style={{ fill: GRID }} />
            ) : null,
          )}

          <line x1={0} x2={WIDTH} y1={BASELINE} y2={BASELINE} style={{ stroke: GRID }} strokeWidth={1} />

          {/* Hit targets: the whole column slot, taller than the mark. */}
          {daily.map((_, index) =>
            index + 1 <= today ? (
              <rect
                key={`hit-${index}`}
                x={index * slot}
                y={PLOT_TOP}
                width={slot}
                height={PLOT_HEIGHT}
                fill="transparent"
                onPointerEnter={(event) => {
                  if (event.pointerType === "mouse") select(index);
                }}
                onPointerDown={() => select(index)}
              />
            ) : null,
          )}
        </svg>
      </div>

      <div aria-hidden="true" className="relative mt-1.5 h-4 font-mono text-[11px] text-body tabular-nums">
        {/* February has no 29th (most years): only label days the month has. */}
        {[1, 8, 15, 22, 29].filter((day) => day <= days).map((day) => (
          <span
            key={day}
            className="absolute -translate-x-1/2"
            style={{ left: `${((day - 0.5) / days) * 100}%` }}
          >
            {day}
          </span>
        ))}
      </div>

      {/* The table view: every value without hovering. */}
      <table className="sr-only">
        <caption>Spending per day in {monthShort}</caption>
        <thead>
          <tr>
            <th scope="col">Day</th>
            <th scope="col">Spent</th>
          </tr>
        </thead>
        <tbody>
          {daily.map((amount, index) =>
            amount > 0 ? (
              <tr key={index}>
                <td>
                  {index + 1} {monthShort}
                </td>
                <td>{formatBaht(amount)}</td>
              </tr>
            ) : null,
          )}
        </tbody>
      </table>
    </figure>
  );
}
