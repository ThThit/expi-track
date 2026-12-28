"use client";

import { useFormStatus } from "react-dom";
import { leaveDemo, resetDemo } from "@/features/demo/demo-actions";

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-link";

// Plain forms posting server actions: they work before JavaScript loads, and the button
// shows progress while the server works. The actions read the user from the session.

/** Puts the sample expenses back the way they started. */
export function ResetDemoButton({ className }: { className: string }) {
  return (
    <form action={resetDemo}>
      <Submit idle="Reset" busy="Resetting…" className={className} />
    </form>
  );
}

/** Signs out and deletes the demo. */
export function LeaveDemoButton({ className }: { className: string }) {
  return (
    <form action={leaveDemo}>
      <Submit idle="Leave demo" busy="Leaving…" className={className} />
    </form>
  );
}

function Submit({ idle, busy, className }: { idle: string; busy: string; className: string }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      aria-busy={pending}
      className={`press select-none [-webkit-touch-callout:none] disabled:opacity-60 ${focusRing} ${className}`}
    >
      {pending ? busy : idle}
    </button>
  );
}
