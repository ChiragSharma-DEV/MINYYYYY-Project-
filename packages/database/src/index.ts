/**
 * The Postgres connection, pinned to `globalThis`.
 *
 * Next bundles route handlers and page renders separately, so a module-level
 * client can be instantiated more than once per server — each opening its own
 * pool. Pinning to `globalThis` gives every module the same pool and survives
 * dev-server hot reloads.
 *
 * `DATABASE_URL` is provided by docker-compose (points at the `db` service) and
 * by `.env` for local runs. On platforms like Vercel, it must be set in the
 * project's environment variables.
 */

import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";

import * as schema from "./schema";

const globalForDb = globalThis as typeof globalThis & {
  __HackovePool?: Pool;
  __HackoveDb?: ReturnType<typeof drizzle>;
};

let connectionStringError: Error | null = null;

function getConnectionString(): string {
  const cs = process.env.DATABASE_URL;
  if (!cs) {
    if (!connectionStringError) {
      connectionStringError = new Error(
        "DATABASE_URL is required. Set it in .env or docker-compose environment (e.g. your Supabase connection string)."
      );
    }
    throw connectionStringError;
  }
  return cs;
}

function createPool() {
  return new Pool({
    connectionString: getConnectionString(),
    max: 10,
  });
}

function getPool(): Pool {
  if (!globalForDb.__HackovePool) {
    globalForDb.__HackovePool = createPool();
  }
  return globalForDb.__HackovePool;
}

function getDb() {
  if (!globalForDb.__HackoveDb) {
    globalForDb.__HackoveDb = drizzle(getPool(), { schema });
  }
  return globalForDb.__HackoveDb;
}

export const pool = new Proxy({} as Pool, {
  get(_target, prop) {
    return (getPool() as any)[prop];
  },
});

export const db = new Proxy({} as ReturnType<typeof drizzle>, {
  get(_target, prop) {
    return (getDb() as any)[prop];
  },
});

if (process.env.NODE_ENV !== "production") {
  // In dev, eagerly initialize so errors surface immediately.
  try {
    getPool();
    getDb();
  } catch {
    /* ignore — will throw on first real use */
  }
}

export * from "./schema";
export { schema };
