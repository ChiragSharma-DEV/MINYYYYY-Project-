/**
 * The Postgres connection, pinned to `globalThis`.
 *
 * Next bundles route handlers and page renders separately, so a module-level
 * client can be instantiated more than once per server — each opening its own
 * pool. Pinning to `globalThis` gives every module the same pool and survives
 * dev-server hot reloads.
 *
 * `DATABASE_URL` is provided by docker-compose (points at the `db` service) and
 * by `.env` for local runs.
 */

import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";

import * as schema from "./schema";

const globalForDb = globalThis as typeof globalThis & {
  __HackovePool?: Pool;
};

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error(
    "DATABASE_URL is required. Set it in .env or docker-compose environment (e.g. your Supabase connection string)."
  );
}

export const pool =
  globalForDb.__HackovePool ??
  new Pool({
    connectionString,
    max: 10,
  });

if (process.env.NODE_ENV !== "production") {
  globalForDb.__HackovePool = pool;
}

export const db = drizzle(pool, { schema });

export * from "./schema";
export { schema };
