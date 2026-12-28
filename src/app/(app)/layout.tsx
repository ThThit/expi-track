import Link from "next/link";
import { type ReactNode, Suspense } from "react";
import { AddExpenseButton } from "@/app/(app)/_components/add-expense";
import { AddExpenseLoader } from "@/app/(app)/_components/add-expense-loader";
import { HeaderNav, TabBar } from "@/app/(app)/_components/app-nav";
import { DemoBanner } from "@/app/(app)/_components/demo-banner";
import { AccountMenu } from "@/app/_components/account-menu";
import { ThemeToggle } from "@/app/_components/theme-toggle";

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-link";

// The signed-in app's frame. proxy.ts sends signed-out visitors to /sign-in.
export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-svh flex-1 flex-col bg-canvas-soft">
      <header className="sticky top-0 z-40 border-b border-hairline bg-canvas-soft/80 pt-[env(safe-area-inset-top)] backdrop-blur-xl backdrop-saturate-150">
        <div className="mx-auto flex h-14 w-full max-w-5xl items-center justify-between gap-4 pl-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))]">
          <Link
            href="/"
            translate="no"
            className={`select-none rounded-sm text-base font-semibold tracking-[-0.6px] text-ink transition-opacity [-webkit-touch-callout:none] active:opacity-60 ${focusRing}`}
          >
            Expi Track
          </Link>
          <HeaderNav />
          <div className="flex items-center gap-2">
            <ThemeToggle />
            {/* Computers only: phones get it in the bottom bar. */}
            <AddExpenseButton className="press hidden size-11 lg:inline-flex select-none items-center justify-center rounded-full bg-ink text-on-ink hover:bg-ink-hover">
              <svg
                aria-hidden="true"
                viewBox="0 0 16 16"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.75"
                strokeLinecap="round"
                className="size-4"
              >
                <path d="M8 3v10M3 8h10" />
              </svg>
            </AddExpenseButton>
            <AccountMenu />
          </div>
        </div>
      </header>
      <DemoBanner />
      {children}
      <TabBar />
      {/* One add sheet for the whole app; both + buttons open it. */}
      <Suspense fallback={null}>
        <AddExpenseLoader />
      </Suspense>
    </div>
  );
}
