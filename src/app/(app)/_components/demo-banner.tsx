import { Suspense } from "react";
import { ResetDemoButton } from "@/app/_components/demo-controls";
import { isDemoUser } from "@/lib/demo";
import { getSession } from "@/lib/session";

// A slim strip under the header, only for demo visitors, so nobody mistakes the sample
// expenses for real ones. Real users see nothing.
export function DemoBanner() {
  return (
    <Suspense fallback={null}>
      <DemoBannerForSession />
    </Suspense>
  );
}

async function DemoBannerForSession() {
  const session = await getSession();
  if (!session || !isDemoUser(session.user)) return null;
  return (
    <div className="border-b border-hairline bg-canvas">
      <div className="mx-auto flex min-h-11 w-full max-w-5xl items-center justify-between gap-3 py-1.5 pl-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))]">
        <p className="min-w-0 text-[13px] leading-[18px] text-body">
          <span className="font-semibold text-ink">Demo</span> · made-up data, only you can see it
        </p>
        <ResetDemoButton className="inline-flex h-9 shrink-0 items-center rounded-full bg-canvas-soft-2 px-3.5 text-sm font-medium text-ink hover:bg-hairline" />
      </div>
    </div>
  );
}
