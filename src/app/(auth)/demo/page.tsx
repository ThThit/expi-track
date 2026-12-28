import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { StartDemoButton } from "@/app/(auth)/_components/start-demo-button";
import { DEMO_LIFETIME_HOURS } from "@/features/demo/demo-account";

export const metadata: Metadata = {
  title: "Demo · Expi Track",
};

const points = [
  "About four months of made-up expenses to look through.",
  "Add, edit and delete anything. Reset puts it back.",
  `Private to you, and deleted after ${DEMO_LIFETIME_HOURS} hours.`,
  "Slip reading is off: the demo never calls Claude.",
];

// Starting a demo is a button, not a link: a link could be prefetched, and each start
// makes a new demo account.
export default function DemoPage({ searchParams }: PageProps<"/demo">) {
  return (
    <div className="w-full max-w-sm">
      <section
        aria-labelledby="demo-title"
        className="enter rounded-[28px] bg-canvas p-6 shadow-float sm:p-8"
      >
        <p className="font-mono text-xs uppercase text-body">Demo</p>
        <h1
          id="demo-title"
          className="mt-3 text-[28px] font-semibold leading-[34px] tracking-[-1.12px] text-balance"
        >
          Look around Expi Track
        </h1>
        <ul className="mt-4 flex flex-col gap-2.5 text-[15px] leading-5 text-body">
          {points.map((point) => (
            <li key={point} className="flex gap-2.5">
              <svg
                aria-hidden="true"
                viewBox="0 0 16 16"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.75"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="mt-0.5 size-4 shrink-0 text-ink"
              >
                <path d="m3.5 8.5 3 3 6-7" />
              </svg>
              {point}
            </li>
          ))}
        </ul>
        <div className="mt-7">
          <StartDemoButton />
        </div>
        {/* Only the message reads the URL, so the rest of the page stays static. */}
        <Suspense fallback={null}>
          <DemoError searchParams={searchParams} />
        </Suspense>
      </section>
      <p style={{ animationDelay: "80ms" }} className="enter mt-6 text-center text-sm text-body">
        This is your app?{" "}
        <Link
          href="/sign-in"
          className="font-medium text-ink underline-offset-4 hover:underline active:opacity-60"
        >
          Sign in with Google
        </Link>
      </p>
    </div>
  );
}

// startDemo sends a failed start back here with ?error=busy or ?error=failed. Only those two
// codes get words; the raw value is never shown.
async function DemoError({ searchParams }: { searchParams: PageProps<"/demo">["searchParams"] }) {
  const { error } = await searchParams;
  if (error !== "busy" && error !== "failed") return null;
  return (
    <p
      role="alert"
      className="mt-5 rounded-2xl bg-[var(--bad-bg)] px-4 py-3 text-sm leading-5 text-[var(--bad-fg)]"
    >
      {error === "busy"
        ? "Lots of people are trying the demo right now. Try again in a few minutes."
        : "The demo didn’t start. Try again."}
    </p>
  );
}
