import type { ReactNode } from "react";

/**
 * Page width, safe-area sides, and room at the bottom for the phone tab bar
 * (about 64px tall plus the home indicator). From lg up there is no tab bar.
 */
export function PageShell({ children }: { children: ReactNode }) {
  return (
    <main
      id="main"
      className="mx-auto w-full max-w-5xl flex-1 pl-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))] pb-[calc(6.5rem+env(safe-area-inset-bottom))] lg:pb-12"
    >
      {children}
    </main>
  );
}

/** iOS large title (34px, set tight) with a mono line above it. */
export function LargeTitle({ eyebrow, title, actions }: { eyebrow: ReactNode; title: ReactNode; actions?: ReactNode }) {
  return (
    <div className="flex items-end justify-between gap-4 pt-5 pb-4">
      <div>
        <p className="font-mono text-xs uppercase text-body">{eyebrow}</p>
        <h1 className="mt-1 text-[34px] font-semibold leading-[41px] tracking-[-1.2px]">{title}</h1>
      </div>
      {actions}
    </div>
  );
}
