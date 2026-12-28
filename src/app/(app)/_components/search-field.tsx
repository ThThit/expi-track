"use client";

import { useRouter } from "next/navigation";
import { useId, useRef, type FormEvent } from "react";
import { expensesHref, MAX_SEARCH_LENGTH } from "@/features/expenses/expense-search-params";

type SearchFieldProps = {
  /** The search in the URL (?q=), or null. */
  query: string | null;
  /** The month in the URL, kept so clearing the search goes back to it. */
  month: string | null;
  /** The category filter in the URL, kept while searching. */
  categoryId: string | null;
};

// Searches notes in every month. The search lives in the URL (?q=), so Back, reload and a
// shared link keep it. Without JavaScript the form still works as a plain GET.
// Searching for nothing, or the page's Clear link, ends the search. Emptying the field
// doesn't: that would change the URL mid-typing and close the iPhone keyboard.
export function SearchField({ query, month, categoryId }: SearchFieldProps) {
  const router = useRouter();
  const inputId = useId();
  const input = useRef<HTMLInputElement>(null);

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = input.current?.value.trim() ?? "";
    // The day filter belongs to one month, so a search drops it.
    router.push(expensesHref({ month, categoryId, query: value || null }));
    // Closes the iPhone keyboard so the results can be seen.
    input.current?.blur();
  }

  return (
    <form role="search" action="/expenses" onSubmit={onSubmit} className="relative">
      {month && <input type="hidden" name="month" value={month} />}
      {categoryId && <input type="hidden" name="category" value={categoryId} />}
      <label htmlFor={inputId} className="sr-only">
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
          Keyed by the search so a new URL (Back, Clear) resets what the field shows.
          Browser autofill adds attributes such as __gcruniqueid before React loads; only this
          element's attribute differences are ignored, its children are still checked. */}
      <input
        key={query ?? ""}
        ref={input}
        suppressHydrationWarning
        id={inputId}
        name="q"
        type="search"
        enterKeyHint="search"
        autoComplete="off"
        maxLength={MAX_SEARCH_LENGTH}
        defaultValue={query ?? ""}
        placeholder="Search notes"
        className="h-11 w-full rounded-xl bg-canvas-soft-2 pr-3 pl-9 text-base text-ink placeholder:text-body focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-link"
      />
    </form>
  );
}
