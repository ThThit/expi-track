"use client";

import {
  type PointerEvent,
  type ReactNode,
  type RefObject,
  useId,
  useRef,
} from "react";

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

// The sheet is a bottom sheet below this width (globals.css), a centred card above it.
const CARD_LAYOUT = "(min-width: 64rem)";
// A release closes the sheet past a quarter of its height, or on a quick flick down.
const CLOSE_SHARE = 0.25;
const FLICK_SPEED = 0.5; // px per ms
const FLICK_MIN = 24; // px, so a tap that wobbles isn't a flick

type Drag = {
  pointer: number;
  startY: number;
  lastY: number;
  lastTime: number;
  speed: number;
};

/**
 * The frame both expense sheets share: a native modal <dialog>, so focus stays inside,
 * Escape closes it and the page behind can't be tapped. Opened with openSheet().
 */
export function ExpenseSheet({
  dialogRef,
  title,
  onClose,
  children,
}: ExpenseSheetProps) {
  const titleId = useId();
  // The swipe in progress. A ref, not state: it moves the sheet directly, frame by frame,
  // with no re-render.
  const drag = useRef<Drag | null>(null);

  // Swipe down to close, from the grabber and title row only: below them the form
  // scrolls, and a swipe there would fight it. The sheet follows the finger; on release
  // it closes or slides back, through the sheet's own CSS transition.
  function startDrag(event: PointerEvent<HTMLDivElement>) {
    const dialog = dialogRef.current;
    if (!dialog || window.matchMedia(CARD_LAYOUT).matches) return;
    if (event.button !== 0 || (event.target as Element).closest("button"))
      return;
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = {
      pointer: event.pointerId,
      startY: event.clientY,
      lastY: event.clientY,
      lastTime: event.timeStamp,
      speed: 0,
    };
    dialog.style.transition = "none";
  }

  function moveDrag(event: PointerEvent<HTMLDivElement>) {
    const current = drag.current;
    const dialog = dialogRef.current;
    if (!current || current.pointer !== event.pointerId || !dialog) return;
    const elapsed = event.timeStamp - current.lastTime;
    if (elapsed > 0) current.speed = (event.clientY - current.lastY) / elapsed;
    current.lastY = event.clientY;
    current.lastTime = event.timeStamp;
    const offset = event.clientY - current.startY;
    // Pulling up gives a little, as on iOS, instead of stopping dead.
    dialog.style.transform = `translateY(${offset > 0 ? offset : offset / 6}px)`;
  }

  function endDrag(event: PointerEvent<HTMLDivElement>, cancelled: boolean) {
    const current = drag.current;
    const dialog = dialogRef.current;
    if (!current || current.pointer !== event.pointerId || !dialog) return;
    drag.current = null;
    const offset = event.clientY - current.startY;
    // Hand back to the stylesheet: from where the finger left it, the CSS transition
    // slides the sheet home, or out as it closes.
    dialog.style.transition = "";
    dialog.style.transform = "";
    const far = offset > dialog.offsetHeight * CLOSE_SHARE;
    const flick = offset > FLICK_MIN && current.speed > FLICK_SPEED;
    if (!cancelled && (far || flick)) dialog.close();
  }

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
        {/* The drag handle: the grabber and the title row. touch-none so the browser
            leaves the swipe to us; Cancel stays a plain tap. */}
        <div
          onPointerDown={startDrag}
          onPointerMove={moveDrag}
          onPointerUp={(event) => endDrag(event, false)}
          onPointerCancel={(event) => endDrag(event, true)}
          className="-mx-5 -mt-2 touch-none select-none px-5 pt-2 lg:touch-auto"
        >
          {/* The grabber, as on iOS sheets. Phones only. */}
          <div
            aria-hidden="true"
            className="mx-auto mb-2 h-1.5 w-10 rounded-full bg-hairline lg:hidden"
          />
          <div className="flex items-center justify-between gap-3 pb-3">
            <h2
              id={titleId}
              className="text-[20px] font-semibold tracking-[-0.4px]"
            >
              {title}
            </h2>
            {/* Cancel is the secondary action: a tonal grey pill with full-contrast text. Easy
              to find and hit (the sheet has no swipe-down to close), without competing
              with the solid ink Save button or looking like a link. Red is kept for
              destructive actions, blue for links. */}
            <button
              type="button"
              onClick={() => dialogRef.current?.close()}
              className="press -mr-1 inline-flex h-9 shrink-0 select-none items-center rounded-full bg-canvas-soft-2 px-4 text-[15px] font-semibold text-ink ring-1 ring-hairline [-webkit-touch-callout:none] hover:bg-hairline active:bg-hairline focus-ring"
            >
              Cancel
            </button>
          </div>
        </div>
        {children}
      </div>
    </dialog>
  );
}
