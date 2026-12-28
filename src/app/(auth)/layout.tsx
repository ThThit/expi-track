import Link from "next/link";
import type { ReactNode } from "react";
import { ThemeToggle } from "@/app/_components/theme-toggle";

// Sign-in and sign-up share this frame. The (auth) group keeps the URLs as /sign-in and /sign-up.
export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="relative isolate flex flex-1 flex-col bg-canvas-soft min-h-svh">
      {/* A faint wash of the landing page's mesh, so the two pages feel related. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[420px] opacity-25 blur-3xl dark:opacity-15"
        style={{
          background:
            "radial-gradient(closest-side at 30% 40%, #00dfd8, transparent), radial-gradient(closest-side at 70% 35%, #7928ca, transparent)",
        }}
      />
      <header className="pt-[env(safe-area-inset-top)]">
        <div className="mx-auto flex h-14 w-full max-w-md items-center justify-between pl-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))]">
          <Link
            href="/"
            translate="no"
            className="-ml-2 inline-flex h-11 select-none items-center gap-1 rounded-full px-2 text-base font-semibold tracking-[-0.6px] text-ink transition-opacity [-webkit-touch-callout:none] active:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-link"
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 16 16"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.75"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="size-4"
            >
              <path d="M10 3 5 8l5 5" />
            </svg>
            Expi Track
          </Link>
          <ThemeToggle />
        </div>
      </header>
      <main
        id="main"
        className="flex flex-1 flex-col items-center justify-center px-4 pt-6 pb-[calc(2.5rem+env(safe-area-inset-bottom))]"
      >
        {children}
      </main>
    </div>
  );
}
