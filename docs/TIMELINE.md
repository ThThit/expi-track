# Timeline

## Now

- Step 2 database done: migrations 0000 and 0001 applied, confirmed by you.
- Step 2 files still uncommitted on setup-auth-expenses.
- Structure change (app, features, shared) uncommitted on setup-auth-expenses.
- Landing page iPhone 17 mobile pass done; awaiting your real-iPhone check.
- Sign-in and sign-up pages built as UI only; not yet reviewed by you.
- Home shows spending summary; expense list moved to /expenses; not yet reviewed by you.
- Home charts reworked: single-hue daily columns, validated category colours; not reviewed by you.
- Appearance toggle added: System default, Light, Dark; uncommitted, awaiting your iPhone check.
- Phase 1 stays open until auth and manual expense add/edit/delete are confirmed.

## Next step

- Check dark mode and the Appearance toggle on iPhone, then commit and open a dark-mode PR.
- Check landing page on a real iPhone, give feedback, then commit it.
- Review sign-in, sign-up, home and expenses pages, then commit them.
- Review reworked home charts, then commit them.
- Commit the structure change and any step 2 files still uncommitted on setup-auth-expenses.
- Step 3: better-auth with Google sign-in via Drizzle adapter; check current docs first.

## Phases

- [ ] 1. Setup, login, database, manual add/edit/delete (in progress, database step done, auth next)
- [ ] 2. Expense list with search, monthly and category summary
- [ ] 3. Demo mode with made-up data
- [ ] 4. MCP server: read-only tools, write tools, then OAuth
- [ ] 5. Deploy, connect to Claude, test with made-up slips
- [ ] 6. Tests, README with screenshots, diagram, demo link

## Decisions

- 2026-12-27: Database is PostgreSQL with Drizzle ORM, replacing MongoDB with Mongoose.
- 2026-12-27: Amounts are integer satang with CHECK > 0; paidAt is timestamptz in UTC.
- 2026-12-27: refId is unique per user; no partial index needed.
- 2026-12-27: Branches named for the phase's purpose: setup-auth-expenses, expense-list-summary, demo-mode, mcp-server, deploy-connector, tests-docs.
- 2026-12-27: App never stores slip images, only extracted fields. Now in CLAUDE.md Security section.
- 2026-12-27: Dev Postgres uses host port 5433, since 5432 is taken by another project.
- 2026-12-27: Use one .env file, not .env.local; gitignored, and tools read it by default.
- 2026-12-27: Expenses reference categories by owner and id, so only owner's categories are used.
- 2026-12-27: Category names are unique per user ignoring case; stored as typed.
- 2026-12-27: Read generated migration SQL before applying; edit only unapplied migrations.
- 2026-12-27: Project structure is app, features, shared; enforced by ESLint import restrictions. Recorded in CLAUDE.md Structure.
- 2026-12-27: Database code lives in src/lib/db, not src/db.
- 2026-12-27: Landing page UI follows DESIGN.md: Vercel-inspired, ink pill CTAs, near-white canvas.
- 2026-12-27: Thai notes use Noto Sans Thai as fallback font.
- 2026-12-27: Design mobile first for iPhone 17 Safari; subtle iPhone touches, no Apple marks.
- 2026-12-27: Screens first; auth pages are UI only and home uses hardcoded data until phase 2.
- 2026-12-27: Navigation has two tabs: Home for summary, Expenses for the list; Apple-style.
- 2026-12-27: Category colours come from the validated palette in fixed order; Other is gray.
- 2026-12-27: Dark mode follows phone by default; Appearance toggle overrides it (System, Light, Dark).
- 2026-12-27: Appearance choice saved in browser localStorage, not database; colours come from CSS tokens.
- 2026-12-27: Dark pages are near-black with lighter raised cards; category colours have separate dark steps.

## Log

- 2026-12-27: Created TIMELINE; recorded database switch, branch naming, slip-image rule.
- 2026-12-27: CLAUDE.md typo fixed; slip-image rule added to Security.
- 2026-12-27: Step 1 local setup done; dev database port moved to 5433.
- 2026-12-27: Step 2b Drizzle setup files added; schema and migration still pending.
- 2026-12-27: Schema written; migration scripts added.
- 2026-12-27: Migration 0000 applied with old schema; tables exist, empty.
- 2026-12-27: Schema fixes recorded: owner-scoped category link, case-insensitive category names.
- 2026-12-27: Migration 0001 failed silently: composite foreign key came before its unique constraint.
- 2026-12-27: Fixed unapplied 0001 by reordering statements; applied; constraints confirmed by you.
- 2026-12-27: Step 2 database confirmed done; next is commit, then better-auth.
- 2026-12-27: Moved src/db to src/lib/db; added import boundary lint rule; structure documented in CLAUDE.md.
- 2026-12-27: Landing page built at src/app/page.tsx; tsc, lint and build pass; not browser-confirmed.
- 2026-12-27: Landing page iPhone 17 mobile pass done; build, lint, typecheck pass; not phone-confirmed.
- 2026-12-27: Sign-in, sign-up and home pages built with hardcoded data; build, lint, typecheck pass; not user-confirmed.
- 2026-12-27: Home now shows summary; expenses moved to /expenses with tab navigation; not user-confirmed.
- 2026-12-27: Home charts reworked for readability and colourblind safety; not user-confirmed.
- 2026-12-27: Dark mode added across all screens via CSS tokens; not user-confirmed.
- 2026-12-27: Appearance toggle added to all headers; no white flash, status bar matches; not user-confirmed.
