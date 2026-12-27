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
- MongoDB with Mongoose
- better-auth for login, Google sign-in only
- Official MCP TypeScript SDK for the connector

## Expense fields

- amount (THB only, no currency field): stored as whole satang, an integer above 0 (฿45.50 = 4550). Input is in baht; convert to satang once on the server after Zod validation, and back to baht only for display. Never do money math with floats.
- paidAt (slip time is Asia/Bangkok, store as UTC; group months and days in Asia/Bangkok)
- note (keep Thai text as written), category
- No merchant, payer or receiver fields: I am always the payer
- refId (optional, unique per user, blocks duplicate slips)
- source ("claude" or "manual"), userId
- Categories are their own collection: name, userId, archived. Names are unique per user.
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
- Never commit secrets or real slips. Keep .env files in .gitignore and provide .env.example.

## Phases

1. Setup, login, database, and adding, editing and deleting expenses by hand
2. Expense list with search, and monthly and category summary, mobile first
3. Demo mode with made-up data, resettable, no access to real accounts
4. MCP server: read-only tools first, then tools that change data, then OAuth
5. Deploy, connect to Claude, test with made-up slips
6. Tests, README with screenshots, diagram and demo link

Later, not now: slip upload inside the app using Gemini or another AI.

## How to work with me

- Guide me. Don't write everything for me.
- Do one phase at a time, in small steps, and explain why before the code.
- Let me write the main parts, then review them.
- Wait for me to finish a step before moving on.
- Check the current docs for MCP, better-auth and Claude connectors before using them.
- Use a branch and pull request for each phase.
