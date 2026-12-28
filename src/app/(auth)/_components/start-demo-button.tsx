"use client";

import { useFormStatus } from "react-dom";
import { startDemo } from "@/features/demo/demo-actions";

// A plain form posting a server action: it works before JavaScript loads, and the
// button shows progress while the demo is being made (a second or two).
export function StartDemoButton() {
  return (
    <form action={startDemo}>
      <SubmitButton />
    </form>
  );
}

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      aria-busy={pending}
      className="press inline-flex h-12 w-full select-none items-center justify-center gap-2 rounded-full bg-ink text-base font-medium text-on-ink [-webkit-touch-callout:none] hover:bg-ink-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-link disabled:opacity-60"
    >
      {pending ? "Filling your demo…" : "Start the demo"}
    </button>
  );
}
