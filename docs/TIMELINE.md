# Timeline

## Now

- Plan changed: personal app, slips uploaded in web app, read by Claude Haiku 5.5 API.
- Claude chat connector dropped; auth is Google sign-in for the website only.
- Slip-upload plan not confirmed working; no code yet.
- Step 2 database done: migrations 0000 and 0001 applied, confirmed by you.
- Landing page rewritten for slip-upload plan; awaiting your real-iPhone check.
- Sign-in and sign-up pages built as UI only; not yet reviewed by you.
- Home shows spending summary; expense list moved to /expenses; not yet reviewed by you.
- Home charts reworked: single-hue daily columns, validated category colours; not reviewed by you.
- Home and Expenses read real Postgres expenses; hardcoded data removed; not user-confirmed.
- Home month picker: pick year and month, dots mark months with expenses; not user-confirmed.
- Expenses day picker is a filter: picking a day shows only that day; not user-confirmed.
- Local seed adds about 50 made-up expenses a month for 4 months; safe to rerun.
- Appearance toggle added: System default, Light, Dark; awaiting your iPhone check.
- Step 3 pre-steps done: auth branch has dark-mode commit; .env.example lists auth keys.
- Google OAuth values in .env, not committed; auth.ts written, typechecks.
- better-auth tables and migration 0002 applied; typecheck and lint pass.
- Review found no security bugs; sign-up allowlist added.
- Auth route and Google button wired; typecheck, lint, build pass.
- Google sign-in worked; database shows one user and active sessions.
- Signed-in landing shows Open app link and button to /home; awaiting your test.
- PR #4 merged into main: Google sign-in, auth tables, protected pages, dark mode.
- Branch setup-auth-expenses is up to date with main after PR #4 and #5.
- Sign-in shows clear messages for refused sign-up, cancelled or failed Google sign-in; not user-confirmed.
- Sign-out added via shared account menu on app and landing headers; not user-confirmed.
- Middleware redirects signed-out users from /home and /expenses to /sign-in; not user-confirmed.
- Code-review fixes: Zod checks month and day links; crafted links no longer crash; not user-confirmed.
- Sign-in footer no longer offers sign-up; points to demo; not user-confirmed.
- Steps 6a–6d manual add/edit/delete committed as e9e51a6; not pushed; not user-confirmed.
- Phase 1 stays open until auth and manual expense add/edit/delete are confirmed.

## Next step

- Check code-review fixes: crafted month links, sign-in footer; then commit.
- Check Home and Expenses signed in, with seeded data.
- Check Home month picker on iPhone, including future-month block; then Expenses months and Day picker.
- Check the Appearance toggle on iPhone.
- Check landing page on a real iPhone, give feedback, then commit it.
- Review sign-in, sign-up, home and expenses pages, then commit them.
- Review reworked home charts, then commit them.
- Check sign-out menu on iPhone and desktop; check landing hides buttons when signed in.
- Test add, edit and delete on iPhone and computer; then review and open PR.

## Phases

- [ ] 1. Setup, login, database, manual add/edit/delete (in progress, Google sign-in worked, manual add/edit/delete not confirmed)
- [ ] 2. Expense list with search, monthly and category summary
- [ ] 3. Demo mode with made-up data
- [ ] 4. Slip upload in web app, read by Claude Haiku 5.5 API (branch `slip-upload`)
- [ ] 5. Deploy and test with made-up slips (branch `deploy`)
- [ ] 6. Tests, README with screenshots, diagram, demo link

## Decisions

