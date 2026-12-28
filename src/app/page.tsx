import Link from "next/link";
import { DotField } from "@/app/_components/dot-field";
import { ThemeToggle } from "@/app/_components/theme-toggle";

// Routes built later: /sign-in in phase 1 step 3, /demo in phase 3.
const SIGN_IN_HREF = "/sign-in";
const DEMO_HREF = "/demo";

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-link";
const control = "select-none [-webkit-touch-callout:none]";
const pillPrimary = `${control} inline-flex items-center justify-center rounded-full bg-ink font-medium text-on-ink press hover:bg-ink-hover ${focusRing}`;
const pillSecondary = `${control} inline-flex items-center justify-center rounded-full bg-canvas font-medium text-ink shadow-card press hover:bg-canvas-soft-2 ${focusRing}`;
const container =
  "mx-auto w-full max-w-[1200px] pl-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))] sm:pl-[max(1.5rem,env(safe-area-inset-left))] sm:pr-[max(1.5rem,env(safe-area-inset-right))]";
const eyebrow = "font-mono text-xs uppercase text-body";

const baht = new Intl.NumberFormat("th-TH", { style: "currency", currency: "THB" });

// The chat preview is an illustration with a made-up slip. Format it the way the app will:
// baht with Intl, and the time in Asia/Bangkok.
const sampleSlip = {
  amount: baht.format(50),
  monthTotal: baht.format(1250),
  paidAt: new Intl.DateTimeFormat("en-GB", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Bangkok",
  }).format(new Date("2026-12-27T05:41:00Z")),
  note: "ข้าวมันไก่",
};

const steps = [
  {
    number: "01",
    title: "Send the slip",
    body: "Share a payment slip from your Thai bank app in Claude chat. Claude reads the amount, the time and the note.",
  },
  {
    number: "02",
    title: "Check and confirm",
    body: "Claude shows what it read and the category it picked from your note. If the note is unclear, it asks. Nothing is saved until you say yes.",
  },
  {
    number: "03",
    title: "See where it goes",
    body: "Open Expi Track on your phone or computer for monthly totals, spending by category and charts.",
  },
] as const;

const promises = [
  {
    title: "Your OK comes first",
    body: "Claude asks before it saves, changes or deletes an expense.",
  },
  {
    title: "No slip images kept",
    body: "Only the amount, time, note and category are saved. The picture stays in your chat.",
  },
  {
    title: "No account details",
    body: "Account names and numbers on a slip are never stored.",
  },
  {
    title: "Exact to the satang",
    body: "Amounts are stored as whole satang, so totals never drift. The same slip can't be saved twice.",
  },
] as const;

export default function Home() {
  return (
    <>
      <a
        href="#main"
        className={`sr-only rounded-full bg-ink px-4 py-2 text-sm text-on-ink focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 ${focusRing}`}
      >
        Skip to content
      </a>
      <SiteHeader />
      <main id="main" className="flex-1">
        <Hero />
        <HowItWorks />
        <Promises />
        <FinalCall />
      </main>
      <SiteFooter />
    </>
  );
}

function ArrowIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="cta-arrow ml-2 size-4"
    >
      <path d="M3 8h10M9 4l4 4-4 4" />
    </svg>
  );
}

function Wordmark() {
  return (
    <Link
      href="/"
      translate="no"
      className={`${control} rounded-sm text-base font-semibold tracking-[-0.6px] text-ink transition-[color,opacity] hover:text-body active:opacity-60 ${focusRing}`}
    >
      Expi Track
    </Link>
  );
}

function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-hairline bg-canvas/75 pt-[env(safe-area-inset-top)] backdrop-blur-xl backdrop-saturate-150">
      <div className={`${container} flex h-16 items-center justify-between gap-4`}>
        <Wordmark />
        <nav aria-label="Main" className="flex items-center gap-1 sm:gap-2">
          <a
            href="#how-it-works"
            className={`${control} hidden rounded-full px-3 py-2 text-sm text-body transition-[color,opacity] hover:text-ink active:opacity-60 sm:inline-flex ${focusRing}`}
          >
            How it works
          </a>
          <a
            href="#privacy"
            className={`${control} hidden rounded-full px-3 py-2 text-sm text-body transition-[color,opacity] hover:text-ink active:opacity-60 sm:inline-flex ${focusRing}`}
          >
            Privacy
          </a>
          <ThemeToggle />
          <Link href={SIGN_IN_HREF} className={`${pillPrimary} h-11 px-4 text-sm sm:h-10`}>
            Sign in
          </Link>
        </nav>
      </div>
    </header>
  );
}

