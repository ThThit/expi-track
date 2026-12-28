"use server";

import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import {
  deleteDemoAccount,
  deleteExpiredDemos,
  fillDemoAccount,
  reserveDemoStart,
} from "@/features/demo/demo-account";
import { auth } from "@/lib/auth";
import { isDemoUser } from "@/lib/demo";
import { getSession } from "@/lib/session";

// Demo mode's three actions. They take no input: the user always comes from the session.

/**
 * Starts a demo: a new anonymous user of the visitor's own, filled with made-up expenses,
 * then the app. Someone already signed in (a real user or a demo) just goes to the app.
 */
export async function startDemo(): Promise<void> {
  if (await getSession()) redirect("/home");

  // Old demos are cleaned up here instead of on a timer: no scheduler to run or pay for.
  await deleteExpiredDemos();
  if (!(await reserveDemoStart())) redirect("/demo?error=busy");

  let userId: string | null = null;
  try {
    // Creates the user and session, and sets the session cookie (nextCookies in lib/auth.ts).
    const result = await auth.api.signInAnonymous({ headers: await headers() });
    userId = result?.user.id ?? null;
    if (!userId) throw new Error("No demo user was made.");
    await fillDemoAccount(userId);
  } catch {
    // Half a demo is worse than none: remove the user so a retry starts clean.
    if (userId) await deleteDemoAccount(userId).catch(() => {});
    redirect("/demo?error=failed");
  }
  redirect("/home");
}

/** Puts the made-up expenses back the way they started. Demo users only. */
export async function resetDemo(): Promise<void> {
  const session = await getSession();
  if (!session) redirect("/sign-in");
  if (!isDemoUser(session.user)) redirect("/home");

  try {
    // A second press within a few seconds is ignored ("too-soon"): nothing changes.
    await fillDemoAccount(session.user.id, { reset: true });
  } catch {
    // The fill runs in one transaction, so a failure leaves the demo as it was.
  }
  revalidatePath("/home");
  revalidatePath("/expenses");
  redirect("/home");
}

/** Ends the demo: signs out and deletes the demo user and everything they added. */
export async function leaveDemo(): Promise<void> {
  const session = await getSession();
  if (!session) redirect("/");
  if (!isDemoUser(session.user)) redirect("/home");

  // Sign out first, while the session still exists, so its cookie is cleared too.
  await auth.api.signOut({ headers: await headers() });
  await deleteDemoAccount(session.user.id);
  redirect("/");
}
