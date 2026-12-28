"use client";

import { useId } from "react";
import { LeaveDemoButton, ResetDemoButton } from "@/app/_components/demo-controls";

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-link";

// The account menu for a demo visitor. There is no real name or email to show, and
// leaving deletes the demo instead of only signing out.
export function DemoMenuPopover({ lifetimeHours }: { lifetimeHours: number }) {
  const menuId = useId();
  return (
    <>
      <button
        type="button"
        popoverTarget={menuId}
        aria-label="Demo account"
        className={`menu-anchor press inline-flex size-11 select-none items-center justify-center rounded-full bg-canvas-soft-2 text-sm font-semibold text-ink [-webkit-touch-callout:none] hover:bg-hairline ${focusRing}`}
      >
        D
      </button>
      <div
        id={menuId}
        popover="auto"
        className="menu-pop w-64 rounded-2xl bg-canvas p-2 text-ink shadow-float"
      >
        <div className="px-3 pt-2 pb-3">
          <p className="text-sm font-semibold">Demo visitor</p>
          <p className="mt-0.5 text-sm text-body">
            Made-up data, private to you. Deleted after {lifetimeHours} hours.
          </p>
        </div>
        <div className="h-px bg-hairline" />
        <ResetDemoButton className="mt-1 flex h-11 w-full items-center rounded-xl px-3 text-left text-sm font-medium hover:bg-canvas-soft-2" />
        <LeaveDemoButton className="flex h-11 w-full items-center rounded-xl px-3 text-left text-sm font-medium text-[var(--bad-fg)] hover:bg-canvas-soft-2" />
      </div>
    </>
  );
}
