"use client";

import Link from "next/link";
import { type ReactNode, useActionState, useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import {
  ExpenseFormFields,
  FIRST_ATTEMPT,
  submittedValues,
  type ExpenseFormAttempt,
} from "@/app/(app)/_components/expense-form-fields";
import { ExpenseSheet, openSheet } from "@/app/(app)/_components/expense-sheet";
import { createExpense } from "@/features/expenses/create-expense";
import type { FormCategory } from "@/features/expenses/expense-categories";
import { toBangkokInputValue } from "@/utils/bangkok-time";

// The + buttons (phone tab bar, computer header) and the sheet live in different parts
// of the layout, so a button announces "open" on window and the one sheet listens.
const OPEN_EVENT = "expi:add-expense";

/** Opens the add-expense sheet. Shaped by the caller: the tab bar circle or the header button. */
export function AddExpenseButton({ className, children }: { className: string; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-label="Add expense"
      onClick={() => window.dispatchEvent(new Event(OPEN_EVENT))}
      className={`${className} focus-ring`}
    >
      {children}
    </button>
  );
}

/**
 * The add-expense sheet. Mounted once in the app layout, closed until a + is tapped.
 * `readSlipsHref` adds a way to the slip reader above the form; demo visitors get none.
 */
export function AddExpenseSheet({
  categories,
  readSlipsHref,
}: {
  categories: readonly FormCategory[];
  readSlipsHref?: string;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  // Each opening gets a fresh form (empty fields, no old errors) and "now" as its time.
  const [opening, setOpening] = useState({ count: 0, now: "" });

  // Subscribes to the + buttons: an outside event source, which is what Effects are for.
  useEffect(() => {
    function open() {
      // Renders the fresh form first, so openSheet focuses a field that stays on the page.
      flushSync(() =>
        setOpening((previous) => ({ count: previous.count + 1, now: toBangkokInputValue(new Date()) })),
      );
      if (dialog.current) openSheet(dialog.current);
    }
    window.addEventListener(OPEN_EVENT, open);
    return () => window.removeEventListener(OPEN_EVENT, open);
  }, []);

  return (
    <ExpenseSheet dialogRef={dialog} title="Add expense">
      {readSlipsHref && (
        <Link
          href={readSlipsHref}
          // The sheet lives in the layout, which stays mounted across pages: close it on the way out.
          onClick={() => dialog.current?.close()}
          className={`press mb-5 flex h-12 select-none items-center gap-3 rounded-xl bg-canvas-soft-2 px-3 text-[15px] font-medium text-ink [-webkit-touch-callout:none] focus-ring`}
        >
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="size-5 text-body">
            <rect x="5" y="3" width="14" height="18" rx="2.5" />
            <path d="M9 8h6M9 12h6M9 16h3" />
          </svg>
          <span className="flex-1">Read slips instead</span>
          <svg aria-hidden="true" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className="size-4 text-mute">
            <path d="m6 3 5 5-5 5" />
          </svg>
        </Link>
      )}
      {opening.count > 0 && (
        <AddExpenseForm
          key={opening.count}
          now={opening.now}
          categories={categories}
          onSaved={() => dialog.current?.close()}
        />
      )}
    </ExpenseSheet>
  );
}

function AddExpenseForm({
  now,
  categories,
  onSaved,
}: {
  now: string;
  categories: readonly FormCategory[];
  onSaved: () => void;
}) {
  const [{ state, values }, action, pending] = useActionState(
    async (previous: ExpenseFormAttempt, formData: FormData): Promise<ExpenseFormAttempt> => {
      const next = await createExpense(previous.state, formData);
      if (next.status === "saved") onSaved();
      return { state: next, values: next.status === "error" ? submittedValues(formData) : null };
    },
    FIRST_ATTEMPT,
  );
  const errors = state.status === "error" ? state.fieldErrors : {};

  return (
    <form action={action} noValidate className="flex flex-col gap-5">
      <ExpenseFormFields
        // After a refused save, the fields show what was typed instead of starting over.
        defaults={values ?? { amount: "", paidAt: now, note: "", categoryId: "" }}
        categories={categories}
        errors={errors}
        maxPaidAt={now}
      />
      {state.status === "error" && state.formError && (
        <p role="alert" className="rounded-xl bg-[var(--bad-bg)] px-3 py-2 text-sm text-[var(--bad-fg)]">
          {state.formError}
        </p>
      )}
      <button
        type="submit"
        disabled={pending}
        aria-busy={pending}
        className={`press h-12 w-full select-none rounded-full bg-ink text-[17px] font-semibold text-on-ink hover:bg-ink-hover disabled:opacity-60 focus-ring`}
      >
        {pending ? "Saving…" : "Save expense"}
      </button>
    </form>
  );
}
