"use client";

import { useRouter } from "next/navigation";
import { useId, useState } from "react";
import { authClient } from "@/lib/auth-client";

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-link";

type AccountMenuPopoverProps = {
  name: string;
  email: string;
};

// A native popover: the browser handles open, close, Escape, tapping outside and focus return.
export function AccountMenuPopover({ name, email }: AccountMenuPopoverProps) {
  const router = useRouter();
  const menuId = useId();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const initial = (name.trim() || email).charAt(0).toUpperCase();

  async function signOut() {
    setPending(true);
    setError(null);
    const result = await authClient.signOut();
    if (result.error) {
      setError(result.error.message ?? "Couldn't sign out. Try again.");
      setPending(false);
      return;
    }
    // Back to the landing page, and re-render server parts that read the session.
    router.replace("/");
    router.refresh();
  }

  return (
    <>
      <button
        type="button"
        popoverTarget={menuId}
        aria-label={`Account: ${name || email}`}
        className={`menu-anchor press inline-flex size-11 select-none items-center justify-center rounded-full bg-canvas-soft-2 text-sm font-semibold text-ink [-webkit-touch-callout:none] hover:bg-hairline ${focusRing}`}
      >
        {initial}
      </button>
      <div
        id={menuId}
        popover="auto"
        className="menu-pop w-64 rounded-2xl bg-canvas p-2 text-ink shadow-float"
      >
        <div className="px-3 pt-2 pb-3">
          {name && <p className="truncate text-sm font-semibold">{name}</p>}
          <p className="truncate text-sm text-body">{email}</p>
        </div>
        <div className="h-px bg-hairline" />
        <button
          type="button"
          onClick={signOut}
          disabled={pending}
          aria-busy={pending}
          className={`press mt-1 flex h-11 w-full select-none items-center rounded-xl px-3 text-left text-sm font-medium text-[var(--bad-fg)] hover:bg-canvas-soft-2 disabled:opacity-60 ${focusRing}`}
        >
          {pending ? "Signing out…" : "Sign out"}
        </button>
        {error && (
          <p role="alert" className="px-3 pt-1 pb-2 text-xs text-[var(--bad-fg)]">
            {error}
          </p>
        )}
      </div>
    </>
  );
}
