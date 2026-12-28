import { Suspense } from "react";
import { AccountMenuPopover } from "@/app/_components/account-menu-popover";
import { DemoMenuPopover } from "@/app/_components/demo-menu-popover";
import { DEMO_LIFETIME_HOURS } from "@/features/demo/demo-account";
import { isDemoUser } from "@/lib/demo";
import { getSession } from "@/lib/session";

// The signed-in user's menu (name, email, sign out). Renders nothing when signed out.
// Only the browser gets the name and email; the session token stays in its cookie.
export function AccountMenu() {
  return (
    <Suspense fallback={null}>
      <AccountMenuForSession />
    </Suspense>
  );
}

async function AccountMenuForSession() {
  const session = await getSession();
  if (!session) return null;
  // A demo visitor has no real name or email; their menu resets or leaves the demo.
  if (isDemoUser(session.user)) return <DemoMenuPopover lifetimeHours={DEMO_LIFETIME_HOURS} />;
  return <AccountMenuPopover name={session.user.name} email={session.user.email} />;
}