function MeshGradient() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[560px] overflow-hidden"
    >
      <div
        className="absolute left-1/2 top-[-120px] h-[520px] w-[1100px] -translate-x-1/2 opacity-40 blur-3xl dark:opacity-25"
        style={{
          background:
            "radial-gradient(closest-side at 20% 55%, #007cf0, transparent), radial-gradient(closest-side at 38% 40%, #00dfd8, transparent), radial-gradient(closest-side at 58% 50%, #7928ca, transparent), radial-gradient(closest-side at 72% 38%, #ff0080, transparent), radial-gradient(closest-side at 86% 58%, #f9cb28, transparent)",
        }}
      />
      <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-b from-transparent to-canvas-soft" />
    </div>
  );
}

function Hero() {
  return (
    <section aria-labelledby="hero-title" className="relative isolate">
      <MeshGradient />
      <DotField />
      <div className={`${container} flex flex-col items-center pt-20 pb-28 text-center sm:pt-28`}>
        <p className={`${eyebrow} enter`}>For Thai bank slips</p>
        <h1
          id="hero-title"
          style={{ animationDelay: "60ms" }}
          className="enter mt-4 max-w-3xl text-[36px] font-semibold leading-[40px] tracking-[-1.6px] text-balance sm:text-[48px] sm:leading-[52px] sm:tracking-[-2.4px]"
        >
          Send a slip to Claude. Your spending adds itself up.
        </h1>
        <p style={{ animationDelay: "110ms" }} className="enter mt-5 max-w-xl text-lg leading-7 text-body text-pretty">
          Share a bank payment slip in Claude chat. Claude reads it, picks a category,
          checks the details with you and saves it. Your monthly totals are ready on
          your phone and computer.
        </p>
        <div
          style={{ animationDelay: "150ms" }}
          className="enter mt-8 flex w-full flex-col items-center gap-3 sm:w-auto sm:flex-row"
        >
          <Link href={SIGN_IN_HREF} className={`${pillPrimary} h-12 w-full px-6 text-base sm:w-auto`}>
            Sign in with Google
            <ArrowIcon />
          </Link>
          {/* The low-commitment action gets the invitation: it pings twice, then rests. */}
          <Link
            href={DEMO_HREF}
            className={`${pillSecondary} cta-invite h-12 w-full px-6 text-base sm:w-auto`}
          >
            Try the demo
            <ArrowIcon />
          </Link>
        </div>
        <p style={{ animationDelay: "180ms" }} className="enter mt-4 text-xs text-body">
          The demo uses made-up data only.
        </p>
        <ChatPreview />
      </div>
    </section>
  );
}

function CheckIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="size-3"
    >
      <path d="M3.5 8.5 6.5 11.5 12.5 4.5" />
    </svg>
  );
}

// An island-shaped pill that expands into a live activity once Claude says "Saved".
// It repeats the chat text, so screen readers skip it.
function SavedIsland() {
  return (
    <div aria-hidden="true" className="relative mx-auto h-[30px] w-full max-w-[232px]">
      <div className="island-shape absolute inset-0 flex items-center justify-between rounded-full bg-black px-3.5 text-[12px] font-medium text-white">
        <span className="island-content flex items-center gap-1.5">
          <CheckIcon />
          Saved to Food
        </span>
        <span className="island-content tabular-nums text-white/70">{sampleSlip.monthTotal}</span>
      </div>
    </div>
  );
}

function ChatPreview() {
  const claudeBubble =
    "enter max-w-[85%] rounded-[20px] rounded-bl-md bg-canvas-soft-2 px-4 py-3 text-[15px] leading-[22px]";
  return (
    <figure style={{ animationDelay: "220ms" }} className="enter mt-16 w-full max-w-md text-left">
      <div className="overflow-hidden rounded-[32px] bg-canvas shadow-float">
        <div className="px-4 pt-3">
          <SavedIsland />
        </div>
        <div className="grid grid-cols-[1fr_auto_1fr] items-center border-b border-hairline px-4 pt-2 pb-3">
          <span />
          <span className="text-[15px] font-semibold tracking-[-0.3px]">Claude</span>
          <span className="justify-self-end rounded-full bg-canvas-soft-2 px-2 py-0.5 font-mono text-[11px] text-body">
            Example
          </span>
        </div>
        <ol className="flex flex-col gap-2.5 px-4 pt-4 pb-5">
          <li style={{ animationDelay: "500ms" }} className="enter flex justify-end">
            <div className="w-56 rounded-[20px] rounded-br-md bg-canvas-soft-2 p-4">
              <p className="font-mono text-xs uppercase text-body">Payment slip</p>
              <p className="mt-2 text-2xl font-semibold tracking-[-0.96px] tabular-nums">
                {sampleSlip.amount}
              </p>
              <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm">
                <dt className="text-body">Date</dt>
                <dd className="tabular-nums">{sampleSlip.paidAt}</dd>
                <dt className="text-body">Note</dt>
                <dd lang="th">{sampleSlip.note}</dd>
              </dl>
            </div>
          </li>
          <li style={{ animationDelay: "800ms" }} className={claudeBubble}>
            <span className="sr-only">Claude: </span>
            I read {sampleSlip.amount}, paid {sampleSlip.paidAt}, note “
            <span lang="th">{sampleSlip.note}</span>” (chicken rice). I’ll file it under{" "}
            <strong className="font-medium">Food</strong>. Save it?
          </li>
          <li style={{ animationDelay: "1100ms" }} className="enter flex justify-end">
            <p className="rounded-[20px] rounded-br-md bg-ink px-4 py-2.5 text-[15px] leading-[22px] text-on-ink">
              <span className="sr-only">You: </span>Yes
            </p>
          </li>
          <li style={{ animationDelay: "1400ms" }} className={claudeBubble}>
            <span className="sr-only">Claude: </span>
            Saved. Food is {sampleSlip.monthTotal} so far this month.
          </li>
        </ol>
      </div>
      <figcaption className="mt-3 text-center text-xs text-body">
        A made-up slip. Real slips stay in your chat.
      </figcaption>
    </figure>
  );
}

