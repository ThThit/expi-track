"use client";

import { type ReactNode, type RefObject, useId } from "react";

type ExpenseSheetProps = {
  dialogRef: RefObject<HTMLDialogElement | null>;
  title: string;
  /** Runs after the sheet closes, however it closed (Cancel, Escape, the backdrop, a save). */
  onClose?: () => void;
  children: ReactNode;
};

/**
 * Opens a sheet. With a mouse, the field marked data-sheet-focus gets the focus, ready to
 * type. On touch the sheet itself does, so the phone keyboard stays down until a field is
 * tapped. Call it once the form inside is rendered.
 */
export function openSheet(dialog: HTMLDialogElement) {
  dialog.showModal();
  const field = window.matchMedia("(hover: hover) and (pointer: fine)").matches
    ? dialog.querySelector<HTMLElement>("[data-sheet-focus]")
    : null;
  (field ?? dialog).focus();
}

/**
 * The frame both expense sheets share: a native modal <dialog>, so focus stays inside,
 * Escape closes it and the page behind can't be tapped. Opened with openSheet().
 */
export function ExpenseSheet({ dialogRef, title, onClose, children }: ExpenseSheetProps) {
  const titleId = useId();
  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      // Focusable only from script (openSheet), never by Tab.
      tabIndex={-1}
      onClose={onClose}
      // A tap on the backdrop lands on the dialog itself, outside its content box.
      onClick={(event) => {
        if (event.target === event.currentTarget) event.currentTarget.close();
      }}
      className="sheet shadow-float outline-none"
    >
      <div className="px-5 pt-2 pb-5">
        {/* The grabber, as on iOS sheets. Phones only. */}
        <div aria-hidden="true" className="mx-auto mb-2 h-1.5 w-10 rounded-full bg-hairline lg:hidden" />
        <div className="flex items-center justify-between gap-3 pb-3">
          <h2 id={titleId} className="text-[20px] font-semibold tracking-[-0.4px]">
            {title}
          </h2>
          <button
            type="button"
            onClick={() => dialogRef.current?.close()}
            className={`press -mr-2 inline-flex h-11 select-none items-center rounded-full px-3 text-[15px] font-medium text-link focus-ring`}
          >
            Cancel
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