- 2026-12-27: Database is PostgreSQL with Drizzle ORM, replacing MongoDB with Mongoose.
- 2026-12-27: Amounts are integer satang with CHECK > 0; paidAt is timestamptz in UTC.
- 2026-12-27: refId is unique per user; no partial index needed.
- 2026-12-28: Branches named for phase purpose: setup-auth-expenses, expense-list-summary, demo-mode, slip-upload, deploy, tests-docs. Replaces mcp-server and deploy-connector.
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
- 2026-12-28: Home and Expenses read Postgres for current Bangkok month, filtered by session userId.
- 2026-12-28: Month chosen by ?month=YYYY-MM link; invalid or future months use current Bangkok month.
- 2026-12-28: Expenses day filter lives in URL (?day=), checked on server; tabs keep the month.
- 2026-12-28: Local seed runs only on localhost, refuses host in DATABASE_URL, replaces only DEMO- rows.
- 2026-12-28: URL search inputs are validated with Zod schemas kept in their feature.
- 2026-12-27: Navigation has two tabs: Home for summary, Expenses for the list; Apple-style.
- 2026-12-27: Category colours come from the validated palette in fixed order; Other is gray.
- 2026-12-27: Dark mode follows phone by default; Appearance toggle overrides it (System, Light, Dark).
- 2026-12-27: Appearance choice saved in browser localStorage, not database; colours come from CSS tokens.
- 2026-12-27: Dark pages are near-black with lighter raised cards; category colours have separate dark steps.
- 2026-12-28: App is for personal use; slips are uploaded in the web app, not Claude chat.
- 2026-12-28: Claude Haiku 5.5 reads slips through the Claude API; about ฿0.02 per slip.
- 2026-12-28: Claude chat connector, MCP tools and Claude OAuth dropped; Google sign-in only.
- 2026-12-28: Slip images are read in memory, never stored or logged; only signed-in users upload.
- 2026-12-28: API key is server-only; file type and size checks and per-user limits apply.
- 2026-12-28: Demo mode never calls the Claude API.
- 2026-12-28: Manual expense form never sends userId or source; server sets them.
- 2026-12-28: Add and edit use one native dialog: bottom sheet on phones, centred on computers.
- 2026-12-28: Edits keep source and refId; category must be the user's, archived only if current.
- 2026-12-28: Delete asks for confirmation first; closing a sheet removes ?edit= from the URL.
- 2026-12-28: Layout loads categories on the server; new users get the 8 defaults once.
- 2026-12-28: Deleting a user deletes their expenses; their categories are kept.
- 2026-12-28: Only allowlisted emails can create accounts; visitors use demo mode.
- 2026-12-28: Sign-in errors show known codes only; raw error value is never displayed.
- 2026-12-28: Signed-in visitors see landing info, plus links to /home; sign-in and demo hidden.
- 2026-12-28: Sign-out is in a shared account menu on every app and landing header.
- 2026-12-28: Middleware checks cookie only; data reads must check session and userId.
- 2026-12-28: Signed-in users not redirected from /sign-in by cookie, avoiding expired-cookie loops.
- 2026-12-28: Bulk slip upload: up to 20 slips, each read separately, one review list.
- 2026-12-28: Bulk save: one transaction for passing rows; duplicate refIds skipped as already saved.
- 2026-12-28: Each slip uses the hand-typed expense schema and rules, with source claude and refId.
- ~~2026-12-28: No in-app slip AI; each user's own Claude plan reads slips via connector.~~ Superseded 2026-12-28.
- ~~2026-12-28: App makes no AI calls and needs no AI API key; in-app upload stays under Later.~~ Superseded 2026-12-28.
- ~~2026-12-28: Phase 4 auth uses better-auth MCP plugin so Claude signs in via Google.~~ Superseded 2026-12-28.
- ~~2026-12-28: Sign-in page must return users to the OAuth flow.~~ Superseded 2026-12-28.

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
- 2026-12-28: Confirmed no in-app AI; users connect their own Claude through the connector.
- 2026-12-28: Step 3 pre-steps done; auth env keys listed in .env.example, uncommitted.
- 2026-12-28: Plan reversed: connector dropped; web app reads slips with Claude Haiku 5.5 API.
- 2026-12-28: Landing page rewritten for slip upload, Haiku 5.5, security; not user-confirmed.
- 2026-12-28: auth.ts written with better-auth and Google sign-in; typechecks; not run yet.
- 2026-12-28: Review found no security bugs; open sign-up gap flagged, fix pending your decision.
- 2026-12-28: better-auth tables added; migration 0002 applied; typecheck and lint pass; not run yet.
- 2026-12-28: Sign-up allowlist added to auth; typecheck and lint pass; not run yet.
- 2026-12-28: Auth route and Google button wired; typecheck, lint, build pass; sign-in not tried.
- 2026-12-28: Landing hides sign-in and demo when signed in; session helper added; not user-confirmed.
- 2026-12-28: Signed-in landing adds Open app link and /home button; not user-confirmed.
- 2026-12-28: Google sign-in worked; database shows one user and active sessions.
- 2026-12-28: Sign-out added via shared account menu on app and landing headers; not user-confirmed.
- 2026-12-28: Signed-out visitors redirected from /home and /expenses; dev-server checked; not user-confirmed.
- 2026-12-28: PR #4 opened to main with Google sign-in, auth and dark mode; not merged.
- 2026-12-28: PR #4 and PR #5 merged to main; branch updated from main.
- 2026-12-28: Sign-in shows clear messages for refused sign-up and failed Google sign-in; not user-confirmed.
- 2026-12-28: Hardcoded home and expense data removed; pages query Postgres; typecheck, lint, build pass.
- 2026-12-28: Seed script added: 340 made-up expenses, Oct–Dec 2026; totals match database; not user-confirmed.
- 2026-12-28: Home month navigation added; Expenses uses same month; not user-confirmed.
- 2026-12-28: Seed reworked to about 50 expenses a month for 4 months; reseeded locally; not user-confirmed.
- 2026-12-28: Home month name opens year-and-month picker; dots mark months with expenses; not user-confirmed.
- 2026-12-28: Expenses mobile Day picker lists only days with spending; not user-confirmed.
- 2026-12-28: Day picker became a filter via ?day=; tabs keep month; not user-confirmed.
- 2026-12-28: Code-review fixes: Zod checks URL months and days; seed host guard; sign-in footer; not user-confirmed.
- 2026-12-28: Step 6a manual expense input schema added; tsc, lint pass; not user-confirmed.
- 2026-12-28: Step 6b manual expense save action added; tsc, lint, build pass; not user-confirmed.
- 2026-12-28: Step 6c add-expense sheet added; tsc, lint, build pass; not user-confirmed.
- 2026-12-28: Step 6d edit and delete sheets added; tsc, lint, build pass; not user-confirmed.
- 2026-12-28: Steps 6a–6d committed as e9e51a6 on expense-filter; not pushed.
- 2026-12-28: Bulk slip upload decided for phase 4; CLAUDE.md updated; no slip code yet.
