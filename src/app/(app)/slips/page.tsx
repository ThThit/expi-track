import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { LargeTitle, PageShell } from "@/app/(app)/_components/page-shell";
import { SlipReview } from "@/app/(app)/slips/_components/slip-review";
import { getFormCategories } from "@/features/expenses/expense-categories";
import { isDemoUser } from "@/lib/demo";
import { getSession } from "@/lib/session";

export const metadata: Metadata = {
  title: "Read slips · Expi Track",
};

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-link";

export default function SlipsPage() {
  return (
    <PageShell>
      <LargeTitle
        eyebrow="Add from slips"
        title="Read slips"
        actions={
          <Link
            href="/home"
            className={`press mb-1 inline-flex h-11 select-none items-center rounded-full px-3 text-[17px] font-medium text-link ${focusRing}`}
          >
            Done
          </Link>
        }
      />
      {/* The session is per request, so it streams in behind this boundary. */}
      <Suspense fallback={<p className="py-10 text-center text-sm text-body">Loading…</p>}>
        <SlipsContent />
      </Suspense>
    </PageShell>
  );
}

async function SlipsContent() {
  const session = await getSession();
  if (!session) redirect("/sign-in");

  // Demo mode never calls Claude (CLAUDE.md). The read endpoint refuses too; this explains why.
  if (isDemoUser(session.user)) {
    return (
      <div className="rounded-2xl bg-canvas p-5 text-center shadow-card">
        <p className="text-[17px] font-semibold">Slip reading is off in the demo</p>
        <p className="pt-1 text-sm text-body">
          It uses a paid AI service, so only the owner&apos;s account can read slips. Add expenses by hand with the + button.
        </p>
      </div>
    );
  }

  const categories = await getFormCategories(session.user.id);
  return <SlipReview categories={categories} />;
}
