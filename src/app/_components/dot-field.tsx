"use client";

import { useEffect, useRef, useState } from "react";

/*
 * Decorative dot-matrix bar chart behind the landing hero.
 *
 * Each column is a day of the month. Every second or so a "slip" drops onto today's
 * column, the column grows, and a small "+฿50" label fades up: spending adding itself up.
 * When the month fills, the chart fades and a new month starts. On a mouse, dots near the
 * pointer light up. It pauses off screen, in a hidden tab and with the pause button, and
 * draws a still chart when the visitor prefers reduced motion.
 */

const SPACING = 22; // px between dots
// Dot colour as "r g b", read from the --dot-ink token so it flips with dark mode.
const readInk = () =>
  getComputedStyle(document.documentElement).getPropertyValue("--dot-ink").trim() || "23 23 23";
const BASE_ALPHA = 0.14;
const BAR_ALPHA = 0.32;
const CAP_ALPHA = 0.5;
const BAR_RADIUS = 2; // bar dots are a touch larger than the grid, so the chart reads

const POINTER_REACH = 140;
const SPRING_STIFFNESS = 0.12;
const SPRING_DAMPING = 0.75;

const DROP_SECONDS = 0.7;
const DROP_FALL_DOTS = 6;
const RIPPLE_SECONDS = 0.9;
const LABEL_SECONDS = 1.4;
const MONTH_HOLD_SECONDS = 2;
const MONTH_FADE_SECONDS = 1.2;

// Desktop: the chart sits in the empty space beside the hero text, with its baseline
// near the bottom of the first screen. Phones: along the bottom edge of the hero.
const WIDE_MIN_WIDTH = 960;
const WIDE_BASELINE_Y = 660; // px from the top of the hero
const WIDE_TEXT_HALF_WIDTH = 340; // keep bars clear of the centred text column
const AXIS_ALPHA = 0.26;

const AMOUNTS = [35, 45, 50, 60, 65, 89, 120, 150, 250, 320];
const offscreen = -10_000;

const formatBaht = new Intl.NumberFormat("th-TH", {
  style: "currency",
  currency: "THB",
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});

type Drop = { bar: number; amount: number; age: number };
type Ripple = { x: number; y: number; age: number };
type Label = { x: number; y: number; text: string; age: number };

type Month = {
  seed: number;
  random: () => number;
  bars: number;
  maxDots: number;
  day: number;
  slipsLeft: number;
  nextSlip: number;
  heights: number[]; // drawn, eases toward targets
  targets: number[]; // whole dots
  drops: Drop[];
  ripples: Ripple[];
  labels: Label[];
  endedFor: number | null; // seconds since the last day filled
  fade: number;
};

type Grid = {
  cols: number;
  rows: number;
  bars: number;
  maxDots: number;
  barOfColumn: number[]; // bar index for each grid column, or -1
  barX: number[];
  baseRow: number; // grid row the bars stand on
  bottomY: number; // y of that row
};

type Pointer = { x: number; y: number; targetX: number; targetY: number; vx: number; vy: number };

