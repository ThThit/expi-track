# AI Expense Tracker

A personal expense tracker I control from Claude chat. It is a portfolio project on GitHub, built so other people could use it later.

## How it works

1. I send a Thai bank payment slip to Claude chat.
2. Claude reads it and picks a category from the note.
3. Claude shows me the details and asks if anything is unclear.
4. Once I confirm, Claude saves it to this app through a custom connector (remote MCP server).
5. The web app shows my expenses, monthly totals and charts on phone and computer.

Claude chat does the AI work. This app makes no AI calls and needs no AI API key.

## Stack

- Next.js (App Router), TypeScript, Tailwind, shadcn/ui
- PostgreSQL with Drizzle ORM (migrations with drizzle-kit)
- better-auth for login, Google sign-in only
- Official MCP TypeScript SDK for the connector

## Structure

Imports go one way: `app → features → shared`. ESLint (`import/no-restricted-paths`) enforces it; never disable it.

- `src/app/`: routes, pages, route handlers (`api/auth`, `api/mcp`). Pages and the MCP route compose features.
- `src/features/<name>/`: one capability each (`expenses`, `categories`). A feature never imports another feature. Keep each action's Zod schema, server function and type together.
- `src/lib/`: shared server code: `db/` (Drizzle client and schema), `auth.ts`.
- `src/components/`: components used by two or more features. `src/utils/`: pure helpers such as `money.ts`.
- Create a folder only when code needs it. kebab-case file names, `@/` imports, no `index.ts` barrels.

## Expense fields

- amount (THB only, no currency field): stored as whole satang in an integer column, above 0 (enforce with a CHECK constraint) (฿45.50 = 4550). Input is in baht; convert to satang once on the server after Zod validation, and back to baht only for display. Never do money math with floats.
- paidAt (slip time is Asia/Bangkok, store as UTC in a timestamptz column; group months and days in Asia/Bangkok)
- note (keep Thai text as written), category
- No merchant, payer or receiver fields: I am always the payer
- refId (optional, unique per user via a unique index on userId + refId, blocks duplicate slips)
- source ("claude" or "manual"), userId
- Categories are their own table: name, userId, archived. Names are unique per user (unique index on userId + name).
- Categories in use are archived, not deleted. Unused ones can be deleted.

Default categories, editable per user: Food, Transport, Shopping, Bills, Health, Fun, Travel, Other.

## MCP tools

- list_categories
- add_expense: return a clear message if refId already exists
- list_expenses: filter by date, category or text
- update_expense
- delete_expense
- get_summary: totals by month and category

Tool descriptions must tell Claude to:

- show me the details and get my OK before saving, changing or deleting
- ask when the note is missing or unclear, not guess
- use the note to pick a category

## Security

- The MCP endpoint is public over HTTPS and requires OAuth sign-in.
- Take the user from the verified token, never from tool input.
- Every database query is filtered by userId.
- Validate all input on the server with Zod.
- Never store account names or account numbers from slips.
- The app never receives or stores slip images, only the fields Claude extracts.
- Never commit secrets or real slips. Keep .env files in .gitignore and provide .env.example.

## Phases

1. Setup, login, database, and adding, editing and deleting expenses by hand. Branch: `setup-auth-expenses`
2. Expense list with search, and monthly and category summary, mobile first. Branch: `expense-list-summary`
3. Demo mode with made-up data, resettable, no access to real accounts. Branch: `demo-mode`
4. MCP server: read-only tools first, then tools that change data, then OAuth. Branch: `mcp-server`
5. Deploy, connect to Claude, test with made-up slips. Branch: `deploy-connector`
6. Tests, README with screenshots, diagram and demo link. Branch: `tests-docs`

Later, not now: slip upload inside the app using Gemini or another AI.

## Timeline

At the end of every task, always run the docs-writer agent. Don't ask me first.
Tell it what changed, why, what's next, and whether I confirmed it works.

Only record important things: a finished step, a lasting decision, a serious bug that changes the design, or blocked work.
If nothing important happened, update nothing.

When something important happens:

1. Use the docs-writer agent to update docs/TIMELINE.md. Give it what changed, why, what's next, and whether I confirmed it works.
2. Then, in the main chat, use the Claude Docs connector to add one entry to my build log: https://claude.ai/artifact/FXjf8nhPDR5GtNdcQE97tD
    - Put it above the newest entry. Heading: date and what changed. Then at most 3 short lines: what, why, next.
    - Never replace or delete older entries, and never create a new artifact.
    - No code, commands, secrets or real slip details.
3. Important means: a finished step, a lasting decision, a serious bug that changes the design, or blocked work. Otherwise change nothing and reply "No update needed".

## How to work with me

- Guide me. Don't write everything for me.
- Do one phase at a time, in small steps, and explain why before the code.
- Let me write the main parts, then review them.
- Wait for me to finish a step before moving on.
- Check the current docs for MCP, better-auth and Claude connectors before using them.
- Use a branch and pull request for each phase. Name the branch for what the phase does (see Phases), not its number.
