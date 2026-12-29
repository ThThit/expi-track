import type { ExpenseField } from "@/features/expenses/expense-form-state";
import type { SlipSaveOutcome } from "@/features/expenses/save-slip-expenses";
import type { MissingField, SlipDraft } from "@/features/slips/slip-result";

// The review list's rows and every change that can happen to them. Pure: no React, no
// browser, so it can be tested on its own. The screen (slip-review.tsx) owns the side
// effects (reading, uploading, saving) and dispatches what happened.

/** What the user can edit on a row, as text, like the expense form. */
export type SlipValues = { amount: string; paidAt: string; note: string; categoryId: string };

export type SlipRow = {
  key: string;
  fileName: string;
  /** The shrunk JPEG, kept in memory only so Retry needn't shrink again. */
  image: Blob | null;
  previewUrl: string | null;
  status: "waiting" | "reading" | "read" | "failed";
  error: string;
  values: SlipValues;
  refId: string | null;
  missing: MissingField[];
  /** The time is a placeholder (a Shopee order showed only its day). Cleared once edited. */
  timeToCheck: boolean;
  /** From the last Save all: what stopped this row, per field and for the whole row. */
  saveErrors: Partial<Record<ExpenseField, string>>;
  saveMessage: string;
};

export type SlipRowAction =
  | { type: "added"; rows: SlipRow[] }
  | { type: "queued"; key: string }
  | { type: "reading"; key: string }
  | { type: "prepared"; key: string; image: Blob; previewUrl: string }
  | { type: "read"; key: string; draft: SlipDraft }
  | { type: "failed"; key: string; error: string }
  | { type: "edited"; key: string; field: keyof SlipValues; value: string }
  | { type: "removed"; key: string }
  | { type: "saved"; keys: string[] }
  | { type: "notSaved"; key: string; fieldErrors: Partial<Record<ExpenseField, string>>; message: string };

/** A row for a photo just picked: waiting to be read, nothing filled in. */
export function newSlipRow(key: string, fileName: string): SlipRow {
  return {
    key,
    fileName,
    image: null,
    previewUrl: null,
    status: "waiting",
    error: "",
    values: { amount: "", paidAt: "", note: "", categoryId: "" },
    refId: null,
    missing: [],
    timeToCheck: false,
    saveErrors: {},
    saveMessage: "",
  };
}

export function slipRowsReducer(rows: SlipRow[], action: SlipRowAction): SlipRow[] {
  if (action.type === "added") return [...rows, ...action.rows];
  if (action.type === "removed") return rows.filter((row) => row.key !== action.key);
  if (action.type === "saved") return rows.filter((row) => !action.keys.includes(row.key));
  // A result for a row the user already removed changes nothing.
  return rows.map((row) => {
    if (row.key !== action.key) return row;
    switch (action.type) {
      case "queued":
        return { ...row, status: "waiting", error: "" };
      case "reading":
        return { ...row, status: "reading", error: "" };
      case "prepared":
        return { ...row, image: action.image, previewUrl: action.previewUrl };
      case "read": {
        const { draft } = action;
        return {
          ...row,
          status: "read",
          values: { amount: draft.amount, paidAt: draft.paidAt, note: draft.note, categoryId: draft.categoryId },
          refId: draft.refId,
          missing: draft.missing,
          timeToCheck: draft.timeToCheck,
        };
      }
      case "failed":
        return { ...row, status: "failed", error: action.error };
      case "edited":
        // Editing a field clears its save error; the next Save all checks it again.
        return {
          ...row,
          values: { ...row.values, [action.field]: action.value },
          timeToCheck: action.field === "paidAt" ? false : row.timeToCheck,
          saveErrors: { ...row.saveErrors, [action.field]: undefined },
        };
      case "notSaved":
        return { ...row, saveErrors: action.fieldErrors, saveMessage: action.message };
    }
  });
}

/** What to show on a row Save all skipped. */
export function notSavedReason(outcome: Exclude<SlipSaveOutcome, { status: "saved" }>): {
  fieldErrors: Partial<Record<ExpenseField, string>>;
  message: string;
} {
  if (outcome.status === "duplicate") {
    return {
      fieldErrors: {},
      message:
        outcome.where === "saved"
          ? "Already saved: this slip is in your expenses. Remove it."
          : "Already in this list: the same slip is above. Remove this one.",
    };
  }
  return {
    fieldErrors: outcome.fieldErrors,
    message: outcome.message ?? "Fix the marked fields, then save again.",
  };
}

/** One line for the whole save: what was saved, and what wasn't and why. */
export function saveSummary(outcomes: SlipSaveOutcome[]): { tone: "good" | "bad"; text: string } {
  const count = (status: SlipSaveOutcome["status"]) => outcomes.filter((o) => o.status === status).length;
  const saved = count("saved");
  const duplicates = count("duplicate");
  const invalid = count("invalid");
  const parts: string[] = [];
  if (saved > 0) parts.push(`Saved ${saved} ${saved === 1 ? "expense" : "expenses"}.`);
  if (duplicates > 0) parts.push(`${duplicates} already saved, so skipped.`);
  if (invalid > 0) parts.push(`${invalid} need${invalid === 1 ? "s" : ""} fixing below.`);
  return { tone: duplicates + invalid === 0 ? "good" : "bad", text: parts.join(" ") };
}
