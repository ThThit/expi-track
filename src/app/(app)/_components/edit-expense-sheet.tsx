"use client";

import { useRouter } from "next/navigation";
import { useActionState, useEffect, useRef, useState } from "react";
import {
  ExpenseFormFields,
  FIRST_ATTEMPT,
  submittedValues,
  type ExpenseFieldValues,
  type ExpenseFormAttempt,
} from "@/app/(app)/_components/expense-form-fields";
import { ExpenseSheet, openSheet } from "@/app/(app)/_components/expense-sheet";
import { deleteExpense } from "@/features/expenses/delete-expense";
import type { FormCategory } from "@/features/expenses/expense-categories";
import { IDLE, type ExpenseFormState } from "@/features/expenses/expense-form-state";
import { updateExpense } from "@/features/expenses/update-expense";

type EditExpenseSheetProps = {
  expenseId: string;
  defaults: ExpenseFieldValues;
  categories: readonly FormCategory[];
  /** Latest pickable time, now in Bangkok. */
  maxPaidAt: string;
  /** Where closing goes: the same page without ?edit=. */
  closeHref: string;
  /** "Read from a slip by Claude" or "Typed by hand". */
  sourceLabel: string;
};

/**
 * Edit or delete one expense. The page renders this only while the URL has ?edit=<id>
 * (and the expense is the signed-in user's), so it opens as soon as it mounts, and
 * closing it, however that happens, takes ?edit= back off the URL.
 */
export function EditExpenseSheet({
  expenseId,
  defaults,
  categories,
  maxPaidAt,
  closeHref,
  sourceLabel,
}: EditExpenseSheetProps) {
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);

  // Keeps the <dialog> element in step with being rendered: open while mounted.
  useEffect(() => {
    const element = dialog.current;
    if (element && !element.open) openSheet(element);
  }, []);

  const close = () => dialog.current?.close();

  return (
    <ExpenseSheet
      dialogRef={dialog}
      title="Edit expense"
      onClose={() => router.replace(closeHref, { scroll: false })}
    >
      <EditForm expenseId={expenseId} defaults={defaults} categories={categories} maxPaidAt={maxPaidAt} onDone={close} />
      <p className="pt-3 text-center text-xs text-body">{sourceLabel}</p>
      <DeleteExpense expenseId={expenseId} onDone={close} />
    </ExpenseSheet>
  );
}

function EditForm({
  expenseId,
  defaults,
  categories,
  maxPaidAt,
  onDone,
}: {
  expenseId: string;
  defaults: ExpenseFieldValues;
  categories: readonly FormCategory[];
  maxPaidAt: string;
  onDone: () => void;
}) {
  const [{ state, values }, action, pending] = useActionState(
    async (previous: ExpenseFormAttempt, formData: FormData): Promise<ExpenseFormAttempt> => {
      const next = await updateExpense(previous.state, formData);
      if (next.status === "saved") onDone();
      return { state: next, values: next.status === "error" ? submittedValues(formData) : null };
    },
    FIRST_ATTEMPT,
  );
  const errors = state.status === "error" ? state.fieldErrors : {};

  return (
    <form action={action} noValidate className="flex flex-col gap-5">
      {/* Which expense to change. The server still checks it belongs to the signed-in user. */}
      <input type="hidden" name="id" value={expenseId} />
      {/* After a refused save, the fields keep the edits instead of going back to the saved values. */}
      <ExpenseFormFields defaults={values ?? defaults} categories={categories} errors={errors} maxPaidAt={maxPaidAt} />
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
        {pending ? "Saving…" : "Save changes"}
      </button>
    </form>
  );
}

/** Delete takes two taps: the first asks, the second deletes. No undo, so no surprise. */
function DeleteExpense({ expenseId, onDone }: { expenseId: string; onDone: () => void }) {
  const [confirming, setConfirming] = useState(false);
  const [state, action, pending] = useActionState(
    async (previous: ExpenseFormState, formData: FormData) => {
      const next = await deleteExpense(previous, formData);
      if (next.status === "deleted") onDone();
      return next;
    },
    IDLE,
  );

  if (!confirming) {
    return (
      <button
        type="button"
        onClick={() => setConfirming(true)}
        className={`press mt-3 h-11 w-full select-none rounded-full text-[15px] font-medium text-[var(--bad-fg)] hover:bg-canvas-soft-2 focus-ring`}
      >
        Delete expense
      </button>
    );
  }

  return (
    <form action={action} className="mt-3 rounded-2xl bg-[var(--bad-bg)] p-3">
      <input type="hidden" name="id" value={expenseId} />
      <p className="pb-3 text-center text-sm text-[var(--bad-fg)]">Delete this expense? This can&apos;t be undone.</p>
      {state.status === "error" && state.formError && (
        <p role="alert" className="pb-3 text-center text-sm text-[var(--bad-fg)]">
          {state.formError}
        </p>
      )}
      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => setConfirming(false)}
          className={`press h-11 flex-1 select-none rounded-full bg-canvas text-[15px] font-medium text-ink focus-ring`}
        >
          Keep it
        </button>
        <button
          type="submit"
          disabled={pending}
          aria-busy={pending}
          className={`press h-11 flex-1 select-none rounded-full bg-[var(--bad-fg)] text-[15px] font-semibold text-white disabled:opacity-60 focus-ring`}
        >
          {pending ? "Deleting…" : "Delete"}
        </button>
      </div>
    </form>
  );
}
