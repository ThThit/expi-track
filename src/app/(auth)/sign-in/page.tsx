import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AuthCard } from "@/app/(auth)/_components/auth-card";
import { SignInError } from "@/app/(auth)/_components/sign-in-error";

export const metadata: Metadata = {
  title: "Sign in · Expi Track",
};

export default function SignInPage({ searchParams }: PageProps<"/sign-in">) {
  return (
    <AuthCard
      eyebrow="Welcome back"
      title="Sign in to Expi Track"
      description="Use the Google account you signed up with. Your expenses and monthly totals are where you left them."
      footer={
        <>
          {/* Accounts are only for allowed emails, so visitors are pointed at the demo instead. */}
          New here? Sign-ups are closed, but you can{" "}
          <Link
            href="/demo"
            className="font-medium text-ink underline-offset-4 hover:underline active:opacity-60"
          >
            look around the demo
          </Link>
          .
        </>
      }
    >
      {/* Only the message reads the URL, so the rest of the page stays static. */}
      <Suspense fallback={null}>
        <SignInError searchParams={searchParams} />
      </Suspense>
    </AuthCard>
  );
}
