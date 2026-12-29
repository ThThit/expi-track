import "server-only";
import { attachDatabasePool } from "@vercel/functions";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as authSchema from "./auth-schema";
import * as appSchema from "./schema";

if (!process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL is not set. Copy .env.example to .env.");
}

// One pool per server instance, reused by every request it handles.
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  // Idle connections close after 5 s, so a paused function doesn't hold Neon's slots.
  idleTimeoutMillis: 5_000,
});

// On Vercel, closes idle connections before the function is paused. Does nothing elsewhere.
attachDatabasePool(pool);

export const db = drizzle({ client: pool, schema: { ...authSchema, ...appSchema } });
