"use client";

import { type ReactNode, useActionState, useEffect, useRef, useState } from "react";
import { ExpenseFormFields } from "@/app/(app)/_components/expense-form-fields";
import { ExpenseSheet } from "@/app/(app)/_components/expense-sheet";
import { createExpense } from "@/features/expenses/create-expense";
import type { FormCategory } from "@/features/expenses/expense-categories";
import { IDLE } from "@/features/expenses/expense-form-state";
import { toBangkokInputValue } from "@/utils/bangkok-time";

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-link";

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
      className={`${className} ${focusRing}`}
    >
      {children}
    </button>
  );
}

/** The add-expense sheet. Mounted once in the app layout, closed until a + is tapped. */
export function AddExpenseSheet({ categories }: { categories: readonly FormCategory[] }) {
  const dialog = useRef<HTMLDialogElement>(null);
  // Each opening gets a fresh form (empty fields, no old errors) and "now" as its time.
  const [opening, setOpening] = useState({ count: 0, now: "" });

  // Subscribes to the + buttons: an outside event source, which is what Effects are for.
  useEffect(() => {
    function open() {
      setOpening((previous) => ({ count: previous.count + 1, now: toBangkokInputValue(new Date()) }));
      dialog.current?.showModal();
    }
    window.addEventListener(OPEN_EVENT, open);
    return () => window.removeEventListener(OPEN_EVENT, open);
  }, []);

  return (
    <ExpenseSheet dialogRef={dialog} title="Add expense">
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
  const [state, action, pending] = useActionState(
    async (previous: Parameters<typeof createExpense>[0], formData: FormData) => {
      const next = await createExpense(previous, formData);
      if (next.status === "saved") onSaved();
      return next;
    },
    IDLE,
  );
  const errors = state.status === "error" ? state.fieldErrors : {};

  return (
    <form action={action} noValidate className="flex flex-col gap-5">
      <ExpenseFormFields
        defaults={{ amount: "", paidAt: now, note: "", categoryId: "" }}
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
        className={`press h-12 w-full select-none rounded-full bg-ink text-[17px] font-semibold text-on-ink hover:bg-ink-hover disabled:opacity-60 ${focusRing}`}
      >
        {pending ? "Saving…" : "Save expense"}
      </button>
    </form>
  );
}
