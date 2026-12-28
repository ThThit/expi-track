import Link from "next/link";

type SignInErrorProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

// better-auth sends a failed Google sign-in back here with ?error=<code>.
// Only codes we know get their own words. The raw value is never shown, so a crafted
// link can't put its own text on this page.
const REFUSED = new Set(["unable_to_create_user", "signup_disabled"]);
const CANCELLED = new Set(["access_denied"]);

export async function SignInError({ searchParams }: SignInErrorProps) {
  const { error } = await searchParams;
  const code = typeof error === "string" ? error : undefined;
  if (!code) return null;

  return (
    <div
      role="alert"
      className="mt-5 rounded-2xl bg-[var(--bad-bg)] px-4 py-3 text-sm leading-5 text-[var(--bad-fg)]"
    >
      {REFUSED.has(code) ? (
        <>
          <p className="font-semibold">This Google account can’t sign up.</p>
          <p className="mt-1">
            Expi Track is a personal app, so new accounts are closed. You can still{" "}
            <Link href="/demo" className="font-medium underline underline-offset-4">
              look around the demo
            </Link>
            .
          </p>
        </>
      ) : CANCELLED.has(code) ? (
        <p>Google sign-in was cancelled. Try again when you’re ready.</p>
      ) : (
        <p>Sign-in didn’t finish. Try again.</p>
      )}
    </div>
  );
}
