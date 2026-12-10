# syntax=docker/dockerfile:1

# ---------------------------------------------------------------------------
# Hackove portal image.
# ---------------------------------------------------------------------------

FROM oven/bun:1.3.14 AS base
WORKDIR /repo

# --- build: install the full workspace and compile the Next app.
FROM base AS build
COPY package.json bun.lock ./
COPY apps/hackove/package.json apps/hackove/package.json
COPY packages/config/package.json packages/config/package.json
COPY packages/ui/package.json packages/ui/package.json
COPY packages/database/package.json packages/database/package.json
RUN --mount=type=cache,id=bun-install-cache,target=/root/.bun/install/cache \
	bun install --frozen-lockfile
COPY . .
RUN --mount=type=cache,id=next-build-cache,target=/repo/apps/hackove/.next/cache \
	cd /repo/apps/hackove && bunx --bun next build --webpack
RUN cd /repo/apps/hackove && bun build src/lib/db/seed.ts --target=bun --packages=bundle --outfile .next/seed-bundle.js

# --- runtime: everything needed to push schema, seed, and serve
FROM base AS runtime
ENV NODE_ENV=production
ENV PORT=8080
ENV HOSTNAME=0.0.0.0

COPY --from=build /repo/apps/hackove/.next/standalone/apps/hackove ./apps/hackove
COPY --from=build /repo/node_modules ./node_modules
COPY --from=build /repo/packages/database/src ./packages/database/src
COPY --from=build /repo/packages/database/drizzle ./packages/database/drizzle
COPY --from=build /repo/packages/database/drizzle.config.ts ./packages/database/drizzle.config.ts
COPY --from=build /repo/packages/database/package.json ./packages/database/package.json
COPY --from=build /repo/packages/database/node_modules ./packages/database/node_modules
RUN mkdir -p ./node_modules/@hackove \
	&& ln -s ../../packages/database ./node_modules/@hackove/database
COPY --from=build /repo/apps/hackove/src ./apps/hackove/src
COPY --from=build /repo/apps/hackove/package.json ./apps/hackove/package.json
COPY --from=build /repo/apps/hackove/tsconfig.json ./apps/hackove/tsconfig.json
COPY --from=build /repo/apps/hackove/.next/static ./apps/hackove/.next/static
COPY --from=build /repo/apps/hackove/.next/seed-bundle.js ./apps/hackove/.next/seed-bundle.js
COPY --from=build /repo/apps/hackove/public ./apps/hackove/public
COPY --from=build /repo/packages/ui ./packages/ui
COPY --from=build /repo/fixtures.json ./fixtures.json

WORKDIR /repo/apps/hackove
EXPOSE 8080

COPY apps/hackove/docker-entrypoint.sh /usr/local/bin/hackove-entrypoint.sh
RUN sed -i 's/\r$//' /usr/local/bin/hackove-entrypoint.sh \
	&& chmod +x /usr/local/bin/hackove-entrypoint.sh
ENTRYPOINT ["/usr/local/bin/hackove-entrypoint.sh"]
