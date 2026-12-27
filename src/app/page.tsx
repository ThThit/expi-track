import Link from "next/link";
import { DotField } from "@/app/_components/dot-field";

// Routes built later: /sign-in in phase 1 step 3, /demo in phase 3.
const SIGN_IN_HREF = "/sign-in";
const DEMO_HREF = "/demo";

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-link";
const pillPrimary = `inline-flex items-center justify-center rounded-full bg-ink font-medium text-white press hover:bg-[#383838] ${focusRing}`;
const pillSecondary = `inline-flex items-center justify-center rounded-full bg-canvas font-medium text-ink shadow-card press hover:bg-canvas-soft-2 ${focusRing}`;
const container = "mx-auto w-full max-w-[1200px] px-4 sm:px-6";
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
        className={`sr-only rounded-full bg-ink px-4 py-2 text-sm text-white focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 ${focusRing}`}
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

function Wordmark() {
  return (
    <Link
      href="/"
      translate="no"
      className={`rounded-sm text-base font-semibold tracking-[-0.6px] text-ink transition-colors hover:text-body ${focusRing}`}
    >
      Expi Track
    </Link>
  );
}

function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-hairline bg-canvas/80 backdrop-blur">
      <div className={`${container} flex h-16 items-center justify-between gap-4`}>
        <Wordmark />
        <nav aria-label="Main" className="flex items-center gap-1 sm:gap-2">
          <a
            href="#how-it-works"
            className={`hidden rounded-full px-3 py-2 text-sm text-body hover:text-ink sm:inline-flex ${focusRing}`}
          >
            How it works
          </a>
          <a
            href="#privacy"
            className={`hidden rounded-full px-3 py-2 text-sm text-body hover:text-ink sm:inline-flex ${focusRing}`}
          >
            Privacy
          </a>
          <Link href={SIGN_IN_HREF} className={`${pillPrimary} h-10 px-4 text-sm`}>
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
        className="absolute left-1/2 top-[-120px] h-[520px] w-[1100px] -translate-x-1/2 opacity-40 blur-3xl"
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
      <div className={`${container} flex flex-col items-center pt-20 pb-20 text-center sm:pt-28`}>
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
          </Link>
          <Link href={DEMO_HREF} className={`${pillSecondary} h-12 w-full px-6 text-base sm:w-auto`}>
            Try the demo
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

function ChatPreview() {
  return (
    <figure style={{ animationDelay: "220ms" }} className="enter mt-16 w-full max-w-xl text-left">
      <div className="overflow-hidden rounded-xl bg-canvas shadow-float">
        <div className="flex items-center justify-between border-b border-hairline px-5 py-3">
          <span className="font-mono text-xs text-body">Claude chat</span>
          <span className="rounded-full bg-canvas-soft-2 px-2 py-0.5 font-mono text-xs text-body">
            Example
          </span>
        </div>
        <ol className="flex flex-col gap-4 p-5">
          <li style={{ animationDelay: "500ms" }} className="enter flex justify-end">
            <div className="w-56 rounded-lg bg-canvas-soft-2 p-4">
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
          <li style={{ animationDelay: "800ms" }} className="enter max-w-[85%] rounded-lg border border-hairline p-4 text-sm leading-6">
            <span className="sr-only">Claude: </span>
            I read {sampleSlip.amount}, paid {sampleSlip.paidAt}, note “
            <span lang="th">{sampleSlip.note}</span>” (chicken rice). I’ll file it under{" "}
            <strong className="font-medium">Food</strong>. Save it?
          </li>
          <li style={{ animationDelay: "1100ms" }} className="enter flex justify-end">
            <p className="rounded-full bg-ink px-4 py-2 text-sm text-white">
              <span className="sr-only">You: </span>Yes
            </p>
          </li>
          <li style={{ animationDelay: "1400ms" }} className="enter max-w-[85%] rounded-lg border border-hairline p-4 text-sm leading-6">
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
      className="scroll-mt-16 border-t border-hairline bg-canvas py-16 sm:py-24"
    >
      <div className={container}>
        <p className={eyebrow}>How it works</p>
        <h2
          id="how-title"
          className="mt-3 max-w-2xl text-[32px] font-semibold leading-10 tracking-[-1.28px] text-balance"
        >
          Three steps, and no typing amounts.
        </h2>
        <ol className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {steps.map((step) => (
            <li key={step.number} className="rounded-lg bg-canvas p-6 shadow-card">
              <span className="font-mono text-xs text-body">{step.number}</span>
              <h3 className="mt-4 text-xl font-semibold leading-7 tracking-[-0.6px]">
                {step.title}
              </h3>
              <p className="mt-2 text-base leading-6 text-body">{step.body}</p>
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
      className="scroll-mt-16 bg-ink py-16 text-white sm:py-24"
    >
      <div className={container}>
        <p className="font-mono text-xs uppercase text-hairline-strong">Privacy</p>
        <h2
          id="privacy-title"
          className="mt-3 max-w-2xl text-[32px] font-semibold leading-10 tracking-[-1.28px] text-balance"
        >
          You stay in control of every baht.
        </h2>
        <ul className="mt-10 grid gap-px overflow-hidden rounded-lg bg-white/10 sm:grid-cols-2">
          {promises.map((promise) => (
            <li key={promise.title} className="bg-ink p-6">
              <h3 className="text-xl font-semibold leading-7 tracking-[-0.6px]">
                {promise.title}
              </h3>
              <p className="mt-2 text-base leading-6 text-hairline-strong">{promise.body}</p>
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
          </Link>
          <Link href={SIGN_IN_HREF} className={`${pillSecondary} h-12 w-full px-6 text-base sm:w-auto`}>
            Sign in with Google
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
        className={`${container} flex flex-col gap-3 py-10 text-sm text-body sm:flex-row sm:items-center sm:justify-between`}
      >
        <Wordmark />
        <p>A portfolio project. Built with Next.js, PostgreSQL and Claude.</p>
      </div>
    </footer>
  );
}
