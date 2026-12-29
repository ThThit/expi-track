import Link from "next/link";
import { type ReactNode, Suspense } from "react";
import { AddExpenseButton } from "@/app/(app)/_components/add-expense";
import { AddExpenseLoader } from "@/app/(app)/_components/add-expense-loader";
import { HeaderNav, TabBar } from "@/app/(app)/_components/app-nav";
import { DemoBanner } from "@/app/(app)/_components/demo-banner";
import { AccountMenu } from "@/app/_components/account-menu";
import { LogoMark } from "@/app/_components/logo";
import { ThemeToggle } from "@/app/_components/theme-toggle";

// The signed-in app's frame. proxy.ts sends signed-out visitors to /sign-in.
export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-svh flex-1 flex-col bg-canvas-soft">
      {/* Keyboard users jump past the header to the page. Every page's PageShell is #main. */}
      <a
        href="#main"
        className="sr-only rounded-full bg-ink px-4 py-2 text-sm text-on-ink focus:not-sr-only focus:fixed focus:top-[calc(0.75rem+env(safe-area-inset-top))] focus:left-3 focus:z-50 focus-ring"
      >
        Skip to content
      </a>
      <header className="sticky top-0 z-40 border-b border-hairline bg-canvas-soft/80 pt-[env(safe-area-inset-top)] backdrop-blur-xl backdrop-saturate-150">
        <div className="mx-auto flex h-14 w-full max-w-5xl items-center justify-between gap-4 pl-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))]">
          <Link
            href="/"
            translate="no"
            className={`inline-flex select-none items-center gap-2 rounded-sm text-base font-semibold tracking-[-0.6px] text-ink transition-opacity [-webkit-touch-callout:none] active:opacity-60 focus-ring`}
          >
            <LogoMark className="h-[18px] w-auto" />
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
