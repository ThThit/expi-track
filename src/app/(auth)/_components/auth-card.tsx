import type { ReactNode } from "react";
import { GoogleButton } from "@/app/(auth)/_components/google-button";
import { AppIconTile } from "@/app/_components/logo";

type AuthCardProps = {
  eyebrow: string;
  title: string;
  description: string;
  /** Shown under the card, such as the link to the other page. */
  footer: ReactNode;
  /** Optional extra content inside the card, under the button. */
  children?: ReactNode;
};

export function AuthCard({ eyebrow, title, description, footer, children }: AuthCardProps) {
  return (
    <div className="w-full max-w-sm">
      <section
        aria-labelledby="auth-title"
        className="enter rounded-[28px] bg-canvas p-6 shadow-float sm:p-8"
      >
        <AppIconTile className="mb-5 size-12" />
        <p className="font-mono text-xs uppercase text-body">{eyebrow}</p>
        <h1
          id="auth-title"
          className="mt-3 text-[28px] font-semibold leading-[34px] tracking-[-1.12px] text-balance"
        >
          {title}
        </h1>
        <p className="mt-3 text-base leading-6 text-body text-pretty">{description}</p>
        <div className="mt-7">
          <GoogleButton />
        </div>
        <p className="mt-3 text-center text-xs text-body">
          Google sign-in only. Expi Track never sees your password.
        </p>
        {children}
      </section>
      <p style={{ animationDelay: "80ms" }} className="enter mt-6 text-center text-sm text-body">
        {footer}
      </p>
    </div>
  );
}