function HowItWorks() {
  return (
    <section
      id="how-it-works"
      aria-labelledby="how-title"
      className="scroll-mt-16 border-t border-hairline bg-canvas-soft py-16 sm:bg-canvas sm:py-24"
    >
      <div className={container}>
        <p className={eyebrow}>How it works</p>
        <h2
          id="how-title"
          className="mt-3 max-w-2xl text-[32px] font-semibold leading-10 tracking-[-1.28px] text-balance"
        >
          Three steps, and no typing amounts.
        </h2>
        <ol className="mt-10 divide-y divide-hairline overflow-hidden rounded-[20px] bg-canvas shadow-card sm:grid sm:grid-cols-2 sm:gap-4 sm:divide-y-0 sm:overflow-visible sm:rounded-none sm:bg-transparent sm:shadow-none lg:grid-cols-3">
          {steps.map((step) => (
            <li
              key={step.number}
              className="flex gap-4 p-5 sm:block sm:rounded-lg sm:bg-canvas sm:p-6 sm:shadow-card"
            >
              <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-[9px] bg-ink font-mono text-xs text-on-ink sm:size-auto sm:rounded-none sm:bg-transparent sm:text-body">
                {step.number}
              </span>
              <div className="min-w-0">
                <h3 className="text-xl font-semibold leading-7 tracking-[-0.6px] sm:mt-4">
                  {step.title}
                </h3>
                <p className="mt-2 text-base leading-6 text-body">{step.body}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

function Promises() {
  return (
    <section
      id="privacy"
      aria-labelledby="privacy-title"
      className="scroll-mt-16 bg-band py-16 text-on-band sm:py-24 dark:border-y dark:border-hairline"
    >
      <div className={container}>
        <p className="font-mono text-xs uppercase text-band-body">Privacy</p>
        <h2
          id="privacy-title"
          className="mt-3 max-w-2xl text-[32px] font-semibold leading-10 tracking-[-1.28px] text-balance"
        >
          You stay in control of every baht.
        </h2>
        <ul className="mt-10 grid gap-px overflow-hidden rounded-lg bg-white/10 sm:grid-cols-2">
          {promises.map((promise) => (
            <li key={promise.title} className="bg-band p-6">
              <h3 className="text-xl font-semibold leading-7 tracking-[-0.6px]">
                {promise.title}
              </h3>
              <p className="mt-2 text-base leading-6 text-band-body">{promise.body}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function FinalCall() {
  return (
    <section aria-labelledby="final-title" className="py-16 sm:py-24">
      <div className={`${container} flex flex-col items-center text-center`}>
        <h2
          id="final-title"
          className="max-w-xl text-[32px] font-semibold leading-10 tracking-[-1.28px] text-balance"
        >
          Try it with made-up slips first.
        </h2>
        <p className="mt-4 max-w-md text-lg leading-7 text-body">
          The demo is filled with sample expenses and never touches a real account.
        </p>
        <div className="mt-8 flex w-full flex-col items-center gap-3 sm:w-auto sm:flex-row">
          <Link href={DEMO_HREF} className={`${pillPrimary} h-12 w-full px-6 text-base sm:w-auto`}>
            Try the demo
            <ArrowIcon />
          </Link>
          <Link href={SIGN_IN_HREF} className={`${pillSecondary} h-12 w-full px-6 text-base sm:w-auto`}>
            Sign in with Google
            <ArrowIcon />
          </Link>
        </div>
      </div>
    </section>
  );
}

function SiteFooter() {
  return (
    <footer className="border-t border-hairline bg-canvas">
      <div
        className={`${container} flex flex-col gap-3 pt-10 pb-[calc(2.5rem+env(safe-area-inset-bottom))] text-sm text-body sm:flex-row sm:items-center sm:justify-between`}
      >
        <Wordmark />
        <p>A portfolio project. Built with Next.js, PostgreSQL and Claude.</p>
      </div>
    </footer>
  );
}
