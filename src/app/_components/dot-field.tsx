"use client";

import { useEffect, useRef, useState } from "react";

const SPACING = 22; // px between dots
const BASE_RADIUS = 1;
const BASE_ALPHA = 0.12;
const INK = "23, 23, 23"; // #171717 from DESIGN.md
const POINTER_REACH = 140; // px around the cursor that lights up
const SPRING_STIFFNESS = 0.12;
const SPRING_DAMPING = 0.75;

type Pointer = { x: number; y: number; targetX: number; targetY: number; vx: number; vy: number };

const offscreen = -10_000;

/**
 * Decorative dot grid behind the hero. A slow wave runs through it, and on a mouse the
 * dots near the pointer light up. It pauses off screen, in a hidden tab, with the pause
 * button, and stays still when the visitor prefers reduced motion.
 */
export function DotField() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");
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
    let frame = 0;
    let onScreen = true;

    const shouldAnimate = () =>
      !paused && !reducedMotion.matches && onScreen && document.visibilityState === "visible";

    function resize() {
      if (!canvas || !context) return;
      rect = canvas.getBoundingClientRect();
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      width = rect.width;
      height = rect.height;
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
    }

    function draw(time: number, moving: boolean) {
      if (!context) return;
      const t = time / 1000;
      context.clearRect(0, 0, width, height);
      for (let y = SPACING / 2; y < height; y += SPACING) {
        for (let x = SPACING / 2; x < width; x += SPACING) {
          let glow = 0;
          if (moving) {
            // A slow diagonal wave; the cube keeps the crest narrow.
            glow = Math.max(0, Math.sin(x * 0.012 + y * 0.018 - t * 1.2)) ** 3 * 0.6;
            const distance = Math.hypot(x - pointer.x, y - pointer.y);
            if (distance < POINTER_REACH) {
              glow = Math.max(glow, (1 - distance / POINTER_REACH) ** 2);
            }
          }
          context.fillStyle = `rgba(${INK}, ${BASE_ALPHA + glow * 0.38})`;
          context.beginPath();
          context.arc(x, y, BASE_RADIUS + glow * 0.9, 0, Math.PI * 2);
          context.fill();
        }
      }
    }

    function tick(time: number) {
      // Spring the drawn position toward the cursor, so it trails instead of snapping.
      pointer.vx = (pointer.vx + (pointer.targetX - pointer.x) * SPRING_STIFFNESS) * SPRING_DAMPING;
      pointer.vy = (pointer.vy + (pointer.targetY - pointer.y) * SPRING_STIFFNESS) * SPRING_DAMPING;
      pointer.x += pointer.vx;
      pointer.y += pointer.vy;
      draw(time, true);
      frame = requestAnimationFrame(tick);
    }

    function update() {
      cancelAnimationFrame(frame);
      if (shouldAnimate()) {
        frame = requestAnimationFrame(tick);
      } else {
        draw(performance.now(), false);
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

    return () => {
      cancelAnimationFrame(frame);
      resizeObserver.disconnect();
      intersectionObserver.disconnect();
      host.removeEventListener("pointermove", onPointerMove);
      host.removeEventListener("pointerleave", onPointerLeave);
      window.removeEventListener("scroll", onScroll);
      document.removeEventListener("visibilitychange", update);
      reducedMotion.removeEventListener("change", update);
    };
  }, [paused]);

  return (
    <>
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 h-full w-full [mask-image:radial-gradient(ellipse_at_50%_35%,black_35%,transparent_75%)]"
      />
      <button
        type="button"
        onClick={() => setPaused((current) => !current)}
        aria-label={paused ? "Play background animation" : "Pause background animation"}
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
