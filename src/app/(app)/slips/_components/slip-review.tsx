"use client";

import { type ChangeEvent, type ReactNode, useEffect, useId, useReducer, useRef, useState, useTransition } from "react";
import { shrinkSlipImage } from "@/app/(app)/slips/_lib/shrink-image";
import type { FormCategory } from "@/features/expenses/expense-categories";
import type { ExpenseField } from "@/features/expenses/expense-form-state";
import { MAX_NOTE_LENGTH } from "@/features/expenses/expense-input";
import { saveSlipExpenses, type SlipSaveOutcome } from "@/features/expenses/save-slip-expenses";
import { type MissingField, type SlipDraft, slipReadResultSchema } from "@/features/slips/slip-result";
import { createLimiter } from "@/utils/limit-concurrency";

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-link";

// 16px text in every field: smaller makes iPhone Safari zoom the page on focus.
const fieldClass = `h-11 w-full rounded-xl bg-canvas-soft-2 px-3 text-base text-ink placeholder:text-body ${focusRing}`;

/** CLAUDE.md: cap the slips per upload. Counts every row on screen, read or not. */
const MAX_SLIPS = 20;
/** Slips read at the same time. The rest wait their turn. */
const READ_AT_ONCE = 3;

type Values = { amount: string; paidAt: string; note: string; categoryId: string };

type Row = {
  key: string;
  fileName: string;
  /** The shrunk JPEG, kept in memory only so Retry needn't shrink again. */
  image: Blob | null;
  previewUrl: string | null;
  status: "waiting" | "reading" | "read" | "failed";
  error: string;
  values: Values;
  refId: string | null;
  missing: MissingField[];
  /** The time is a placeholder (a Shopee order showed only its day). Cleared once edited. */
  timeToCheck: boolean;
  /** From the last Save all: what stopped this row, per field and for the whole row. */
  saveErrors: Partial<Record<ExpenseField, string>>;
  saveMessage: string;
};

type Action =
  | { type: "added"; rows: Row[] }
  | { type: "queued"; key: string }
  | { type: "reading"; key: string }
  | { type: "prepared"; key: string; image: Blob; previewUrl: string }
  | { type: "read"; key: string; draft: SlipDraft }
  | { type: "failed"; key: string; error: string }
  | { type: "edited"; key: string; field: keyof Values; value: string }
  | { type: "removed"; key: string }
  | { type: "saved"; keys: string[] }
  | { type: "notSaved"; key: string; fieldErrors: Partial<Record<ExpenseField, string>>; message: string };

const EMPTY_VALUES: Values = { amount: "", paidAt: "", note: "", categoryId: "" };

