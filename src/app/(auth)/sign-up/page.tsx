import type { Metadata } from "next";
import Link from "next/link";
import { AuthCard } from "@/app/(auth)/_components/auth-card";

export const metadata: Metadata = {
  title: "Create an account · Expi Track",
};

const promises = [
  "Claude asks before it saves anything",
  "Slip images are never stored",
  "No account names or numbers kept",
] as const;

export default function SignUpPage() {
  return (
    <AuthCard
      eyebrow="Get started"
      title="Create your account"
      description="One tap with Google, no password to make. Then connect Claude and send your first slip."
      footer={
        <>
          Already have an account?{" "}
          <Link
            href="/sign-in"
            className="font-medium text-ink underline-offset-4 hover:underline active:opacity-60"
          >
            Sign in
          </Link>
        </>
      }
    >
      {/* An iOS-style grouped list of what the app promises. */}
      <ul className="mt-6 divide-y divide-hairline overflow-hidden rounded-2xl bg-canvas-soft text-sm dark:bg-canvas-soft-2">
        {promises.map((promise) => (
          <li key={promise} className="flex items-center gap-3 px-4 py-3">
            <span
              aria-hidden="true"
              className="inline-flex size-5 shrink-0 items-center justify-center rounded-full bg-ink text-on-ink"
            >
              <svg
                viewBox="0 0 16 16"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="size-3"
              >
                <path d="M3.5 8.5 6.5 11.5 12.5 4.5" />
              </svg>
            </span>
            {promise}
          </li>
        ))}
      </ul>
    </AuthCard>
  );
}
