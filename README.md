<div align="center">

<img src="docs/readme/logo.svg" alt="" width="88" height="88">

# Expi Track

**Snap your Thai bank slips. Your spending adds itself up.**

A mobile-first expense tracker that reads Thai bank slips and Shopee orders with Claude, lets you check them, and saves them in one tap.

[**Open the live app →**](https://expi-track-eight.vercel.app) &nbsp;·&nbsp; Try the demo: made-up data, no sign-in

<br>

<img src="docs/readme/hero.png" alt="Expi Track on three phones: the monthly summary with its spending limit, the landing page, and the expense list in dark mode" width="100%">

</div>

<br>

## From slips to expenses

<table>
<tr>
<td width="42%" align="center">
<img src="docs/readme/slip-flow.gif" alt="Picking four slips: each shows Reading, then fills in its amount, category, date and note; Save 4 slips saves them" width="300">
</td>
<td>

**1. Pick slips.** Choose up to 20 bank slips or Shopee order screenshots from your photo library, or take a photo.

**2. Claude reads them.** Each slip is read on its own, three at a time, so one blurry photo never holds up the rest. Thai memos come back in plain English ("ข้าวมันไก่" becomes *Chicken rice*), and the category is picked from your own list. For a Shopee order, only the Order Total counts, after discounts and shipping, and the Order ID stops it being saved twice.

**3. You check them.** Every field can be edited. Anything Claude couldn't read clearly is left empty and marked, never guessed.

**4. Save them all.** One tap saves the whole list. A slip that's already saved is skipped and reported, never added twice.

</td>
</tr>
</table>

## Made for the phone

<table>
<tr>
<td align="center" width="25%"><img src="docs/readme/home.png" alt="Home: this month's total, what's left of the monthly limit, a daily dot chart and spending by category" width="200"><br><sub><b>Home</b><br>The month and your limit at a glance</sub></td>
<td align="center" width="25%"><img src="docs/readme/expenses.png" alt="Expenses: grouped by day, with search and category filters" width="200"><br><sub><b>Expenses</b><br>Search, filter by category or day</sub></td>
<td align="center" width="25%"><img src="docs/readme/slip-review.png" alt="Read slips: each slip as an editable row" width="200"><br><sub><b>Read slips</b><br>Review before anything is saved</sub></td>
<td align="center" width="25%"><img src="docs/readme/add-expense.png" alt="Add expense sheet with amount, category, time and note" width="200"><br><sub><b>Add by hand</b><br>For cash; swipe down to close</sub></td>
</tr>
</table>

<table>
<tr>
<td align="center" width="50%"><img src="docs/readme/home-dark.png" alt="Home in dark mode" width="200"></td>
<td align="center" width="50%"><img src="docs/readme/expenses-dark.png" alt="Expenses in dark mode" width="200"></td>
</tr>
<tr><td colspan="2" align="center"><sub><b>Dark mode</b>: follows your phone, or choose Light or Dark</sub></td></tr>
</table>

## Private by design

- **Slip photos are never stored.** They're read in memory, sent only to Claude, and dropped. Only the details you confirm are saved.
- **No names, account numbers or addresses.** The app never asks Claude for them, not even the name, phone number or delivery address on a Shopee order, and a note that looks like an account number is discarded.
- **Your data is yours.** Every query is tied to your own account; sign-in is Google only, and new accounts are invite-only.
- **The demo is separate.** Each visitor gets a private, temporary account with made-up data, deleted after 24 hours. It never calls the AI.

## Built with

<p>
<img alt="Next.js" src="https://img.shields.io/badge/Next.js-000000?logo=nextdotjs&logoColor=white">
<img alt="React" src="https://img.shields.io/badge/React-149ECA?logo=react&logoColor=white">
<img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white">
<img alt="Tailwind CSS" src="https://img.shields.io/badge/Tailwind_CSS-06B6D4?logo=tailwindcss&logoColor=white">
<img alt="PostgreSQL" src="https://img.shields.io/badge/PostgreSQL-4169E1?logo=postgresql&logoColor=white">
<img alt="Drizzle ORM" src="https://img.shields.io/badge/Drizzle_ORM-C5F74F?logo=drizzle&logoColor=black">
<img alt="Claude" src="https://img.shields.io/badge/Claude_Haiku_5.5-D97757?logo=claude&logoColor=white">
<img alt="Vercel" src="https://img.shields.io/badge/Vercel-000000?logo=vercel&logoColor=white">
</p>

Next.js App Router with React and TypeScript, styled with Tailwind. PostgreSQL through Drizzle ORM, hosted on Neon. better-auth for Google sign-in and anonymous demo accounts. Claude Haiku 5.5 reads slips through the Anthropic SDK with structured output, and Zod checks everything on the server.

## Run it locally

You need Node.js 20+ and Docker.

```bash
npm install
cp .env.example .env    # then fill in the values
docker compose up -d    # local PostgreSQL
npm run db:migrate
npm run dev             # http://localhost:3000
```

## Docs

- [System analysis](docs/ARCHITECTURE.md): how it's built, data model, flows, security, with diagrams.
- [Maintenance guide](docs/MAINTENANCE.md): setup, migrations, deploys, routine tasks, troubleshooting.

---

<div align="center">
<sub>Made by <a href="https://github.com/ThThit">@ThThit</a> · a personal portfolio project<br>
© 2026 ThThit. All rights reserved.</sub>
</div>
