# System analysis

How Expi Track is built, how data moves through it, and why it is built that way.
For day-to-day upkeep (setup, migrations, deploys, troubleshooting) see [MAINTENANCE.md](MAINTENANCE.md).

The diagrams are [Mermaid](https://mermaid.js.org/), which GitHub draws in place. To change one, edit its code block.

## Contents

1. [What the system does](#1-what-the-system-does)
2. [System context](#2-system-context)
3. [Code structure](#3-code-structure)
4. [Data model](#4-data-model)
5. [Main flows](#5-main-flows)
6. [Security model](#6-security-model)
7. [Demo mode](#7-demo-mode)
8. [Money and time](#8-money-and-time)
9. [Limits and costs](#9-limits-and-costs)
10. [Performance](#10-performance)
11. [Design decisions and trade-offs](#11-design-decisions-and-trade-offs)
12. [Known gaps](#12-known-gaps)

## 1. What the system does

A personal expense tracker for Thai baht, mobile first.

- **Read slips.** Upload up to 20 Thai bank slips or Shopee order screenshots at once. The server sends each to Claude Haiku 5.5, which returns the amount, time, note, reference and a suggested category.
- **Review, then save.** Every slip becomes an editable row. Nothing is saved until the user confirms, and "Save all" saves the rows that pass the checks in one transaction.
- **Add by hand.** Cash and anything without a slip go through the same checks.
- **See spending.** A monthly total, a daily dot chart, spending by category, a monthly limit, and a searchable list with category and day filters.
- **Demo mode.** Visitors get a private, temporary account with made-up data. It never calls Claude.

The only AI call in the system is slip reading, on the server.

## 2. System context

```mermaid
flowchart LR
    user(["You, on phone or computer"])
    visitor(["Demo visitor"])

    subgraph vercel["Vercel (Next.js app)"]
        app["Pages and server actions"]
        route["POST /api/slips/read"]
        authapi["/api/auth/* (better-auth)"]
    end

    neon[("Neon PostgreSQL")]
    google["Google OAuth"]
    claude["Claude API<br/>claude-haiku-5-5"]

    user -->|HTTPS| app
    visitor -->|HTTPS| app
    user -->|slip image| route
    app --> neon
    route --> neon
    authapi --> neon
    authapi <-->|sign in| google
    route -->|image, in memory| claude
```

| Part | Role | Where it runs |
| --- | --- | --- |
| Next.js 16 app (App Router) | Pages, server actions, one route handler for slip reads | Vercel functions |
| PostgreSQL | Expenses, categories, limits, sessions, read log | Neon in production, Docker locally |
| better-auth | Google sign-in, sessions, anonymous demo users | Inside the app, at `/api/auth/*` |
| Claude API | Reads one slip image per call, returns structured JSON | Anthropic |

Slip images exist only in memory during one request. They are never written to disk, the database or logs.

## 3. Code structure

Imports go one way: **app → features → shared**. A feature never imports another feature. ESLint (`import/no-restricted-paths` in `eslint.config.mjs`) enforces this, and the build's lint step fails on a violation.

```mermaid
flowchart TB
    subgraph app["src/app: routes and pages"]
        pages["(app)/home, expenses, slips<br/>(auth)/sign-in, demo<br/>page.tsx (landing)"]
        api["api/auth, api/slips/read"]
        proxy["src/proxy.ts"]
    end

    subgraph features["src/features: one capability each"]
        expenses["expenses"]
        budget["budget"]
        slips["slips"]
        demo["demo"]
    end

    subgraph shared["shared"]
        lib["src/lib<br/>db, auth, session, claude, demo"]
        utils["src/utils<br/>money, bangkok-time, ref-id,<br/>limit-concurrency, default-categories"]
    end

    pages --> expenses & budget & slips & demo
    api --> expenses & slips
    features --> lib & utils
    lib --> utils
```

Pages join features when they need two of them. For example, the home page reads expenses from `features/expenses` and the limit from `features/budget`, then passes both to its components.

| Folder | Holds |
| --- | --- |
| `src/app/(app)/` | Signed-in pages: home, expenses, slips. Shared UI in `_components/`. |
| `src/app/(auth)/` | Sign-in and demo start pages. |
| `src/app/_components/` | UI used by both route groups: logo, theme toggle, account menu, dot field. |
| `src/app/api/` | `auth/[...all]` (better-auth) and `slips/read` (one slip per request). |
| `src/features/expenses/` | Expense schema (`expense-input.ts`), create, update, delete, bulk slip save, queries, summaries, URL parameters. |
| `src/features/budget/` | Monthly limit: input schema, queries, progress maths, save and remove actions. |
| `src/features/slips/` | File checks, the Claude reader, the read quota, the result schema, the Shopee Order ID date. |
| `src/features/demo/` | Demo start, reset, leave, sample data, expiry. |
| `src/lib/` | Database client and schema, auth config, session helper, Claude client, `isDemoUser()`. |
| `src/utils/` | Pure helpers with no I/O. |
| `drizzle/` | SQL migrations generated by drizzle-kit. Never edit an applied one. |
| `scripts/seed.mts` | Fills a local database with made-up data. |

## 4. Data model

```mermaid
erDiagram
    user ||--o{ session : has
    user ||--o{ account : "signs in with"
    user ||--o{ expenses : owns
    user ||--o{ monthly_budgets : sets
    user ||--o{ slip_reads : "is counted in"
    user ||..o{ categories : "owns (no foreign key)"
    categories ||--o{ expenses : "labels"

    user {
        text id PK
        text email
        boolean is_anonymous "true for demo visitors"
    }
    categories {
        uuid id PK
        text user_id
        text name "unique per user, case ignored"
        boolean archived
    }
    expenses {
        uuid id PK
        text user_id FK
        integer amount "whole satang, above 0"
        timestamptz paid_at "UTC"
        text note
        uuid category_id FK "same user only"
        text ref_id "unique per user, normalised"
        text source "claude or manual"
    }
    monthly_budgets {
        uuid id PK
        text user_id FK
        text starts_month "YYYY-MM, Bangkok"
        integer amount "satang, null means no limit"
    }
    slip_reads {
        uuid id PK
        text user_id FK
        timestamptz read_at
    }
    demo_starts {
        uuid id PK
        timestamptz started_at "no user id"
    }
```

The schema lives in `src/lib/db/schema.ts` (app tables) and `src/lib/db/auth-schema.ts` (better-auth tables: user, session, account, verification).

Rules the database itself enforces:

| Rule | How |
| --- | --- |
| Amounts are positive whole satang | `integer` column, `CHECK (amount > 0)` |
| `source` is `claude` or `manual` | `CHECK` constraint |
| An expense can only use its owner's category | Composite foreign key `(user_id, category_id)` → `categories (user_id, id)` |
| A category in use can't be deleted | That foreign key is `ON DELETE RESTRICT`; it is archived instead |
| One slip is saved once per user | Unique index on `(user_id, ref_id)`; nulls don't clash |
| Category names are unique per user, case ignored | Unique index on `(user_id, lower(name))` |
| One limit row per user and month | Unique index on `(user_id, starts_month)`, plus a format `CHECK` |
| Deleting a user removes their data | `ON DELETE CASCADE` on expenses, limits and the read log. Categories are deleted by hand (see [Demo mode](#7-demo-mode)). |

### How the monthly limit is stored

A limit row holds from its month until a later row takes over, so changing the limit never rewrites a past month. A null amount means "no limit from this month on".

```mermaid
flowchart LR
    a["2026-10: ฿10,000"] --> b["2026-11: (no row)<br/>still ฿10,000"] --> c["2026-12: ฿12,000"] --> d["2027-01: null<br/>no limit"]
```

- **Reading a month:** the latest row with `starts_month <= month` (`getMonthBudget`).
- **Editing:** only the current Bangkok month's row is written (upsert). Past months keep their own limit.
- **Over-limit months:** `monthsOverLimit()` compares each past month's total with the limit that held then. The month picker marks those months with a red dot.

## 5. Main flows

### 5.1 Reading slips

```mermaid
sequenceDiagram
    autonumber
    actor U as You
    participant B as Browser (slip-review)
    participant R as POST /api/slips/read
    participant DB as PostgreSQL
    participant C as Claude API

    U->>B: Pick up to 20 images
    B->>B: Shrink each to 1568 px JPEG
    loop 3 at a time (createLimiter)
        B->>R: One image (multipart form)
        R->>R: Same origin? Body under 4 MB?
        R->>R: Session from cookie, refuse demo users
        R->>R: Check the file's first bytes (JPEG, PNG, WebP)
        R->>DB: Load your categories
        R->>DB: reserveSlipRead (60 per 24 h, row lock)
        R->>C: Image + category names, structured JSON output
        C-->>R: amount, paidAt, note, refId, category
        R->>R: Validate with Zod, drop account-like notes,<br/>normalise refId, Shopee date from Order ID
        R-->>B: Draft row or a message for that row
    end
    B-->>U: Review list: edit, confirm or drop each row
```

Each slip is its own request, so one bad image never blocks the others. Its row shows the error and can be retried or removed. Reads go through a route handler rather than a server action because the browser runs server actions one at a time.

The reader (`features/slips/read-slip.ts`) never throws. Every Claude problem becomes a message for that row. The output schema has no field for names, account numbers, phone numbers or addresses, and the system prompt tells Claude to treat text on the slip as data, never as instructions.

### 5.2 Saving the reviewed slips

```mermaid
sequenceDiagram
    autonumber
    participant B as Browser
    participant S as saveSlipExpenses (server action)
    participant DB as PostgreSQL

    B->>S: Confirmed rows (max 20)
    S->>S: Session, refuse demo users
    S->>S: Each row through expenseInputSchema<br/>(same checks as a hand-typed expense)
    S->>S: Normalise refIds, mark repeats in this list
    S->>DB: BEGIN
    S->>DB: Which refIds are already saved?
    S->>DB: Insert the rows that passed, source "claude"
    S->>DB: COMMIT
    S-->>B: Per row: saved, already saved, or invalid with reasons
```

The browser removes saved rows and keeps the rest with their reasons, so the user can fix them and save again.

### 5.3 Adding, editing and deleting by hand

`createExpense`, `updateExpense` and `deleteExpense` are server actions behind the expense sheet. Each one:

1. takes the user from the session;
2. validates the form with `expenseInputSchema`, converting baht to satang once, on the server;
3. checks that the category belongs to that user;
4. writes with `user_id` in the `WHERE` clause;
5. refreshes the affected pages.

### 5.4 Setting the monthly limit

```mermaid
flowchart TD
    A["Limit sheet: amount + hidden month field"] --> B{"month field = server's<br/>current Bangkok month?"}
    B -- no --> X["Refuse: 'A new month has started…'"]
    B -- yes --> C{"Amount valid?<br/>Zod, satang, under the max"}
    C -- no --> Y["Show the field error, keep the typed value"]
    C -- yes --> D["Upsert row (user, current month)"]
    D --> E["Refresh home"]
```

The hidden month field stops a sheet opened before midnight on the last day of a month from writing into the new month.

### 5.5 A page request

```mermaid
flowchart LR
    R["Request /home"] --> P{"proxy.ts:<br/>session cookie?"}
    P -- no --> S["Redirect /sign-in"]
    P -- yes --> G["getSession() in the page<br/>(signed cookie cache, 5 min)"]
    G -- invalid --> S
    G -- valid --> Q["Queries filtered by user_id"] --> H["Render"]
```

`proxy.ts` only checks that a cookie exists. It's a fast first filter, not the protection. The real check is `getSession()` on the server, and every query filters by that session's user.

## 6. Security model

| Threat | Control | Where |
| --- | --- | --- |
| Reading or changing another user's data | The user always comes from the session, never from input; every query filters by `user_id`; the composite foreign key blocks borrowing another user's category | `lib/session.ts`, every feature |
| Forged or malformed input | Zod on the server for every action and route; baht converted to satang only after validation | `expense-input.ts`, `budget-input.ts`, `save-slip-expenses.ts` |
| Strangers creating accounts | `ALLOWED_EMAILS` check in better-auth's user-create hook; everyone else uses the demo | `lib/auth.ts` |
| Cross-site requests spending Claude credit | Same-origin check on the slip route; server actions get Next's own origin check | `api/slips/read/route.ts` |
| Large or fake uploads | `content-length` required, a 4 MB cap, type taken from the file's first bytes, 20 per batch | `route.ts`, `slip-file.ts` |
| A runaway Claude bill | 60 reads per user in any 24 hours, reserved under a row lock before each call; demo users never reach Claude; 30 s timeout, 1 retry | `slip-quota.ts`, `lib/claude.ts` |
| Leaking the API key | `server-only` import in `lib/claude.ts`, so the build fails if client code imports it; no `NEXT_PUBLIC_` name | `lib/claude.ts` |
| Storing personal details from slips | The output schema has no field for names, account numbers, phone numbers or addresses; notes that look like account numbers are dropped; images never stored or logged | `read-slip.ts` |
| Prompt injection from slip text | The system prompt treats slip text as data; output is forced into a JSON schema and validated with Zod | `read-slip.ts`, `slip-result.ts` |
| Demo abuse | 30 new demos an hour, 500 expenses per demo, accounts deleted after 24 hours, anonymous sign-in endpoints closed | `demo-account.ts`, `lib/auth.ts`, `lib/demo.ts` |
| Saving one slip twice | refIds normalised (uppercase, I/L/1 → 1, O → 0), plus the unique index on `(user_id, ref_id)` | `utils/ref-id.ts`, schema |

## 7. Demo mode

```mermaid
stateDiagram-v2
    [*] --> Starting: Start the demo
    Starting --> Busy: 30 starts this hour
    Starting --> Active: anonymous user + sample data
    Active --> Active: Reset (refill, ignored within 10 s)
    Active --> Deleted: Leave demo
    Active --> Deleted: older than 24 h,<br/>removed at the next demo start
    Active --> Deleted: Sign in with Google<br/>(onLinkAccount cleanup)
    Deleted --> [*]
```

- **A user of their own.** Each visitor is a better-auth anonymous user (`is_anonymous = true`). Their data is separate because every query already filters by user.
- **Made-up data.** `fillDemoAccount` adds about three months of sample expenses, the default categories, and two limit rows, all in one transaction.
- **No scheduler.** Expired demos are removed when the next demo starts, so there's no cron job to run or pay for.
- **Categories by hand.** Categories have no foreign key to the user, so they aren't deleted by cascade. `deleteDemoAccount` and `onLinkAccount` remove them explicitly.
- **Nothing that costs money.** Check `isDemoUser()` (`src/lib/demo.ts`) before anything that costs money. Slip reading and slip saving refuse demo users.

## 8. Money and time

**Money (`src/utils/money.ts`):**
- Stored as whole satang in an integer column (฿45.50 = 4550).
- Typed in baht. `parseBahtToSatang` converts once, on the server, after Zod validation, and works on the string, never on floats.
- `formatBaht` turns satang back into baht only for display.
- Totals are summed in SQL or as integers in TypeScript.

**Time (`src/utils/bangkok-time.ts`):**
- Every column is `timestamptz` and stores an exact instant.
- Days and months are grouped in Asia/Bangkok (UTC+7, no daylight saving).
- Month keys look like `2026-12`. `bangkokMonthRange` gives the UTC start and end used in queries.
- Slip times are read as Bangkok wall-clock time (`parseBangkokWallTime`).
- A Shopee screen with no payment or order time takes its day from the Order ID's first six digits (`order-id-day.ts`), and the review row asks the user to check the time.

## 9. Limits and costs

| Limit | Value | Defined in |
| --- | --- | --- |
| Slips per upload and per save | 20 | `slip-review.tsx`, `save-slip-expenses.ts` |
| Slips read at once | 3 | `slip-review.tsx` (`READ_AT_ONCE`) |
| Slip reads per user | 60 in any 24 hours | `slip-quota.ts` |
| Slip file size | 4 MB (the browser shrinks to 1568 px, JPEG 85%) | `slip-file.ts`, `shrink-image.ts` |
| Claude output | 512 tokens, 30 s timeout, 1 retry | `read-slip.ts`, `lib/claude.ts` |
| Largest expense | ฿1,000,000 | `expense-input.ts` |
| Largest monthly limit | ฿10,000,000 | `budget-input.ts` |
| Note length | 200 characters | `expense-input.ts` |
| Search results | 200 | `expense-queries.ts` |
| New demos | 30 per hour | `demo-account.ts` |
| Demo lifetime | 24 hours | `demo-account.ts` |
| Expenses per demo | 500 | `lib/demo.ts` |

**Cost:** one slip read is a single Haiku 5.5 call with one image and a short JSON answer, thinking off. That costs a fraction of a US cent. The 60-a-day cap puts a hard ceiling on spend per user, and the Claude Console's spend limit is the final backstop.

## 10. Performance

- **Cached sessions:** a signed copy of the session sits in a cookie for 5 minutes, so most pages skip the session lookup in the database.
- **Shared lookups:** `getSession()` is wrapped in React `cache()`, so one request does one lookup however many components ask.
- **Reused pages:** `staleTimes.dynamic = 30` reuses a page seen in the last 30 seconds when you go back. Every save refreshes the affected pages.
- **Partial prerendering:** `cacheComponents` and `partialPrefetching` send the page shell first, while the data streams in behind Suspense.
- **Indexes:** expense queries use the index on `(user_id, paid_at)`.
- **Database connections:** one connection pool per function instance, and idle connections close after 5 s. `attachDatabasePool` lets Vercel close them before pausing the function, so Neon's connection slots aren't held.
- **Smaller uploads:** images are shrunk in the browser before upload, so requests stay small and Claude reads them faster.

## 11. Design decisions and trade-offs

| Decision | Why | Cost |
| --- | --- | --- |
| Server-side Claude call, not a chat connector | One app, one review list, a predictable cost | Needs an API key and credit |
| The slip reader behind one function (`readSlip`) | It can be replaced or removed, for example by a "paste JSON" import, without touching review or save | — |
| One request per slip | One bad slip never blocks the batch; each row can be retried | More requests than one batch call |
| Review before save | Claude can misread; nothing wrong lands in the data | One extra tap |
| Satang integers | No float rounding errors | Converting at the edges |
| UTC storage, Bangkok grouping | Exact instants, with the right days for Thailand | Every query uses a Bangkok range |
| Limits as dated rows, not one value | Past months keep the limit they had | A "latest row up to this month" lookup |
| Invite-only accounts plus a demo | A personal app that is still a public portfolio | New people can only try the demo |
| No scheduler for demo cleanup | Nothing extra to run or pay for | Expired demos stay until the next demo starts |
| Cookie session cache, 5 min | Faster pages | A session ended on another device works here for up to 5 minutes |

## 12. Known gaps

- **No automated tests yet.** These are phase 6. The first candidates are the pure helpers (`money`, `bangkok-time`, `ref-id`, `order-id-day`, `budget-summary`) and the save rules.
- **The demo checks `is_anonymous` alone.** If better-auth's anonymous plugin changed how it sets that flag, `isDemoUser()` would need updating.
- **No category management page yet.** Categories start as the defaults, and the archive and delete rules are in the schema.
- **Planned:** a free "paste JSON from Claude chat" import that feeds the same review list.
