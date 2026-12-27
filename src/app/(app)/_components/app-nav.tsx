"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

type Tab = { href: string; label: string; icon: ReactNode; activeIcon: ReactNode };

const tabs: Tab[] = [
  {
    href: "/home",
    label: "Home",
    icon: <path d="M4 10.5 12 4l8 6.5V19a1 1 0 0 1-1 1h-4.5v-5.5h-5V20H5a1 1 0 0 1-1-1Z" />,
    activeIcon: (
      <path
        fill="currentColor"
        d="M4 10.5 12 4l8 6.5V19a1 1 0 0 1-1 1h-4.5v-5.5h-5V20H5a1 1 0 0 1-1-1Z"
      />
    ),
  },
  {
    href: "/expenses",
    label: "Expenses",
    icon: (
      <>
        <rect x="4" y="3.5" width="16" height="17" rx="3" />
        <path d="M8 9h8M8 12.5h8M8 16h5" />
      </>
    ),
    activeIcon: (
      <>
        <rect x="4" y="3.5" width="16" height="17" rx="3" fill="currentColor" />
        <path d="M8 9h8M8 12.5h8M8 16h5" style={{ stroke: "var(--canvas)" }} />
      </>
    ),
  },
];

function useActiveHref() {
  const pathname = usePathname();
  return tabs.find((tab) => pathname === tab.href || pathname.startsWith(`${tab.href}/`))?.href;
}

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-link";

/**
 * Phones: the iOS 26 floating tab bar, a frosted glass pill above the home indicator.
 * Hidden from lg up, where the top bar carries the same links.
 */
export function TabBar() {
  const active = useActiveHref();
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-40 flex justify-center px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] lg:hidden">
      <nav
        aria-label="Main"
        className="pointer-events-auto flex gap-1 rounded-full bg-canvas/70 p-1 shadow-float ring-1 ring-black/5 backdrop-blur-xl dark:ring-white/10 backdrop-saturate-150"
      >
        {tabs.map((tab) => {
          const isActive = tab.href === active;
          return (
            <Link
              key={tab.href}
              href={tab.href}
              aria-current={isActive ? "page" : undefined}
              className={`press flex min-w-[96px] select-none flex-col items-center gap-0.5 rounded-full px-5 pt-1.5 pb-1 text-[10px] font-medium [-webkit-touch-callout:none] ${focusRing} ${
                isActive ? "bg-ink/[0.07] text-ink" : "text-mute"
              }`}
            >
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="size-6"
              >
                {isActive ? tab.activeIcon : tab.icon}
              </svg>
              {tab.label}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}

/** Computers: the same links as a segmented control in the top bar. */
export function HeaderNav() {
  const active = useActiveHref();
  return (
    <nav aria-label="Main" className="hidden rounded-full bg-canvas-soft-2 p-1 lg:flex">
      {tabs.map((tab) => {
        const isActive = tab.href === active;
        return (
          <Link
            key={tab.href}
            href={tab.href}
            aria-current={isActive ? "page" : undefined}
            className={`rounded-full px-4 py-1.5 text-sm font-medium transition-colors ${focusRing} ${
              isActive ? "bg-canvas text-ink shadow-card" : "text-body hover:text-ink"
            }`}
          >
            {tab.label}
          </Link>
        );
      })}
    </nav>
  );
}
