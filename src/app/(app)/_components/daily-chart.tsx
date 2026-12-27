"use client";

import { useState, type KeyboardEvent } from "react";
import { formatBaht } from "@/utils/money";

type DailyChartProps = {
  /** Daily totals in satang, index 0 = day 1. */
  daily: readonly number[];
  /** Day of the month that is today; later days are still to come. */
  today: number;
  monthShort: string;
  /** Average per day so far, in satang. */
  average: number;
};

// Geometry in SVG units; the viewBox scales to the card width (about 1 unit = 1px on a phone).
const WIDTH = 320;
const PLOT_TOP = 16;
const PLOT_HEIGHT = 120;
const BASELINE = PLOT_TOP + PLOT_HEIGHT;
const GAP = 2; // surface gap between neighbouring columns
const RADIUS = 4; // rounded data-end, square at the baseline
const TICK_STEP = 100_000; // ฿1,000 in satang

const BAR = "var(--chart-bar)";
const TEXT_SECONDARY = "var(--body)";
const GRID = "var(--hairline)";

/** A column with rounded top corners and a square base. */
function columnPath(x: number, width: number, height: number) {
  const r = Math.min(RADIUS, width / 2, height);
  const top = BASELINE - height;
  return `M${x},${BASELINE}V${top + r}Q${x},${top} ${x + r},${top}H${x + width - r}Q${x + width},${top} ${x + width},${top + r}V${BASELINE}Z`;
}

/**
 * Spending per day as columns, one hue. Tap or hover a day to read it in the header line,
 * like the iOS Health charts; arrow keys do the same. A hidden table carries every value.
 */
export function DailyChart({ daily, today, monthShort, average }: DailyChartProps) {
  const [selected, setSelected] = useState<number | null>(null);

  const days = daily.length;
  const highest = Math.max(...daily);
  const highestIndex = daily.indexOf(highest);
  const top = Math.max(TICK_STEP, Math.ceil(highest / TICK_STEP) * TICK_STEP);
  const ticks = Array.from({ length: top / TICK_STEP }, (_, i) => (i + 1) * TICK_STEP);
  const slot = WIDTH / days;
  const barWidth = Math.min(24, slot - GAP);
  const y = (amount: number) => BASELINE - (amount / top) * PLOT_HEIGHT;

  const shown = selected ?? highestIndex;
  const label = selected === null ? "Highest day" : "Selected day";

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
        <span className="text-sm">
          <span className="font-semibold tabular-nums">{formatBaht(daily[shown])}</span>{" "}
          <span className="text-body">
            · {shown + 1} {monthShort}
          </span>
        </span>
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
          {/* Recessive grid: solid hairlines at clean baht steps, labels in secondary text. */}
          {ticks.map((tick) => (
            <g key={tick}>
              <line x1={0} x2={WIDTH} y1={y(tick)} y2={y(tick)} style={{ stroke: GRID }} strokeWidth={1} />
              <text x={WIDTH} y={y(tick) - 4} textAnchor="end" fontSize={10} style={{ fill: TEXT_SECONDARY }} className="tabular-nums">
                {formatBaht(tick).replace(".00", "")}
              </text>
            </g>
          ))}

          {daily.map((amount, index) => {
            if (amount === 0) return null;
            const isSelected = index === selected;
            return (
              <path
                key={index}
                d={columnPath(index * slot + (slot - barWidth) / 2, barWidth, Math.max(2, (amount / top) * PLOT_HEIGHT))}
                style={{ fill: BAR }}
                // Emphasis: once a day is picked, the others step back.
                fillOpacity={selected === null || isSelected ? 1 : 0.3}
                className="transition-[fill-opacity] duration-150"
              />
            );
          })}

          {/* Days still to come: a faint dot on the baseline so the month's length reads. */}
          {daily.map((_, index) =>
            index + 1 > today ? (
              <circle key={`future-${index}`} cx={index * slot + slot / 2} cy={BASELINE - 2} r={1.5} style={{ fill: GRID }} />
            ) : null,
          )}

          {/* Reference line: dashed, secondary text colour, ends in its name and number. */}
          <line
            x1={0}
            x2={WIDTH}
            y1={y(average)}
            y2={y(average)}
            style={{ stroke: TEXT_SECONDARY }}
            strokeWidth={1.5}
            strokeDasharray="6 4"
          />
          {/* A surface-coloured halo keeps the label legible where it crosses a column. */}
          <text
            x={0}
            y={y(average) - 5}
            fontSize={10}
            style={{ fill: TEXT_SECONDARY, stroke: "var(--canvas)" }}
            strokeWidth={3}
            strokeLinejoin="round"
            paintOrder="stroke"
            className="tabular-nums"
          >
            Avg {formatBaht(average).replace(/\.\d\d$/, "")}
          </text>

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
        {[1, 8, 15, 22, 29].map((day) => (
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
