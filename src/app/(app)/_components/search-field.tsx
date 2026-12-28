// UI only: search filters the list in phase 2, kept in the URL so results can be shared.
export function SearchField() {
  return (
    <div className="relative">
      <label htmlFor="expense-search" className="sr-only">
        Search notes
      </label>
      <svg
        aria-hidden="true"
        viewBox="0 0 16 16"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-body"
      >
        <circle cx="7" cy="7" r="4.5" />
        <path d="m10.5 10.5 3 3" />
      </svg>
      {/* 16px text stops iPhone Safari from zooming in when the field gets focus.
          Browser autofill adds attributes such as __gcruniqueid before React loads; only this
          element's attribute differences are ignored, its children are still checked. */}
      <input
        suppressHydrationWarning
        id="expense-search"
        type="search"
        enterKeyHint="search"
        autoComplete="off"
        placeholder="Search notes"
        className="h-11 w-full rounded-xl bg-canvas-soft-2 pr-3 pl-9 text-base text-ink placeholder:text-body focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-link"
      />
    </div>
  );
}