function rowsReducer(rows: Row[], action: Action): Row[] {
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

/** Sends one shrunk slip to the server and checks the answer before trusting it. */
async function requestRead(
  image: Blob,
  signal: AbortSignal,
): Promise<{ ok: true; draft: SlipDraft } | { ok: false; error: string }> {
  const body = new FormData();
  body.append("slip", image, "slip.jpg");
  let response: Response;
  try {
    response = await fetch("/api/slips/read", { method: "POST", body, signal });
  } catch {
    // Also reached when the row was removed or the screen closed; that result is ignored.
    return { ok: false, error: "You seem to be offline. Retry this slip." };
  }
  const parsed = slipReadResultSchema.safeParse(await response.json().catch(() => null));
  if (!parsed.success) return { ok: false, error: "Something went wrong reading this slip. Retry it." };
  return parsed.data;
}

export function SlipReview({ categories }: { categories: readonly FormCategory[] }) {
  const [rows, dispatch] = useReducer(rowsReducer, []);
  const [limit] = useState(() => createLimiter(READ_AT_ONCE));
  /** How many photos the last pick left out because the list was full. */
  const [leftOut, setLeftOut] = useState(0);
  const [saving, startSaving] = useTransition();
  /** What the last Save all did, shown above the list. */
  const [summary, setSummary] = useState<{ tone: "good" | "bad"; text: string } | null>(null);
  // Preview URLs hold image memory until revoked. Owned here, released on remove and on leave.
  const previewUrls = useRef(new Set<string>());
  // The picked photos, kept only until each is shrunk (a Retry before then needs them).
  const originals = useRef(new Map<string, Blob>());
  // One controller per row that is queued or reading. Removing the row, or leaving the
  // screen, aborts it: a slip the user no longer wants is never uploaded or paid for.
  const reads = useRef(new Map<string, AbortController>());
  const inputId = useId();

  // Stops queued and running reads and releases the previews when the screen closes:
  // outside resources, which is what Effects are for.
  useEffect(() => {
    const urls = previewUrls.current;
    const running = reads.current;
    return () => {
      for (const controller of running.values()) controller.abort();
      running.clear();
      for (const url of urls) URL.revokeObjectURL(url);
      urls.clear();
    };
  }, []);

  const room = MAX_SLIPS - rows.length;

  /** Shrinks (first time only) and reads one slip, waiting for a free slot. */
  function read(key: string, source: Blob, shrunk: Blob | null) {
    if (reads.current.has(key)) return; // already queued or reading: one paid read per row
    const controller = new AbortController();
    const { signal } = controller;
    reads.current.set(key, controller);
    // Waiting shows at once, so Retry disappears and can't queue the same slip twice.
    dispatch({ type: "queued", key });

    void limit(async () => {
      try {
        if (signal.aborted) return;
        dispatch({ type: "reading", key });
        let image = shrunk;
        if (!image) {
          try {
            image = await shrinkSlipImage(source);
          } catch {
            if (!signal.aborted) {
              dispatch({ type: "failed", key, error: "Couldn't open this image. Use a JPEG or PNG, or a screenshot." });
            }
            return;
          }
          if (signal.aborted) return;
          originals.current.delete(key);
          const previewUrl = URL.createObjectURL(image);
          previewUrls.current.add(previewUrl);
          dispatch({ type: "prepared", key, image, previewUrl });
        }
        const result = await requestRead(image, signal);
        if (signal.aborted) return;
        if (result.ok) dispatch({ type: "read", key, draft: result.draft });
        else dispatch({ type: "failed", key, error: result.error });
      } finally {
        if (reads.current.get(key) === controller) reads.current.delete(key);
      }
    });
  }

  function pick(event: ChangeEvent<HTMLInputElement>) {
    const picked = Array.from(event.target.files ?? []);
    const files = picked.slice(0, room);
    setLeftOut(picked.length - files.length);
    // Clear the input so picking the same photo again still fires a change.
    event.target.value = "";
    if (files.length === 0) return;

    const added: Row[] = files.map((file) => ({
      key: crypto.randomUUID(),
      fileName: file.name,
      image: null,
      previewUrl: null,
      status: "waiting",
      error: "",
      values: EMPTY_VALUES,
      refId: null,
      missing: [],
      timeToCheck: false,
      saveErrors: {},
      saveMessage: "",
    }));
    dispatch({ type: "added", rows: added });
    added.forEach((row, i) => {
      originals.current.set(row.key, files[i]);
      read(row.key, files[i], null);
    });
  }

  function retry(row: Row) {
    const source = row.image ?? originals.current.get(row.key);
    if (source) read(row.key, source, row.image);
  }

  function remove(row: Row) {
    reads.current.get(row.key)?.abort();
    reads.current.delete(row.key);
    originals.current.delete(row.key);
    if (row.previewUrl) {
      URL.revokeObjectURL(row.previewUrl);
      previewUrls.current.delete(row.previewUrl);
    }
    setLeftOut(0);
    dispatch({ type: "removed", key: row.key });
  }

  /** Saves every read row in one go. Rows still reading wait for the next Save all. */
  function saveAll() {
    const toSave = rows.filter((row) => row.status === "read");
    if (toSave.length === 0) return;
    setSummary(null);
    startSaving(async () => {
      let result: Awaited<ReturnType<typeof saveSlipExpenses>>;
      try {
        result = await saveSlipExpenses(
          toSave.map((row) => ({ key: row.key, ...row.values, refId: row.refId })),
        );
      } catch {
        setSummary({ tone: "bad", text: "Couldn't reach the server. Nothing was saved. Try again." });
        return;
      }
      if (!result.ok) {
        setSummary({ tone: "bad", text: result.error });
        return;
      }
      const savedKeys = result.outcomes.filter((o) => o.status === "saved").map((o) => o.key);
      for (const key of savedKeys) {
        const row = rows.find((r) => r.key === key);
        if (row?.previewUrl) {
          URL.revokeObjectURL(row.previewUrl);
          previewUrls.current.delete(row.previewUrl);
        }
      }
      dispatch({ type: "saved", keys: savedKeys });
      for (const outcome of result.outcomes) {
        if (outcome.status === "saved") continue;
        dispatch({ type: "notSaved", key: outcome.key, ...notSavedReason(outcome) });
      }
      setSummary(saveSummary(result.outcomes));
    });
  }

  const busy = rows.filter((row) => row.status === "waiting" || row.status === "reading").length;
  const done = rows.filter((row) => row.status === "read").length;
  const failed = rows.filter((row) => row.status === "failed").length;

  return (
    <div className="flex flex-col gap-4">
      <div className="rounded-2xl bg-canvas p-4 shadow-card">
        <input
          id={inputId}
          type="file"
          // iPhone offers Photo Library, Take Photo or Choose File, with many photos at once.
          accept="image/*"
          multiple
          disabled={room === 0}
          onChange={pick}
          className="peer sr-only"
        />
        <label
          htmlFor={inputId}
          className={`press flex h-12 w-full cursor-pointer select-none items-center justify-center gap-2 rounded-full bg-ink text-[17px] font-semibold text-on-ink [-webkit-touch-callout:none] hover:bg-ink-hover peer-disabled:cursor-not-allowed peer-disabled:opacity-50 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-link`}
        >
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="size-5">
            <rect x="3" y="5" width="18" height="14" rx="3" />
            <circle cx="9" cy="10" r="1.6" />
            <path d="m21 16-5-5-8 8" />
          </svg>
          {rows.length === 0 ? "Choose slips" : "Add more slips"}
        </label>
        <p className="pt-2 text-center text-sm text-body">
          {room === 0
            ? `That's ${MAX_SLIPS} slips, the most at once. Remove some to add others.`
            : `Bank slips or Shopee orders, up to ${MAX_SLIPS} at a time. Photos stay on your phone until you choose them, and are never saved.`}
        </p>
        {rows.length === 0 && (
          <p className="pt-1 text-center text-xs text-body">
            Shopee: screenshot the part of Order Details with the Order ID. Add the order or its bank slip, not both.
          </p>
        )}
      </div>

      {leftOut > 0 && (
        <p role="alert" className="rounded-xl bg-[var(--bad-bg)] px-3 py-2 text-sm text-[var(--bad-fg)]">
          {leftOut === 1 ? "1 photo wasn't added" : `${leftOut} photos weren't added`}: {MAX_SLIPS} slips is the most
          at once. Save or remove some, then add the rest.
        </p>
      )}

      {summary && (
        <p
          role="status"
          className={`rounded-xl px-3 py-2 text-sm ${
            summary.tone === "good" ? "bg-[var(--good-bg)] text-[var(--good-fg)]" : "bg-[var(--bad-bg)] text-[var(--bad-fg)]"
          }`}
        >
          {summary.text}
        </p>
      )}

      {rows.length > 0 && (
        <p role="status" aria-live="polite" className="px-1 text-sm text-body">
          {busy > 0 ? `Reading ${busy} of ${rows.length}…` : `${done} read`}
          {failed > 0 && ` · ${failed} couldn't be read`}
        </p>
      )}

      <ul className="flex flex-col gap-3">
        {rows.map((row) => (
          <li key={row.key}>
            <SlipRow
              row={row}
              categories={categories}
              onEdit={(field, value) => dispatch({ type: "edited", key: row.key, field, value })}
              onRetry={() => retry(row)}
              onRemove={() => remove(row)}
            />
          </li>
        ))}
      </ul>

      {done > 0 && (
        // Stays in reach at the bottom of a long list: above the phone tab bar, at the page
        // bottom on computers.
        <div className="sticky bottom-[calc(5.75rem+env(safe-area-inset-bottom))] z-30 lg:bottom-6">
          <button
            type="button"
            onClick={saveAll}
            disabled={saving}
            aria-busy={saving}
            className={`press h-12 w-full select-none rounded-full bg-ink text-[17px] font-semibold text-on-ink shadow-float [-webkit-touch-callout:none] hover:bg-ink-hover disabled:opacity-60 ${focusRing}`}
          >
            {saving ? "Saving…" : done === 1 ? "Save 1 slip" : `Save ${done} slips`}
          </button>
          {busy > 0 && !saving && (
            <p className="pt-1.5 text-center text-xs text-body">Slips still reading are saved next time.</p>
          )}
        </div>
      )}
    </div>
  );
}

/** What to show on a row Save all skipped. */
function notSavedReason(outcome: Exclude<SlipSaveOutcome, { status: "saved" }>): {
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
function saveSummary(outcomes: SlipSaveOutcome[]): { tone: "good" | "bad"; text: string } {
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

function SlipRow({
  row,
  categories,
  onEdit,
  onRetry,
  onRemove,
}: {
  row: Row;
  categories: readonly FormCategory[];
  onEdit: (field: keyof Values, value: string) => void;
  onRetry: () => void;
  onRemove: () => void;
}) {
  const id = useId();
  const ask = (field: MissingField, value: string) => row.missing.includes(field) && value === "";

  return (
    <article aria-labelledby={`${id}-title`} className="rounded-2xl bg-canvas p-3 shadow-card">
      <div className="flex items-start gap-3">
        <div className="h-20 w-14 shrink-0 overflow-hidden rounded-lg bg-canvas-soft-2">
          {row.previewUrl && (
            // A local blob preview: next/image can't optimise it, and it never leaves the phone.
            // eslint-disable-next-line @next/next/no-img-element
            <img src={row.previewUrl} alt="" className="size-full object-cover object-top" />
          )}
        </div>
        <div className="min-w-0 flex-1">
          <h3 id={`${id}-title`} className="truncate text-[15px] font-semibold">
            {row.status === "read" && row.values.amount ? `฿${row.values.amount}` : row.fileName || "Slip"}
          </h3>
          {(row.status === "waiting" || row.status === "reading") && (
            <p className="flex items-center gap-2 pt-1 text-sm text-body">
              <span aria-hidden="true" className="size-3 animate-spin rounded-full border-2 border-hairline border-t-ink motion-reduce:animate-none" />
              {row.status === "waiting" ? "Waiting…" : "Reading…"}
            </p>
          )}
          {row.status === "failed" && <p className="pt-1 text-sm text-[var(--bad-fg)]">{row.error}</p>}
          {row.status === "read" && row.saveMessage && (
            <p className="pt-1 text-sm text-[var(--bad-fg)]">{row.saveMessage}</p>
          )}
          {row.status === "read" && (
            <p className="truncate pt-1 font-mono text-xs text-mute">
              {row.refId ? `Ref ${row.refId}` : "No reference on this slip"}
            </p>
          )}
        </div>
        <div className="-mt-1 -mr-1 flex shrink-0 flex-col items-end">
          <button
            type="button"
            onClick={onRemove}
            aria-label={`Remove ${row.fileName || "this slip"}`}
            className={`press inline-flex h-11 select-none items-center rounded-full px-3 text-[15px] font-medium text-link ${focusRing}`}
          >
            Remove
          </button>
          {row.status === "failed" && (
            <button
              type="button"
              onClick={onRetry}
              className={`press inline-flex h-11 select-none items-center rounded-full px-3 text-[15px] font-medium text-link ${focusRing}`}
            >
              Retry
            </button>
          )}
        </div>
      </div>

      {row.status === "read" && (
        <div className="grid grid-cols-2 gap-3 pt-3">
          <Field label="Amount" htmlFor={`${id}-amount`} missing={ask("amount", row.values.amount)} error={row.saveErrors.amount}>
            <input
              id={`${id}-amount`}
              inputMode="decimal"
              autoComplete="off"
              placeholder="0.00"
              value={row.values.amount}
              onChange={(e) => onEdit("amount", e.target.value)}
              className={`${fieldClass} tabular-nums`}
            />
          </Field>
          <Field label="Category" htmlFor={`${id}-category`} missing={ask("category", row.values.categoryId)} error={row.saveErrors.categoryId}>
            <select
              id={`${id}-category`}
              value={row.values.categoryId}
              onChange={(e) => onEdit("categoryId", e.target.value)}
              className={fieldClass}
            >
              <option value="">Pick one</option>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>
          </Field>
          <div className="col-span-2">
            <Field
              label="Date and time (Bangkok)"
              htmlFor={`${id}-paid-at`}
              missing={ask("paidAt", row.values.paidAt)}
              check={row.timeToCheck ? "Only the day is on this order. Check the time." : undefined}
              error={row.saveErrors.paidAt}
            >
              <input
                id={`${id}-paid-at`}
                type="datetime-local"
                value={row.values.paidAt}
                onChange={(e) => onEdit("paidAt", e.target.value)}
                className={`${fieldClass} tabular-nums`}
              />
            </Field>
          </div>
          <div className="col-span-2">
            <Field
              label="Note"
              htmlFor={`${id}-note`}
              hint={ask("note", row.values.note) ? "No memo on the slip. Add one?" : "Optional"}
              error={row.saveErrors.note}
            >
              <input
                id={`${id}-note`}
                autoComplete="off"
                enterKeyHint="done"
                maxLength={MAX_NOTE_LENGTH}
                placeholder="Chicken rice, BTS, Electricity bill"
                value={row.values.note}
                onChange={(e) => onEdit("note", e.target.value)}
                className={fieldClass}
              />
            </Field>
          </div>
        </div>
      )}
    </article>
  );
}

function Field({
  label,
  htmlFor,
  missing = false,
  check,
  hint,
  error,
  children,
}: {
  label: string;
  htmlFor: string;
  missing?: boolean;
  /** A value was filled in but should be looked at: a softer flag than missing. */
  check?: string;
  hint?: string;
  /** Why the last save refused this field. Shown instead of the "couldn't read" note. */
  error?: string;
  children: ReactNode;
}) {
  const flagged = missing || Boolean(error);
  const ring = flagged
    ? "rounded-xl ring-2 ring-[var(--bad-fg)]/50"
    : check
      ? "rounded-xl ring-2 ring-amber-500/60"
      : undefined;
  return (
    <div>
      <label htmlFor={htmlFor} className="flex justify-between gap-2 pb-1 text-sm font-medium text-body">
        {label}
        {hint && <span className="truncate font-normal">{hint}</span>}
      </label>
      <div className={ring}>{children}</div>
      {error ? (
        <p className="pt-1 text-xs text-[var(--bad-fg)]">{error}</p>
      ) : missing ? (
        <p className="pt-1 text-xs text-[var(--bad-fg)]">Couldn&apos;t read this. Fill it in.</p>
      ) : (
        check && <p className="pt-1 text-xs text-body">{check}</p>
      )}
    </div>
  );
}