// Small seeded random, so each month has its own believable pattern.
function seededRandom(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function dotsFor(amount: number) {
  if (amount <= 60) return 1;
  if (amount <= 150) return 2;
  return 3;
}

function slipsPerDay(random: () => number) {
  return 2 + Math.floor(random() * 3);
}

function pickAmount(random: () => number) {
  return AMOUNTS[Math.floor(random() * AMOUNTS.length)] ?? AMOUNTS[0];
}

function measureGrid(width: number, height: number): Grid {
  const cols = Math.max(1, Math.floor((width - SPACING / 2) / SPACING) + 1);
  const rows = Math.max(1, Math.floor((height - SPACING / 2) / SPACING) + 1);
  const wide = width >= WIDE_MIN_WIDTH;
  const centre = width / 2;

  // Every other grid column can hold a bar; on desktop, only beside the text and clear
  // of the faded outer edges.
  const barColumns: number[] = [];
  for (let column = 0; column < cols; column += 2) {
    const x = SPACING / 2 + column * SPACING;
    const besideText = Math.abs(x - centre) > WIDE_TEXT_HALF_WIDTH;
    const insideEdges = x > width * 0.08 && x < width * 0.92;
    if (!wide || (besideText && insideEdges)) barColumns.push(column);
  }

  const baseRow = wide
    ? Math.min(rows - 1, Math.round((WIDE_BASELINE_Y - SPACING / 2) / SPACING))
    : rows - 1;
  const barOfColumn = Array.from({ length: cols }, () => -1);
  barColumns.forEach((column, bar) => {
    barOfColumn[column] = bar;
  });

  return {
    cols,
    rows,
    bars: Math.max(1, barColumns.length),
    maxDots: wide ? 11 : Math.min(10, Math.max(3, Math.floor(rows * 0.3))),
    barOfColumn,
    barX: barColumns.map((column) => SPACING / 2 + column * SPACING),
    baseRow,
    bottomY: SPACING / 2 + baseRow * SPACING,
  };
}

function createMonth(seed: number, grid: Grid, filledShare: number): Month {
  const random = seededRandom(seed);
  const targets = Array.from({ length: grid.bars }, () => 0);
  const filledDays = Math.floor(grid.bars * filledShare);
  for (let day = 0; day < filledDays; day += 1) {
    for (let slip = slipsPerDay(random); slip > 0; slip -= 1) {
      targets[day] = Math.min(grid.maxDots, (targets[day] ?? 0) + dotsFor(pickAmount(random)));
    }
  }
  return {
    seed,
    random,
    bars: grid.bars,
    maxDots: grid.maxDots,
    day: filledDays,
    slipsLeft: slipsPerDay(random),
    nextSlip: 0.8,
    heights: [...targets],
    targets,
    drops: [],
    ripples: [],
    labels: [],
    endedFor: null,
    fade: 1,
  };
}

function landingY(month: Month, grid: Grid, bar: number) {
  const height = Math.min(month.targets[bar] ?? 0, month.maxDots - 1);
  return grid.bottomY - height * SPACING;
}

function easeOutCubic(progress: number) {
  return 1 - (1 - progress) ** 3;
}

// Advances the month by dt seconds. Returns the month to keep: a new one after a fade.
function step(month: Month, grid: Grid, dt: number): Month {
  if (month.endedFor === null) {
    month.nextSlip -= dt;
    if (month.nextSlip <= 0) {
      if (month.slipsLeft <= 0) {
        month.day += 1;
        month.slipsLeft = slipsPerDay(month.random);
      }
      if (month.day >= month.bars) {
        month.endedFor = 0;
      } else {
        month.drops.push({ bar: month.day, amount: pickAmount(month.random), age: 0 });
        month.slipsLeft -= 1;
        month.nextSlip = 1.1 + month.random() * 0.8;
      }
    }
  } else {
    month.endedFor += dt;
    const fading = month.endedFor - MONTH_HOLD_SECONDS;
    month.fade = fading <= 0 ? 1 : Math.max(0, 1 - fading / MONTH_FADE_SECONDS);
    if (month.fade === 0 && month.drops.length === 0) {
      return createMonth(month.seed + 1, grid, 0);
    }
  }

  for (const drop of month.drops) drop.age += dt;
  for (const drop of month.drops.filter((d) => d.age >= DROP_SECONDS)) {
    const x = grid.barX[drop.bar] ?? 0;
    const y = landingY(month, grid, drop.bar);
    month.targets[drop.bar] = Math.min(
      month.maxDots,
      (month.targets[drop.bar] ?? 0) + dotsFor(drop.amount),
    );
    month.ripples.push({ x, y, age: 0 });
    month.labels.push({ x, y: y - SPACING, text: `+${formatBaht.format(drop.amount)}`, age: 0 });
  }
  month.drops = month.drops.filter((d) => d.age < DROP_SECONDS);

  for (const ripple of month.ripples) ripple.age += dt;
  month.ripples = month.ripples.filter((r) => r.age < RIPPLE_SECONDS);
  for (const label of month.labels) label.age += dt;
  month.labels = month.labels.filter((l) => l.age < LABEL_SECONDS);

  const ease = 1 - Math.exp(-dt * 8);
  month.heights = month.heights.map((h, bar) => h + ((month.targets[bar] ?? 0) - h) * ease);
  return month;
}

export function DotField() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  // Lives across pause and resume, so the month carries on where it stopped.
  const monthRef = useRef<Month | null>(null);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");
    let ink = readInk();
    const monoFamily =
      getComputedStyle(document.documentElement).getPropertyValue("--font-geist-mono").trim() ||
      "ui-monospace, monospace";
    const pointer: Pointer = {
      x: offscreen,
      y: offscreen,
      targetX: offscreen,
      targetY: offscreen,
      vx: 0,
      vy: 0,
    };
    let width = 0;
    let height = 0;
    let rect = canvas.getBoundingClientRect();
    let grid = measureGrid(1, 1);
    let frame = 0;
    let lastTime = 0;
    let onScreen = true;

    const shouldAnimate = () =>
      !paused && !reducedMotion.matches && onScreen && document.visibilityState === "visible";

    function currentMonth(): Month {
      const existing = monthRef.current;
      if (existing && existing.bars === grid.bars && existing.maxDots === grid.maxDots) {
        return existing;
      }
      const month = createMonth(7, grid, reducedMotion.matches ? 0.7 : 0.6);
      monthRef.current = month;
      return month;
    }

    function resize() {
      if (!canvas || !context) return;
      rect = canvas.getBoundingClientRect();
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      width = rect.width;
      height = rect.height;
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      grid = measureGrid(width, height);
    }

    function draw(withPointer: boolean) {
      if (!context) return;
      const month = currentMonth();
      context.clearRect(0, 0, width, height);

      for (let row = 0; row < grid.rows; row += 1) {
        const y = SPACING / 2 + row * SPACING;
        const fromBottom = grid.baseRow - row;
        for (let column = 0; column < grid.cols; column += 1) {
          const x = SPACING / 2 + column * SPACING;
          let alpha = BASE_ALPHA;
          let radius = 1;

          const bar = grid.barOfColumn[column] ?? -1;
          if (bar >= 0 && fromBottom === 0) {
            // The baseline: every day has a slightly darker dot, like a chart axis.
            alpha = Math.max(alpha, AXIS_ALPHA);
          }
          if (bar >= 0 && fromBottom >= 0) {
            const barHeight = month.heights[bar] ?? 0;
            if (fromBottom < barHeight) {
              const share = Math.min(1, barHeight - fromBottom);
              const isCap = fromBottom >= Math.ceil(barHeight) - 1;
              alpha += (isCap ? CAP_ALPHA : BAR_ALPHA) * share * month.fade;
              radius += (BAR_RADIUS - 1) * share * month.fade;
            }
          }

          let glow = 0;
          for (const ripple of month.ripples) {
            const progress = ripple.age / RIPPLE_SECONDS;
            const ring = Math.abs(Math.hypot(x - ripple.x, y - ripple.y) - progress * 3 * SPACING);
            glow = Math.max(glow, Math.max(0, 1 - ring / SPACING) * (1 - progress) * 0.85);
          }
          if (withPointer) {
            const distance = Math.hypot(x - pointer.x, y - pointer.y);
            if (distance < POINTER_REACH) {
              glow = Math.max(glow, (1 - distance / POINTER_REACH) ** 2);
            }
          }

          context.fillStyle = `rgb(${ink} / ${Math.min(0.75, alpha + glow * 0.45)})`;
          context.beginPath();
          context.arc(x, y, radius + glow * 0.8, 0, Math.PI * 2);
          context.fill();
        }
      }

      for (const drop of month.drops) {
        const progress = Math.min(1, drop.age / DROP_SECONDS);
        const endY = landingY(month, grid, drop.bar);
        const startY = endY - DROP_FALL_DOTS * SPACING;
        const y = startY + (endY - startY) * easeOutCubic(progress);
        context.fillStyle = `rgb(${ink} / ${Math.min(1, progress * 4) * 0.8})`;
        context.beginPath();
        context.arc(grid.barX[drop.bar] ?? 0, y, 2.2, 0, Math.PI * 2);
        context.fill();
      }

      context.font = `500 12px ${monoFamily}`;
      context.textAlign = "center";
      for (const label of month.labels) {
        const progress = label.age / LABEL_SECONDS;
        const opacity = progress < 0.15 ? progress / 0.15 : 1 - (progress - 0.15) / 0.85;
        context.fillStyle = `rgb(${ink} / ${opacity * 0.75 * month.fade})`;
        context.fillText(label.text, label.x, label.y - 4 - progress * 14);
      }
    }

    function tick(time: number) {
      const dt = Math.min(0.05, (time - lastTime) / 1000);
      lastTime = time;
      monthRef.current = step(currentMonth(), grid, dt);
      // Spring the drawn pointer toward the cursor, so the glow trails instead of snapping.
      pointer.vx = (pointer.vx + (pointer.targetX - pointer.x) * SPRING_STIFFNESS) * SPRING_DAMPING;
      pointer.vy = (pointer.vy + (pointer.targetY - pointer.y) * SPRING_STIFFNESS) * SPRING_DAMPING;
      pointer.x += pointer.vx;
      pointer.y += pointer.vy;
      draw(true);
      frame = requestAnimationFrame(tick);
    }

    function update() {
      cancelAnimationFrame(frame);
      if (shouldAnimate()) {
        lastTime = performance.now();
        frame = requestAnimationFrame(tick);
      } else {
        draw(false);
      }
    }

    function onPointerMove(event: PointerEvent) {
      if (!finePointer.matches) return;
      pointer.targetX = event.clientX - rect.left;
      pointer.targetY = event.clientY - rect.top;
      if (pointer.x === offscreen) {
        pointer.x = pointer.targetX;
        pointer.y = pointer.targetY;
      }
    }

    function onPointerLeave() {
      pointer.targetX = offscreen;
      pointer.targetY = offscreen;
      pointer.x = offscreen;
      pointer.y = offscreen;
    }

    // The canvas sits behind the content, so listen on the hero around it.
    const host = canvas.parentElement ?? canvas;
    // The pause button also pauses the hero's CSS animations, such as the demo invitation.
    host.dataset.motion = paused ? "paused" : "running";
    const resizeObserver = new ResizeObserver(() => {
      resize();
      update();
    });
    const intersectionObserver = new IntersectionObserver(([entry]) => {
      onScreen = entry?.isIntersecting ?? false;
      update();
    });
    const onScroll = () => {
      rect = canvas.getBoundingClientRect();
    };

    resize();
    update();
    resizeObserver.observe(canvas);
    intersectionObserver.observe(canvas);
    host.addEventListener("pointermove", onPointerMove);
    host.addEventListener("pointerleave", onPointerLeave);
    window.addEventListener("scroll", onScroll, { passive: true });
    document.addEventListener("visibilitychange", update);
    reducedMotion.addEventListener("change", update);
    // A theme switch (the toggle, or the phone on System) repaints the dots in the new ink.
    const themeObserver = new MutationObserver(() => {
      ink = readInk();
      update();
    });
    themeObserver.observe(document.documentElement, { attributeFilter: ["data-theme"] });

    return () => {
      cancelAnimationFrame(frame);
      resizeObserver.disconnect();
      intersectionObserver.disconnect();
      host.removeEventListener("pointermove", onPointerMove);
      host.removeEventListener("pointerleave", onPointerLeave);
      window.removeEventListener("scroll", onScroll);
      document.removeEventListener("visibilitychange", update);
      reducedMotion.removeEventListener("change", update);
      themeObserver.disconnect();
    };
  }, [paused]);

  return (
    <>
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 h-full w-full"
        style={{
          // Fade the grid out under the headline and at the far left and right.
          maskImage:
            "linear-gradient(to bottom, transparent 0px, black 260px), linear-gradient(to right, transparent 0%, black 8%, black 92%, transparent 100%)",
          maskComposite: "intersect",
          WebkitMaskComposite: "source-in",
        }}
      />
      <button
        type="button"
        onClick={() => setPaused((current) => !current)}
        aria-label={paused ? "Play animations" : "Pause animations"}
        className="press absolute right-4 bottom-4 z-10 inline-flex size-10 items-center justify-center rounded-full bg-canvas text-ink shadow-card hover:bg-canvas-soft-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-link motion-reduce:hidden sm:right-6"
      >
        {paused ? (
          <svg aria-hidden="true" viewBox="0 0 16 16" className="size-4" fill="currentColor">
            <path d="M5 3.5v9l7-4.5-7-4.5Z" />
          </svg>
        ) : (
          <svg aria-hidden="true" viewBox="0 0 16 16" className="size-4" fill="currentColor">
            <path d="M4.5 3h2.5v10H4.5zM9 3h2.5v10H9z" />
          </svg>
        )}
      </button>
    </>
  );
}
