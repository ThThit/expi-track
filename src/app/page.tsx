import Link from "next/link";
import { AccountMenu } from "@/app/_components/account-menu";
import { DotField } from "@/app/_components/dot-field";
import { AppIconTile, LogoMark } from "@/app/_components/logo";
import { SignedInOnly, SignedOutOnly } from "@/app/_components/session-gate";
import { ThemeToggle } from "@/app/_components/theme-toggle";

// /demo explains the demo and starts it. Signed-in visitors (a demo included) see neither
// link (SignedOutOnly), only a way into the app (SignedInOnly).
const HOME_HREF = "/home";
const SIGN_IN_HREF = "/sign-in";
const DEMO_HREF = "/demo";

const control = "select-none [-webkit-touch-callout:none]";
const pillPrimary = `${control} inline-flex items-center justify-center rounded-full bg-ink font-medium text-on-ink press hover:bg-ink-hover focus-ring`;
const pillSecondary = `${control} inline-flex items-center justify-center rounded-full bg-canvas font-medium text-ink shadow-card press hover:bg-canvas-soft-2 focus-ring`;
const container =
  "mx-auto w-full max-w-[1200px] pl-[max(1rem,env(safe-area-inset-left))] pr-[max(1rem,env(safe-area-inset-right))] sm:pl-[max(1.5rem,env(safe-area-inset-left))] sm:pr-[max(1.5rem,env(safe-area-inset-right))]";
const eyebrow = "font-mono text-xs uppercase text-body";

const baht = new Intl.NumberFormat("th-TH", { style: "currency", currency: "THB" });

// The app preview is an illustration with a made-up slip. Format it the way the app will:
// baht with Intl, and the time in Asia/Bangkok.
const sampleSlip = {
  amount: baht.format(50),
  monthTotal: baht.format(1250),
  paidAt: new Intl.DateTimeFormat("en-GB", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Bangkok",
  }).format(new Date("2026-12-27T05:41:00Z")),
  note: "Chicken rice",
};

const sections = [
  { href: "#how-it-works", label: "How it works" },
  { href: "#under-the-hood", label: "Under the hood" },
  { href: "#security", label: "Security" },
] as const;

const steps = [
  {
    number: "01",
    title: "Upload the slip",
    body: "Pick a Thai bank payment slip from your photos, or take a picture of one. Claude reads the amount, time, note and reference.",
  },
  {
    number: "02",
    title: "Check and confirm",
    body: "The app shows what was read and a category picked from your note. Edit anything. If the note is missing or unclear, it asks instead of guessing.",
  },
  {
    number: "03",
    title: "See where it goes",
    body: "Open Expi Track on your phone or computer for monthly totals, spending by category and charts.",
  },
] as const;

const pipeline = [
  {
    title: "Check the upload",
    tool: "Next.js server",
    body: "The server checks that you are signed in, then the file type, the size and your upload limit.",
  },
  {
    title: "Read the slip",
    tool: "Claude Haiku 5.5",
    body: "The server sends the image through the Claude API. Structured output holds the reply to five fields, and the category comes from your own list.",
  },
  {
    title: "Validate the reply",
    tool: "Zod",
    body: "Every field is checked on the server. Nothing the model returns is trusted as is.",
  },
  {
    title: "Wait for you",
    tool: "Your confirmation",
    body: "You see the details and can change any of them. Nothing has been saved yet.",
  },
  {
    title: "Save the expense",
    tool: "PostgreSQL",
    body: "Baht becomes whole satang, so totals never drift. The slip’s reference stops the same slip being saved twice.",
  },
] as const;

// What Claude returns for the made-up slip above: baht in, satang only after validation.
const sampleReply = `{
  "amount": 50.00,
  "paidAt": "2026-12-27T12:41:00+07:00",
  "note": "${sampleSlip.note}",
  "refId": "EXAMPLE-0001",
  "category": "Food"
}`;

const layers = [
  { name: "app", body: "Pages and routes" },
  { name: "features", body: "Expenses, categories, slips" },
  { name: "shared", body: "Database, login, Claude client" },
] as const;

const safeguards = [
  {
    title: "Your OK comes first",
    body: "Claude only reads the slip. An expense is saved when you confirm it, never before.",
  },
  {
    title: "No slip images kept",
    body: "A slip is read in memory and sent only to the Claude API. Expi Track never stores or logs the picture.",
  },
  {
    title: "No account details",
    body: "Claude is never asked for account names or numbers, and they are never stored.",
  },
  {
    title: "Your expenses only",
    body: "Who you are comes from your Google sign-in session on the server, and every database query is limited to your account.",
  },
  {
    title: "The API key stays on the server",
    body: "The browser never sees it. Only signed-in users can upload, and the demo never calls Claude.",
  },
  {
    title: "Slip text is just data",
    body: "Words on a slip are never followed as instructions, and every input is validated on the server.",
  },
] as const;

