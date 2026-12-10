#!/bin/sh
# Container entrypoint: bring the portal up, seeded, in one shot.
#
#   1. wait for the database (DATABASE_URL) to accept connections
#   2. push the Drizzle schema (creates tables)
#   3. seed from fixtures.json (writes .hackove.toml to the repo root)
#   4. start the standalone Next server on :8080
#
# DATABASE_URL points to your Supabase Postgres instance.
set -e

echo "[entrypoint] waiting for database at ${DATABASE_URL:-<unset>} ..."

# Extract host and port from DATABASE_URL for pg_isready-style waiting.
# We just poll with a pg Client until it connects.
tries=0
until bun -e "const{Client}=require('pg');const c=new Client(process.env.DATABASE_URL);c.connect().then(()=>{c.end();process.exit(0)}).catch(()=>process.exit(1))" 2>/dev/null; do
  tries=$((tries + 1))
  if [ "$tries" -ge 60 ]; then
    echo "[entrypoint] database did not become ready in time" >&2
    exit 1
  fi
  sleep 1
done
echo "[entrypoint] database is ready"

echo "[entrypoint] applying pending database migrations ..."
bun run /repo/packages/database/src/migrate.ts

echo "[entrypoint] seeding from fixtures.json ..."
bun /repo/apps/hackove/.next/seed-bundle.js

APP_DIR=/repo/apps/hackove
echo "[entrypoint] starting portal on :8080 ..."
# Run the standalone server produced by `next build` (output: "standalone").
exec bun "$APP_DIR/server.js"
