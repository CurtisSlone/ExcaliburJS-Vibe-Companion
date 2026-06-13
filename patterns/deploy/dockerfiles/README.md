# Dockerfiles (Stage 9)

Production Docker images for the pnpm monorepo (`web` + `server`). All authored from standard multi-stage
practice for this stack. Pick **one** — start with the default.

| File | When to use | Base | Notes |
|---|---|---|---|
| `Dockerfile` | **Default — start here** | `node:22-slim` (Debian) | One deployable: Hono serves API + `web/dist`. Broadest native-dep compatibility. |
| `Dockerfile.alpine` | You want a smaller image | `node:22-alpine` | musl libc — usually fine; uncomment build-tools if a native dep must compile. |
| `Dockerfile.distroless` | Hardened / minimal attack surface | `distroless/nodejs22` | No shell (can't `docker exec` a shell). Prod deps copied in. |
| `Dockerfile.api-only` | Frontend hosted separately (CDN/static host) | `node:22-slim` | Builds only the server; you must configure CORS for the frontend origin. |

All four share the same shape: **build stage** (install all deps, compile) → **runner stage** (production
deps only + built output, non-root `node` user). The default three serve `web/dist` from Hono so the whole
app is one container; `api-only` is the split topology.

## Topology — one image vs. split

- **One deployable (default/alpine/distroless):** Hono returns both the API and the static frontend. Simplest
  to deploy and reason about — matches the scaffold and the journey. One droplet, one container.
- **Split (api-only):** frontend on a CDN, API in this container. More moving parts; only worth it if you
  specifically need CDN edge caching for the frontend. Remember CORS + `credentials: "include"`.

## Use it

```bash
docker build -t my-app .                       # uses ./Dockerfile
docker build -f vibe-companion/patterns/deploy/dockerfiles/Dockerfile.alpine -t my-app .
docker run -p 3000:3000 --env-file .env my-app
```

Copy the chosen file to your repo root as `Dockerfile`, and copy `.dockerignore` next to it (keeps the build
context small and secrets out of the image). `BETTER_AUTH_SECRET`, `DATABASE_URL`, etc. come from
`--env-file .env` (or the server's environment in production) — **never** baked into the image.

## Assumptions (adjust if your layout differs)

- pnpm workspace with `web/` and `server/` packages; `server` builds to `server/dist`, `web` to `web/dist`.
- The server entry is `server/dist/index.js` and, in prod, serves `../web/dist` (so it runs from
  `/app/server`). If your build output paths differ, fix the `COPY --from=build` lines and `CMD`.