export default function Home() {
  return (
    <>
      <a
        href="#main"
        className={`sr-only rounded-full bg-ink px-4 py-2 text-sm text-on-ink focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus-ring`}
      >
        Skip to content
      </a>
      <SiteHeader />
      <main id="main" className="flex-1">
        <Hero />
        <HowItWorks />
        <UnderTheHood />
        <Security />
        <SignedOutOnly>
          <FinalCall />
        </SignedOutOnly>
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
      className={`${control} inline-flex items-center gap-2 rounded-sm text-base font-semibold tracking-[-0.6px] text-ink transition-[color,opacity] hover:text-body active:opacity-60 focus-ring`}
    >
      <LogoMark className="h-[18px] w-auto" />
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
          {sections.map((section) => (
            <a
              key={section.href}
              href={section.href}
              className={`${control} hidden rounded-full px-3 py-2 text-sm text-body transition-[color,opacity] hover:text-ink active:opacity-60 md:inline-flex focus-ring`}
            >
              {section.label}
            </a>
          ))}
          <ThemeToggle />
          <SignedOutOnly>
            <Link href={SIGN_IN_HREF} className={`${pillPrimary} h-11 px-4 text-sm sm:h-10`}>
              Sign in
            </Link>
          </SignedOutOnly>
          {/* Phones skip this pill: the hero's "Go to your expenses" is right below, and the row is full. */}
          <SignedInOnly>
            <Link href={HOME_HREF} className={`${pillPrimary} h-11 px-4 text-sm max-sm:hidden sm:h-10`}>
              Open app
            </Link>
          </SignedInOnly>
          <AccountMenu />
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
        {/* The app icon, as an app's page presents it: the first thing in the hero. */}
        <AppIconTile className="enter size-16 sm:size-[72px]" />
        <p style={{ animationDelay: "30ms" }} className={`${eyebrow} enter mt-6`}>
          For payment slips
        </p>
        <h1
          id="hero-title"
          style={{ animationDelay: "60ms" }}
          className="enter mt-4 max-w-3xl text-[36px] font-semibold leading-[40px] tracking-[-1.6px] text-balance sm:text-[48px] sm:leading-[52px] sm:tracking-[-2.4px]"
        >
          Upload a slip. Your spending adds itself up.
        </h1>
        <p style={{ animationDelay: "110ms" }} className="enter mt-5 max-w-xl text-lg leading-7 text-body text-pretty">
          Add a payment slip from your phone. Claude Haiku 5.5 reads it and suggests a
          category, you check the details, and the app saves it. Your monthly totals are
          ready on your phone and computer.
        </p>
        <SignedOutOnly>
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
        </SignedOutOnly>
        <SignedInOnly>
          <div style={{ animationDelay: "150ms" }} className="enter mt-8 w-full sm:w-auto">
            <Link href={HOME_HREF} className={`${pillPrimary} h-12 w-full px-6 text-base sm:w-auto`}>
              Go to your expenses
              <ArrowIcon />
            </Link>
          </div>
        </SignedInOnly>
        <AppPreview />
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

// An island-shaped pill that expands into a live activity after the confirm step.
// Decorative: the figure caption tells screen readers what the preview shows.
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

function AppPreview() {
  const rows = [
    { label: "Date", value: sampleSlip.paidAt },
    { label: "Note", value: sampleSlip.note },
    { label: "Category", value: "Food" },
  ];
  return (
    <figure style={{ animationDelay: "220ms" }} className="enter mt-16 w-full max-w-md text-left">
      <div className="overflow-hidden rounded-[32px] bg-canvas shadow-float">
        <div className="px-4 pt-3">
          <SavedIsland />
        </div>
        <div className="grid grid-cols-[1fr_auto_1fr] items-center border-b border-hairline px-4 pt-2 pb-3">
          <span />
          <span className="text-[15px] font-semibold tracking-[-0.3px]">Check the details</span>
          <span className="justify-self-end rounded-full bg-canvas-soft-2 px-2 py-0.5 font-mono text-[11px] text-body">
            Example
          </span>
        </div>
        <div className="px-4 pt-5 pb-5">
          <div style={{ animationDelay: "500ms" }} className="enter text-center">
            <p className="font-mono text-xs uppercase text-body">Read from your slip</p>
            <p className="mt-2 text-[40px] font-semibold leading-[48px] tracking-[-1.6px] tabular-nums">
              {sampleSlip.amount}
            </p>
          </div>
          <dl
            style={{ animationDelay: "800ms" }}
            className="enter mt-5 divide-y divide-hairline rounded-[20px] bg-canvas-soft-2 px-4 text-[15px] leading-[22px]"
          >
            {rows.map((row) => (
              <div key={row.label} className="flex items-baseline justify-between gap-4 py-3">
                <dt className="text-body">{row.label}</dt>
                <dd className="min-w-0 text-right tabular-nums">
                  {row.value}
                </dd>
              </div>
            ))}
          </dl>
          {/* A picture of the app's button, not a control. */}
          <p
            aria-hidden="true"
            style={{ animationDelay: "1100ms" }}
            className="enter mt-4 rounded-full bg-ink py-3 text-center text-[15px] font-medium leading-[22px] text-on-ink"
          >
            Save expense
          </p>
        </div>
      </div>
      <figcaption className="mt-3 text-center text-xs text-body">
        A made-up slip. Nothing is saved until you confirm.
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

function UnderTheHood() {
  return (
    <section
      id="under-the-hood"
      aria-labelledby="hood-title"
      className="scroll-mt-16 border-t border-hairline py-16 sm:py-24"
    >
      <div className={container}>
        <p className={eyebrow}>Under the hood</p>
        <h2
          id="hood-title"
          className="mt-3 max-w-2xl text-[32px] font-semibold leading-10 tracking-[-1.28px] text-balance"
        >
          One AI call, with checks on both sides.
        </h2>
        <p className="mt-4 max-w-2xl text-lg leading-7 text-body text-pretty">
          Claude Haiku 5.5 does one job: turn a slip into five fields. It is a small, fast
          model that suits short reading tasks, at an estimated ฿0.02 per slip.
        </p>
        <div className="mt-10 grid gap-10 lg:grid-cols-2 lg:gap-16">
          <ol className="divide-y divide-hairline border-y border-hairline">
            {pipeline.map((stage) => (
              <li key={stage.title} className="py-5">
                <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                  <h3 className="text-base font-semibold leading-6">{stage.title}</h3>
                  <p className="font-mono text-xs text-body">{stage.tool}</p>
                </div>
                <p className="mt-1 text-base leading-6 text-body">{stage.body}</p>
              </li>
            ))}
          </ol>
          <div className="flex min-w-0 flex-col gap-6">
            <figure className="overflow-hidden rounded-xl bg-canvas shadow-card">
              <figcaption className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-b border-hairline px-5 py-3 text-sm">
                <span className="font-medium">What Claude returns</span>
                <code translate="no" className="font-mono text-xs text-body">
                  claude-haiku-5-5
                </code>
              </figcaption>
              <pre
                tabIndex={0}
                aria-label="Example reply for a made-up slip"
                translate="no"
                className={`overflow-x-auto p-5 font-mono text-[13px] leading-5 focus-ring-inset`}
              >
                <code>{sampleReply}</code>
              </pre>
            </figure>
            <div className="rounded-xl bg-canvas p-5 shadow-card">
              <h3 className="text-base font-semibold leading-6">How the code is organised</h3>
              <p className="mt-1 text-sm leading-5 text-body">
                Imports go one way, from app to features to shared, and a lint rule enforces it.
              </p>
              <dl className="mt-4 divide-y divide-hairline border-t border-hairline text-sm">
                {layers.map((layer) => (
                  <div key={layer.name} className="flex items-baseline gap-4 py-2.5">
                    <dt className="w-20 shrink-0 font-mono text-[13px]">{layer.name}</dt>
                    <dd className="text-body">{layer.body}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function Security() {
  return (
    <section
      id="security"
      aria-labelledby="security-title"
      className="scroll-mt-16 bg-band py-16 text-on-band sm:py-24 dark:border-y dark:border-hairline"
    >
      <div className={container}>
        <p className="font-mono text-xs uppercase text-band-body">Security</p>
        <h2
          id="security-title"
          className="mt-3 max-w-2xl text-[32px] font-semibold leading-10 tracking-[-1.28px] text-balance"
        >
          Keep the expense, not the slip.
        </h2>
        <ul className="mt-10 grid gap-px overflow-hidden rounded-lg bg-white/10 sm:grid-cols-2 lg:grid-cols-3">
          {safeguards.map((safeguard) => (
            <li key={safeguard.title} className="bg-band p-6">
              <h3 className="text-xl font-semibold leading-7 tracking-[-0.6px]">
                {safeguard.title}
              </h3>
              <p className="mt-2 text-base leading-6 text-band-body">{safeguard.body}</p>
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
          Look around with made-up data.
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
        <p>
          Made by{" "}
          <a
            href="https://github.com/ThThit"
            target="_blank"
            rel="noopener noreferrer"
            className={`rounded-sm font-medium text-ink underline-offset-4 transition-opacity hover:underline active:opacity-60 focus-ring`}
          >
            @ThThit
          </a>
          {" · "}
          <a
            href="https://github.com/ThThit/expi-track"
            target="_blank"
            rel="noopener noreferrer"
            className={`rounded-sm underline-offset-4 transition-opacity hover:underline active:opacity-60 focus-ring`}
          >
            Source on GitHub
          </a>
        </p>
      </div>
    </footer>
  );
}
