"use client";

import { type ReactNode, useId } from "react";
import { CategoryIcon } from "@/app/(app)/_components/category-icon";
import type { FormCategory } from "@/features/expenses/expense-categories";
import { IDLE, type ExpenseField, type ExpenseFormState } from "@/features/expenses/expense-form-state";
import { MAX_NOTE_LENGTH } from "@/features/expenses/expense-input";

// 16px text in every field: smaller makes iPhone Safari zoom the page on focus.
const fieldClass = `h-12 w-full rounded-xl bg-canvas-soft-2 px-3 text-base text-ink placeholder:text-body focus-ring`;

export type ExpenseFieldValues = {
  /** Baht as typed, "45.50". Empty for a new expense. */
  amount: string;
  /** Bangkok wall time, "2026-12-28T14:30". */
  paidAt: string;
  note: string;
  categoryId: string;
};

/**
 * One save attempt as the form remembers it. React empties a form after every submit, even
 * one the server refused, so a refused attempt keeps what was sent to show it again.
 */
export type ExpenseFormAttempt = {
  state: ExpenseFormState;
  /** What was sent, when the server refused it; null otherwise. */
  values: ExpenseFieldValues | null;
};

export const FIRST_ATTEMPT: ExpenseFormAttempt = { state: IDLE, values: null };

/** The four fields as the browser sent them, for showing a refused save again. */
export function submittedValues(formData: FormData): ExpenseFieldValues {
  const text = (name: string) => {
    const value = formData.get(name);
    return typeof value === "string" ? value : "";
  };
  return { amount: text("amount"), paidAt: text("paidAt"), note: text("note"), categoryId: text("categoryId") };
}

type ExpenseFormFieldsProps = {
  defaults: ExpenseFieldValues;
  categories: readonly FormCategory[];
  errors: Partial<Record<ExpenseField, string>>;
  /** The latest time that can be picked: now, in Bangkok. */
  maxPaidAt: string;
};

/**
 * The fields both expense sheets share. Plain inputs with names the server action reads;
 * the browser checks are only a convenience, the server checks everything again.
 */
export function ExpenseFormFields({ defaults, categories, errors, maxPaidAt }: ExpenseFormFieldsProps) {
  // Both sheets can be on the page at once, so every id is unique per form.
  const id = useId();
  const ids = {
    amount: `${id}-amount`,
    category: `${id}-category`,
    paidAt: `${id}-paid-at`,
    note: `${id}-note`,
  };
  return (
    <div className="flex flex-col gap-4">
      <Field label="Amount" htmlFor={ids.amount} error={errors.amount}>
        <div className="relative">
          <span aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-[22px] font-semibold text-body">
            ฿
          </span>
          <input
            id={ids.amount}
            name="amount"
            // The decimal keypad on phones: digits and a point, nothing else.
            inputMode="decimal"
            autoComplete="off"
            enterKeyHint="next"
            placeholder="0.00"
            defaultValue={defaults.amount}
            required
            // Focused when the sheet opens on a computer (openSheet), never on a phone.
            data-sheet-focus
            aria-invalid={errors.amount ? true : undefined}
            aria-describedby={errors.amount ? `${ids.amount}-error` : undefined}
            className={`${fieldClass} h-14 pl-8 text-[26px] font-semibold tabular-nums tracking-[-0.5px]`}
          />
        </div>
      </Field>

      <fieldset aria-describedby={errors.categoryId ? `${ids.category}-error` : undefined}>
        <legend className="pb-1.5 text-sm font-medium text-body">Category</legend>
        <div className="grid grid-cols-4 gap-1.5">
          {categories.map((category) => (
            <label
              key={category.id}
              className={`press flex cursor-pointer select-none flex-col items-center gap-1 rounded-xl px-1 py-2 text-center text-xs font-medium has-[:checked]:bg-ink/[0.07] has-[:checked]:ring-2 has-[:checked]:ring-ink has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-link`}
            >
              <input
                type="radio"
                name="categoryId"
                value={category.id}
                defaultChecked={category.id === defaults.categoryId}
                required
                className="sr-only"
              />
              <CategoryIcon category={category.name} />
              <span className="w-full truncate">{category.name}</span>
            </label>
          ))}
        </div>
        {errors.categoryId && (
          <p id={`${ids.category}-error`} className="pt-1 text-sm text-[var(--bad-fg)]">
            {errors.categoryId}
          </p>
        )}
      </fieldset>

      <Field label="Date and time (Bangkok)" htmlFor={ids.paidAt} error={errors.paidAt}>
        <input
          id={ids.paidAt}
          name="paidAt"
          type="datetime-local"
          defaultValue={defaults.paidAt}
          max={maxPaidAt}
          required
          aria-invalid={errors.paidAt ? true : undefined}
          aria-describedby={errors.paidAt ? `${ids.paidAt}-error` : undefined}
          className={`${fieldClass} tabular-nums`}
        />
      </Field>

      <Field label="Note" htmlFor={ids.note} error={errors.note} hint="Optional">
        <input
          id={ids.note}
          name="note"
          autoComplete="off"
          enterKeyHint="done"
          maxLength={MAX_NOTE_LENGTH}
          placeholder="Chicken rice, BTS, Electricity bill"
          defaultValue={defaults.note}
          aria-invalid={errors.note ? true : undefined}
          aria-describedby={errors.note ? `${ids.note}-error` : undefined}
          className={fieldClass}
        />
      </Field>
    </div>
  );
}

function Field({
  label,
  htmlFor,
  error,
  hint,
  children,
}: {
  label: string;
  htmlFor: string;
  error?: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <div>
      <label htmlFor={htmlFor} className="flex justify-between pb-1.5 text-sm font-medium text-body">
        {label}
        {hint && <span className="font-normal">{hint}</span>}
      </label>
      {children}
      {error && (
        <p id={`${htmlFor}-error`} className="pt-1 text-sm text-[var(--bad-fg)]">
          {error}
        </p>
      )}
    </div>
  );
}
