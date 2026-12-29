"use client";

import { type ReactNode, useActionState, useId, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { ExpenseSheet, openSheet } from "@/app/(app)/_components/expense-sheet";
import { BUDGET_IDLE, type BudgetFormState } from "@/features/budget/budget-input";
import { removeMonthlyBudget, saveMonthlyBudget } from "@/features/budget/set-budget";
import { satangToBahtInput } from "@/utils/money";

function Chevron({ className }: { className: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`shrink-0 ${className}`}
    >
      <path d="m6 3 5 5-5 5" />
    </svg>
  );
}

// The editable limit is a tile of its own: a tinted surface with a hairline edge, so it
// reads as one thing to tap, unlike a past month's limit, which sits flat on the card.
// The pressed state darkens the edge and shrinks it slightly (.press), like other buttons.
const tileClass =
  "press flex w-full select-none rounded-2xl bg-canvas-soft-2 px-3.5 text-left ring-1 ring-hairline [-webkit-touch-callout:none] hover:ring-ink/25 active:ring-ink/25 focus-ring";

// No limit yet: an empty slot, not a filled tile. A dashed edge and muted greys say
// "nothing here yet" and keep it quieter than the figures around it; it fills in on hover.
const emptyTileClass =
  "press flex w-full select-none items-center gap-3 rounded-2xl border border-dashed border-hairline px-3.5 py-3 text-left [-webkit-touch-callout:none] hover:bg-canvas-soft-2 active:bg-canvas-soft-2 focus-ring";

/**
 * This month's limit as a row that opens the limit sheet. With a limit, `children` is
 * its BudgetMeter; without one, the row asks to set one. `current` is the limit in
 * satang or null; `monthKey` is the month on screen ("2026-12").
 */
export function BudgetEditor({
  current,
  monthKey,
  children,
}: {
  current: number | null;
  monthKey: string;
  children?: ReactNode;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  // Each opening gets a fresh form: today's limit, no old errors.
  const [opening, setOpening] = useState(0);

  function open() {
    // Renders the fresh form first, so openSheet can focus its field.
    flushSync(() => setOpening((count) => count + 1));
    if (dialog.current) openSheet(dialog.current);
  }

  return (
    <>
      {current === null ? (
        <button type="button" onClick={open} className={emptyTileClass}>
          <span
            aria-hidden="true"
            className="flex size-9 shrink-0 items-center justify-center rounded-full bg-canvas-soft-2 text-mute"
          >
            {/* A gauge: what a limit measures. */}
            <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" className="size-[18px]">
              <path d="M3.5 13.5a6.5 6.5 0 1 1 13 0" />
              <path d="m10 13.5 3-4" />
            </svg>
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-[15px] font-medium text-body">Set a monthly limit</span>
            <span className="block text-xs text-mute">See what&apos;s left as you spend</span>
          </span>
          <Chevron className="size-4 text-mute" />
        </button>
      ) : (
        <button type="button" onClick={open} className={`${tileClass} items-start gap-3 py-3`}>
          <span className="sr-only">Edit monthly limit: </span>
          <span className="min-w-0 flex-1">{children}</span>
          {/* Centred on the tile, in the link colour: the tile opens the limit sheet. */}
          <Chevron className="size-4 self-center text-link" />
        </button>
      )}
      <ExpenseSheet dialogRef={dialog} title="Monthly limit">
        {opening > 0 && (
          <BudgetForm key={opening} current={current} monthKey={monthKey} onDone={() => dialog.current?.close()} />
        )}
      </ExpenseSheet>
    </>
  );
}

/** One save attempt, with what was typed when the server refused it (React empties the form). */
type Attempt = { state: BudgetFormState; typed: string | null };
const FIRST: Attempt = { state: BUDGET_IDLE, typed: null };

function BudgetForm({
  current,
  monthKey,
  onDone,
}: {
  current: number | null;
  monthKey: string;
  onDone: () => void;
}) {
  const id = useId();
  const [{ state, typed }, save, saving] = useActionState(
    async (previous: Attempt, formData: FormData): Promise<Attempt> => {
      const next = await saveMonthlyBudget(previous.state, formData);
      if (next.status === "saved") onDone();
      const amount = formData.get("amount");
      return { state: next, typed: next.status === "error" && typeof amount === "string" ? amount : null };
    },
    FIRST,
  );
  const [removed, remove, removing] = useActionState(async (previous: BudgetFormState, formData: FormData) => {
    const next = await removeMonthlyBudget(previous, formData);
    if (next.status === "saved") onDone();
    return next;
  }, BUDGET_IDLE);

  const amountError = state.status === "error" ? state.amountError : undefined;
  const formError =
    (state.status === "error" && state.formError) || (removed.status === "error" && removed.formError) || null;
  const busy = saving || removing;

  return (
    <form action={save} noValidate className="flex flex-col gap-5">
      {/* The server refuses the change if a new month has begun since this opened. */}
      <input type="hidden" name="month" value={monthKey} />
      <p className="-mt-1 text-sm text-body">
        How much you want to spend in a month. It holds from this month on; past months keep their own.
      </p>
      <div>
        <label htmlFor={`${id}-amount`} className="block pb-1.5 text-sm font-medium text-body">
          Limit per month
        </label>
        <div className="relative">
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-[22px] font-semibold text-body"
          >
            ฿
          </span>
          <input
            id={`${id}-amount`}
            name="amount"
            inputMode="decimal"
            autoComplete="off"
            enterKeyHint="done"
            placeholder="15,000"
            defaultValue={typed ?? (current === null ? "" : satangToBahtInput(current))}
            required
            // Focused when the sheet opens on a computer (openSheet), never on a phone.
            data-sheet-focus
            aria-invalid={amountError ? true : undefined}
            aria-describedby={amountError ? `${id}-amount-error` : undefined}
            className="h-14 w-full rounded-xl bg-canvas-soft-2 pr-3 pl-8 text-[26px] font-semibold tracking-[-0.5px] text-ink tabular-nums placeholder:text-mute focus-ring"
          />
        </div>
        {amountError && (
          <p id={`${id}-amount-error`} className="pt-1 text-sm text-[var(--bad-fg)]">
            {amountError}
          </p>
        )}
      </div>
      {formError && (
        <p role="alert" className="rounded-xl bg-[var(--bad-bg)] px-3 py-2 text-sm text-[var(--bad-fg)]">
          {formError}
        </p>
      )}
      <div className="flex flex-col gap-2">
        <button
          type="submit"
          disabled={busy}
          aria-busy={saving}
          className="press h-12 w-full select-none rounded-full bg-ink text-[17px] font-semibold text-on-ink hover:bg-ink-hover disabled:opacity-60 focus-ring"
        >
          {saving ? "Saving…" : "Save limit"}
        </button>
        {current !== null && (
          <button
            type="submit"
            formAction={remove}
            formNoValidate
            disabled={busy}
            aria-busy={removing}
            className="press h-12 w-full select-none rounded-full text-[17px] font-medium text-[var(--bad-fg)] disabled:opacity-60 focus-ring"
          >
            {removing ? "Removing…" : "Remove limit"}
          </button>
        )}
      </div>
    </form>
  );
}
