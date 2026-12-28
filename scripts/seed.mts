// HARDCODED DATA, made up. Local development seed only.
//
// Fills one existing user's account with fake expenses for the current Bangkok month
// (up to today) and the three months before it, about 50 expenses in a full month.
// The rows come from src/features/demo/sample-expenses.ts, the same ones demo mode uses.
//
//   node --env-file=.env scripts/seed.mts <email>
//   node scripts/seed.mts --dry-run          (prints the totals, no database)
//
// Safe to run twice: it deletes only that user's rows whose ref_id starts with DEMO-
// and inserts them again. Hand-entered expenses are never touched.
//
// Runs on Node's type stripping: erasable TypeScript only. The one import from src/
// names its file with .ts, because Node doesn't guess extensions.

import pg from "pg";
import {
  buildSampleExpenses,
  checkSampleExpenses,
  SAMPLE_CATEGORIES,
  type SampleExpense,
} from "../src/features/demo/sample-expenses.ts";

const DEFAULT_CATEGORIES = SAMPLE_CATEGORIES;
type SeedRow = SampleExpense;

function formatBaht(satang: number): string {
  const baht = Math.trunc(satang / 100);
  const rest = String(satang % 100).padStart(2, "0");
  return `฿${baht.toLocaleString("en-US")}.${rest}`;
}

function printSummary(rows: SeedRow[]): void {
  const months = new Map<string, { count: number; total: number }>();
  for (const r of rows) {
    const key = r.dayKey.slice(0, 7);
    const m = months.get(key) ?? { count: 0, total: 0 };
    m.count += 1;
    m.total += r.amount;
    months.set(key, m);
  }
  for (const [key, m] of months) {
    console.log(`  ${key}: ${m.count} rows, ${formatBaht(m.total)}`);
  }
  console.log(`  all: ${rows.length} rows`);
}

// ---------- database ----------

function assertLocalDatabase(): string {
  const raw = process.env.DATABASE_URL;
  if (!raw) fail("DATABASE_URL is not set. Run with: node --env-file=.env scripts/seed.mts <email>");
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    fail("DATABASE_URL is not a valid URL.");
  }
  // pg lets ?host= (or ?hostaddr=) in the query replace the host, so a URL that reads
  // as localhost could still connect somewhere else. Refuse those outright.
  if (url.searchParams.has("host") || url.searchParams.has("hostaddr")) {
    fail("Refusing to seed: DATABASE_URL sets host in its query string.");
  }
  const host = url.hostname;
  if (host !== "localhost" && host !== "127.0.0.1") {
    fail("Refusing to seed: DATABASE_URL does not point at localhost or 127.0.0.1.");
  }
  return raw;
}

function fail(message: string): never {
  console.error(message);
  process.exit(1);
}

async function seed(email: string, rows: SeedRow[]): Promise<void> {
  const connectionString = assertLocalDatabase();
  const client = new pg.Client({ connectionString });
  await client.connect();
  try {
    const found = await client.query<{ id: string }>(
      `select id from "user" where lower(email) = lower($1) limit 1`,
      [email],
    );
    const userId = found.rows[0]?.id;
    if (!userId) fail("No user with that email. Sign in to the app once first, then rerun.");

    await client.query("begin");

    await client.query(
      `insert into categories (user_id, name)
       select $1, unnest($2::text[])
       on conflict do nothing`,
      [userId, [...DEFAULT_CATEGORIES]],
    );
    const cats = await client.query<{ id: string; name: string }>(
      `select id, name from categories where user_id = $1 and lower(name) = any($2::text[])`,
      [userId, DEFAULT_CATEGORIES.map((n) => n.toLowerCase())],
    );
    const idByName = new Map<string, string>();
    for (const c of cats.rows) idByName.set(c.name.toLowerCase(), c.id);

    const deleted = await client.query(
      `delete from expenses where user_id = $1 and ref_id like 'DEMO-%'`,
      [userId],
    );

    const BATCH = 200;
    for (let i = 0; i < rows.length; i += BATCH) {
      const batch = rows.slice(i, i + BATCH);
      const values: unknown[] = [];
      const tuples = batch.map((r, j) => {
        const categoryId = idByName.get(r.category.toLowerCase());
        if (!categoryId) throw new Error(`Missing category ${r.category}`);
        values.push(userId, r.amount, r.paidAt, r.note, categoryId, r.refId, r.source);
        const b = j * 7;
        return `($${b + 1}, $${b + 2}, $${b + 3}, $${b + 4}, $${b + 5}, $${b + 6}, $${b + 7})`;
      });
      await client.query(
        `insert into expenses (user_id, amount, paid_at, note, category_id, ref_id, source)
         values ${tuples.join(", ")}`,
        values,
      );
    }

    await client.query("commit");
    console.log(`Removed ${deleted.rowCount ?? 0} old DEMO- rows, inserted ${rows.length}.`);
  } catch (error) {
    await client.query("rollback").catch(() => {});
    throw error;
  } finally {
    await client.end();
  }
}

// ---------- main ----------

async function main(): Promise<void> {
  const args = process.argv.slice(2);
  const dryRun = args.includes("--dry-run");
  const email = args.find((a) => !a.startsWith("--"));

  const rows = buildSampleExpenses(new Date());
  checkSampleExpenses(rows);

  if (dryRun) {
    console.log("Dry run, nothing written:");
    printSummary(rows);
    return;
  }
  if (!email || !email.includes("@")) fail("Usage: node --env-file=.env scripts/seed.mts <email>");

  await seed(email, rows);
  console.log("Seeded:");
  printSummary(rows);
}

main().catch((error: unknown) => {
  console.error("Seed failed:", error instanceof Error ? error.message : error);
  process.exit(1);
});
