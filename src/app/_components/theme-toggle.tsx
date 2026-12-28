"use client";

import { useId, useSyncExternalStore, type ReactNode } from "react";
import {
  THEME_CHANGE_EVENT,
  THEME_STORAGE_KEY,
  parseThemeChoice,
  type ThemeChoice,
} from "@/app/_lib/theme";

function subscribe(onChange: () => void) {
  window.addEventListener("storage", onChange);
  window.addEventListener(THEME_CHANGE_EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(THEME_CHANGE_EVENT, onChange);
  };
}

function readChoice(): ThemeChoice {
  try {
    return parseThemeChoice(localStorage.getItem(THEME_STORAGE_KEY));
  } catch {
    return "system"; // storage blocked, e.g. some private modes
  }
}

function saveChoice(choice: ThemeChoice) {
  try {
    if (choice === "system") localStorage.removeItem(THEME_STORAGE_KEY);
    else localStorage.setItem(THEME_STORAGE_KEY, choice);
  } catch {
    // Storage blocked: the choice still applies to this page until it reloads.
  }
  // The theme script in <head> listens for this and repaints at once.
  window.dispatchEvent(new Event(THEME_CHANGE_EVENT));
}

const OPTIONS: { value: ThemeChoice; label: string; icon: ReactNode }[] = [
  {
    value: "system",
    label: "System",
    icon: (
      <>
        <rect x="2.5" y="3" width="11" height="7.5" rx="1.5" />
        <path d="M6 13h4M8 10.5V13" />
      </>
    ),
  },
  {
    value: "light",
    label: "Light",
    icon: (
      <>
        <circle cx="8" cy="8" r="2.75" />
        <path d="M8 1.75v1.5M8 12.75v1.5M1.75 8h1.5M12.75 8h1.5M3.6 3.6l1.05 1.05M11.35 11.35l1.05 1.05M3.6 12.4l1.05-1.05M11.35 4.65l1.05-1.05" />
      </>
    ),
  },
  {
    value: "dark",
    label: "Dark",
    icon: <path d="M13 9.6A5.25 5.25 0 0 1 6.4 3a5.25 5.25 0 1 0 6.6 6.6Z" />,
  },
];

// An iOS-style segmented control: System, Light, Dark. Native radios give arrow keys and
// screen-reader support for free; the visible thumb is styled from the checked input.
export function ThemeToggle() {
  // The server can't see localStorage, so it renders System; the real choice shows on hydration.
  const choice = useSyncExternalStore(subscribe, readChoice, () => "system" as const);
  const name = useId();

  return (
    <div
      role="radiogroup"
      aria-label="Appearance"
      className="flex shrink-0 select-none items-center rounded-full bg-canvas-soft-2 p-0.5"
    >
      {OPTIONS.map((option) => (
        <label key={option.value} className="relative cursor-pointer">
          <input
            type="radio"
            name={name}
            value={option.value}
            checked={choice === option.value}
            onChange={() => saveChoice(option.value)}
            className="peer sr-only"
          />
          <span className="sr-only">{option.label}</span>
          <span
            aria-hidden="true"
            title={option.label}
            className="flex h-9 w-10 items-center justify-center rounded-full text-body transition-[background-color,color,box-shadow] duration-150 ease-out active:scale-95 peer-checked:bg-canvas peer-checked:text-ink peer-checked:shadow-card peer-focus-visible:outline-2 peer-focus-visible:outline-offset-1 peer-focus-visible:outline-link dark:peer-checked:bg-hairline-strong"
          >
            <svg
              viewBox="0 0 16 16"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="size-4"
            >
              {option.icon}
            </svg>
          </span>
        </label>
      ))}
    </div>
  );
}
