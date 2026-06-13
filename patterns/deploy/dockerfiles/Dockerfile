# syntax=docker/dockerfile:1
#
# DEFAULT production image — pnpm monorepo (web + server), Hono serves the built frontend.
# This is ONE deployable: the Hono server returns the API and the static web/dist. Debian slim base =
# broadest compatibility for native deps (pg, crypto). Start here; reach for the variants only if you
# have a reason (see README.md).
#
# Build:  docker build -t my-app .
# Run:    docker run -p 3000:3000 --env-file .env my-app

FROM node:22-slim AS base
ENV PNPM_HOME=/pnpm PATH=/pnpm:$PATH
RUN corepack enable
WORKDIR /app

# ---- build: install ALL deps (dev deps are needed to build), then compile ----
FROM base AS build
COPY pnpm-lock.yaml pnpm-workspace.yaml package.json ./
COPY web/package.json ./web/
COPY server/package.json ./server/
RUN --mount=type=cache,id=pnpm,target=/pnpm/store pnpm install --frozen-lockfile
COPY . .
RUN pnpm -r build           # web → web/dist, server → server/dist

# ---- runner: production deps only + the built output -------------------------
FROM base AS runner
ENV NODE_ENV=production
COPY pnpm-lock.yaml pnpm-workspace.yaml package.json ./
COPY web/package.json ./web/
COPY server/package.json ./server/
RUN --mount=type=cache,id=pnpm,target=/pnpm/store pnpm install --frozen-lockfile --prod
COPY --from=build /app/server/dist ./server/dist
COPY --from=build /app/web/dist ./web/dist
USER node                   # don't run as root
WORKDIR /app/server         # so Hono's serveStatic("../web/dist") resolves to /app/web/dist
EXPOSE 3000
CMD ["node", "dist/index.js"]
