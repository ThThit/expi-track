import { Suspense } from "react";
import { AccountMenuPopover } from "@/app/_components/account-menu-popover";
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
  return <AccountMenuPopover name={session.user.name} email={session.user.email} />;
}
