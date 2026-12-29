# Maintenance guide

How to run, change, deploy and look after Expi Track. For how the system is built, see [ARCHITECTURE.md](ARCHITECTURE.md).

## Contents

1. [Environments](#1-environments)
2. [Local setup](#2-local-setup)
3. [Environment variables](#3-environment-variables)
4. [Scripts](#4-scripts)
5. [Changing the database](#5-changing-the-database)
6. [Making a change](#6-making-a-change)
7. [Deploying](#7-deploying)
8. [Routine tasks](#8-routine-tasks)
9. [Cost control](#9-cost-control)
10. [Troubleshooting](#10-troubleshooting)
11. [Common changes, step by step](#11-common-changes-step-by-step)
12. [Rules that must not break](#12-rules-that-must-not-break)

## 1. Environments

```mermaid
flowchart LR
    subgraph local["Your computer"]
        dev["npm run dev<br/>localhost:3000"]
        docker[("Docker PostgreSQL<br/>port 5433")]
        envl[".env"]
    end
    subgraph gh["GitHub"]
        branch["feature branch"] -->|pull request| main["main (protected)"]
    end
    subgraph prod["Production"]
        vercel["Vercel<br/>expi-track-eight.vercel.app"]
        neon[("Neon PostgreSQL")]
        envp["Vercel environment variables"]
    end

    dev --> docker
    dev -.reads.-> envl
    local -->|git push| branch
    main -->|auto deploy| vercel
    vercel --> neon
    vercel -.reads.-> envp
    local -->|"migrate with .env.neon"| neon
```

| | Local | Production |
| --- | --- | --- |
| App | `npm run dev` | Vercel, deployed from `main` |
| Database | Docker, `docker-compose.yml`, port 5433 | Neon |
| Settings | `.env` | Vercel project → Settings → Environment Variables |
| Migrations | `npm run db:migrate` | Run from your computer with `.env.neon` (section 5) |
| Google sign-in | Redirect URI for localhost | Redirect URI for the live address |

`.env` and `.env.neon` are in `.gitignore`. Never commit them.

## 2. Local setup

You need Node.js 20 or later, and Docker.

```bash
npm install
cp .env.example .env      # then fill in the values (section 3)
docker compose up -d      # local PostgreSQL on port 5433
npm run db:migrate        # create the tables
node --env-file=.env scripts/seed.mts you@example.com   # optional: made-up expenses for an account that has signed in once
npm run dev               # http://localhost:3000
```

**To test on a phone:** run an ngrok tunnel to port 3000. `next.config.ts` already allows `*.ngrok-free.dev` and `*.ngrok-free.app` in development. Google sign-in only works on addresses listed in the Google OAuth client, so use the demo, or add the tunnel address there.

## 3. Environment variables

These are listed in `.env.example`. Set them in `.env` locally, and in Vercel for production.

| Name | What it is | Notes |
| --- | --- | --- |
| `DATABASE_URL` | PostgreSQL connection string | The app refuses to start without it |
| `BETTER_AUTH_SECRET` | 32 random bytes, base64 | Changing it signs everyone out |
| `BETTER_AUTH_URL` | The app's address, no trailing slash | Must match the address in the browser |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Google OAuth client | Google Cloud Console → APIs & Services → Credentials |
| `ALLOWED_EMAILS` | Emails that may create an account, comma separated | The app refuses to start if it's empty |
| `ANTHROPIC_API_KEY` | Claude API key | Server only. Never give it a `NEXT_PUBLIC_` name. |

After changing a variable on Vercel, redeploy so the new value takes effect.

## 4. Scripts

| Command | Does |
| --- | --- |
| `npm run dev` | Development server with Turbopack |
| `npm run build` | Production build. Run it before opening a PR. |
| `npm run start` | Serves the production build |
| `npm run lint` | ESLint, including the import-direction rule |
| `npx tsc --noEmit` | Type check |
| `npm run db:generate` | Writes a new SQL migration from `src/lib/db/schema.ts` |
| `npm run db:migrate` | Applies pending migrations to the `.env` database |
| `node --env-file=.env scripts/seed.mts <email>` | Made-up data for one local account. Safe to run twice; it replaces only its own `DEMO-` rows. |

## 5. Changing the database

```mermaid
flowchart TD
    A["Edit src/lib/db/schema.ts"] --> B["npm run db:generate"]
    B --> C["Read the new drizzle/NNNN_*.sql"]
    C --> D{"Does it do what you meant?"}
    D -- no --> A
    D -- yes --> E["npm run db:migrate (local)"]
    E --> F["Test the app locally"]
    F --> G["Commit the schema, the SQL and drizzle/meta"]
    G --> H["Before merging: migrate Neon"]
    H --> I["Merge, so Vercel deploys"]
```

**Migrate Neon before you merge.** The new code expects the new tables. If it deploys first, the pages that use them fail until the migration runs. From the project folder:

```bash
node --env-file=.env.neon node_modules/drizzle-kit/bin.cjs migrate
```

`.env.neon` holds only `DATABASE_URL` for Neon. drizzle-kit applies only the migrations Neon doesn't have yet, so running it twice is safe.

Rules:
- Never edit or delete a migration that has already run anywhere. Make a new one.
- Prefer changes that old code can live with: add a column as nullable or with a default, then use it in a later deploy.
- **Renaming or dropping something takes two deploys:** first stop using it in code, then remove it.
- If `db:generate` creates a migration you didn't expect, delete the new `.sql` file and its `drizzle/meta` snapshot before running anything.
- To check the schema without changing files, ask the `schema-helper` agent.

## 6. Making a change

1. Branch from `main`, named for what the change does, for example `category-page`. `main` is protected, so changes reach it only through a pull request.
2. Keep the import rule: **app → features → shared**. A feature never imports another feature. If two features need the same UI, put it in `src/components/`. If they need the same logic, put it in `src/utils/` or `src/lib/`.
3. Keep each action's Zod schema, server function and type together in its feature.
4. Before opening the PR, run:

   ```bash
   npx tsc --noEmit
   npm run lint
   npm run build
   ```

5. Test on a real iPhone for anything visual or touch-related. Desktop emulation misses safe areas, tap delay and keyboard behaviour.
6. Use the `code-reviewer` agent for a bug and security review.
7. Open the PR, then merge. Merging deploys.

## 7. Deploying

```mermaid
sequenceDiagram
    actor You
    participant GH as GitHub
    participant V as Vercel
    participant N as Neon

    You->>GH: Push branch, open PR
    GH->>V: Preview deployment (optional check)
    opt The PR adds a migration
        You->>N: migrate with .env.neon
    end
    You->>GH: Merge into main
    GH->>V: Production build and deploy
    You->>V: Open the live site, check the changed pages
```

**After deploying, check the live site:**
- The landing page loads, and the demo starts and shows data.
- Signing in with Google works.
- The pages you changed work on your phone.
- Slip reading, if you touched it: read one made-up slip.

**Rolling back:** in Vercel → Deployments, pick the last good deployment and choose **Promote to Production**. Code rolls back; the database doesn't. If the bad deploy ran a migration, the old code must still work with the new tables. That's why migrations should only add things (section 5).

## 8. Routine tasks

| How often | Task | How |
| --- | --- | --- |
| On each alert | Security updates | GitHub → Security → Dependabot. Update the package on a branch, run the checks, then merge. |
| Monthly | Claude spend | Claude Console → Usage. Compare it with the spend limit. |
| Monthly | Database size and connections | Neon dashboard → Monitoring |
| Monthly | Errors | Vercel → Logs. Filter for 500s from `/api/slips/read` and server actions. |
| Every few months | Dependency updates | `npm outdated`; update one group at a time (Next, better-auth, drizzle, Anthropic SDK), and read each changelog first |
| When Google warns | OAuth client | Google Cloud Console. Keep the redirect URIs for localhost and the live address. |
| When a model is retired | Slip model | Change `SLIP_MODEL` in `src/lib/claude.ts`, then test with made-up slips |

Expired demo accounts need no task: they're removed when the next demo starts.

## 9. Cost control

The only paid call is Claude. These layers stop it running away:

```mermaid
flowchart LR
    A["Upload"] --> B{"Demo user?"}
    B -- yes --> X["Refused, no call"]
    B -- no --> C{"Under 60 reads<br/>in 24 h?"}
    C -- no --> Y["Refused, 429"]
    C -- yes --> D["Claude call<br/>512 tokens max, 1 retry"]
    D --> E{"Console spend limit"}
```

- To change the daily cap, edit `DAILY_SLIP_READS` in `src/features/slips/slip-quota.ts`.
- Keep a monthly spend limit set in the Claude Console. It's the final backstop if everything else fails.
- To turn slip reading off completely, remove `ANTHROPIC_API_KEY` from Vercel and redeploy. Each read then shows an error and nothing is billed. Manual entry still works.

## 10. Troubleshooting

| Symptom | Likely cause | Fix |
| --- | --- | --- |
| App won't start: "DATABASE_URL is not set" | Missing `.env` | `cp .env.example .env` and fill it in |
| App won't start: "ALLOWED_EMAILS is not set" | Empty allow list | Add your Google email |
| Local database refuses connections | Docker isn't running | `docker compose up -d`; check port 5433 |
| A page fails right after a deploy | A migration wasn't run on Neon | Run the Neon migrate command (section 5) |
| Google says `redirect_uri_mismatch` | The address isn't in the OAuth client | Add `<address>/api/auth/callback/google` in Google Cloud Console |
| Sign-in works, then you're signed out at once | `BETTER_AUTH_URL` doesn't match the address in the browser | Set it to the exact address, with no trailing slash |
| "Sign-ups are closed" for your own email | The email isn't in `ALLOWED_EMAILS` | Add it, check the spelling, redeploy |
| Every slip says it couldn't be read | Missing or wrong API key, or no credit | Check `ANTHROPIC_API_KEY` on Vercel, and the Console's billing |
| "You've read 60 slips in the last 24 hours" | The daily cap | Wait, or raise `DAILY_SLIP_READS` |
| "This request didn't come from Expi Track" | The slip route was called from another origin | Expected for other sites. Locally, open the app on the same address you're calling. |
| "Lots of people are trying the demo right now" | 30 demos started this hour | Wait for the hour to pass |
| A slip shows "already saved" | Its refId matches a saved expense | Expected. To save it anyway, delete the old expense first. |
| Neon "too many connections" | Many functions warm at once | Use Neon's pooled connection string (`-pooler` host) |
| Phone layout looks wrong but desktop is fine | Safe areas, keyboard or tap behaviour | Test on the device, with Safari Web Inspector |

## 11. Common changes, step by step

**Add a field to expenses:**
1. Add the column in `src/lib/db/schema.ts`, nullable or with a default.
2. Generate the migration and migrate locally (section 5).
3. Add the field to `expenseInputSchema` in `src/features/expenses/expense-input.ts`, so manual and slip saves both validate it.
4. Update `create-expense.ts`, `update-expense.ts`, `save-slip-expenses.ts` and the queries that select it.
5. Update the form fields in `src/app/(app)/_components/expense-form-fields.tsx`.
6. If Claude should read it, add it to the output schema and prompt in `read-slip.ts` and to `slip-result.ts`. Never add a field for names, account numbers, phone numbers or addresses.

**Change the default categories:**
1. Edit `src/utils/default-categories.ts` and `SAMPLE_CATEGORIES` in `src/features/demo/sample-expenses.ts`.
2. Give a new name its icon and colours in `src/app/(app)/_components/category-icon.tsx` and `globals.css` (`--cat-*`). A name without them falls back to Other's grey look.
3. Existing accounts only change through a data migration. `drizzle/0007_sport-category.sql` is the pattern: it renames an unused category, archives a used one so its expenses keep their label, and adds the new one.

**Replace or remove the slip reader:**
- `readSlip()` in `src/features/slips/read-slip.ts` is the only place that talks to Claude. Anything that returns a `SlipReadResult` (`slip-result.ts`) can take its place, and the review list and save stay the same.
- A "paste JSON" import would parse the pasted text into the same result and add rows to the same review list.

**Change a limit or cap:** see the table in [ARCHITECTURE.md § Limits and costs](ARCHITECTURE.md#9-limits-and-costs) for each value's file.

**Add a new feature folder:** create `src/features/<name>/`. The ESLint zones in `eslint.config.mjs` are built from the folder list, so a new feature is covered automatically. Don't import another feature from it.

## 12. Rules that must not break

Check these in every review. They come from `CLAUDE.md`.

- The user comes from the server session, never from request input.
- Every query filters by `user_id`.
- All input is validated on the server with Zod.
- Money is whole satang integers; there's no float maths on money.
- Times are stored in UTC and grouped in Asia/Bangkok.
- Slip images are never stored or logged, and are sent only to the Claude API.
- No names, account numbers, phone numbers or addresses from slips or order screens are stored.
- Demo users never trigger a paid call: check `isDemoUser()`.
- The Claude API key stays on the server.
- Secrets and real slips are never committed.
