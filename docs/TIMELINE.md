# Timeline

## Now

- Phase 1, step 1 (local setup) done; Postgres verified, awaiting your confirmation.
- All work is uncommitted on main. No phase branch yet.

## Next step

- Create setup-auth-expenses branch and commit the setup work.
- Then step 2: install Drizzle; you write the categories and expenses schema.

## Phases

- [ ] 1. Setup, login, database, manual add/edit/delete (in progress, step 1)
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

## Log

- 2026-12-27: Created TIMELINE; recorded database switch, branch naming, slip-image rule.
- 2026-12-27: CLAUDE.md typo fixed; slip-image rule added to Security.
- 2026-12-27: Step 1 local setup done; dev database port moved to 5433.
