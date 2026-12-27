import type { Metadata } from "next";
import Link from "next/link";
import { AuthCard } from "@/app/(auth)/_components/auth-card";

export const metadata: Metadata = {
  title: "Sign in · Expi Track",
};

export default function SignInPage() {
  return (
    <AuthCard
      eyebrow="Welcome back"
      title="Sign in to Expi Track"
      description="Use the Google account you signed up with. Your expenses and monthly totals are where you left them."
      footer={
        <>
          New here?{" "}
          <Link
            href="/sign-up"
            className="font-medium text-ink underline-offset-4 hover:underline active:opacity-60"
          >
            Create an account
          </Link>
        </>
      }
    />
  );
}
