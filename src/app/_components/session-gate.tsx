import { Suspense, type ReactNode } from "react";
import { getSession } from "@/lib/session";

// SignedOutOnly and SignedInOnly show their children to one kind of visitor.
// The session check is the only dynamic part: the rest of the page stays static.
export function SignedOutOnly({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={null}>
      <SessionGate show="signed-out">{children}</SessionGate>
    </Suspense>
  );
}

export function SignedInOnly({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={null}>
      <SessionGate show="signed-in">{children}</SessionGate>
    </Suspense>
  );
}

async function SessionGate({
  show,
  children,
}: {
  show: "signed-in" | "signed-out";
  children: ReactNode;
}) {
  const signedIn = (await getSession()) !== null;
  return signedIn === (show === "signed-in") ? children : null;
}
