# Workflow — Containerize & test (run the production image locally)

**Run when:** before deploying — confirm the **production image** actually works, not just `pnpm dev`. Catches
"works on my machine, breaks in the container" before it hits the server.

## Steps

```bash
# 1. Build the image (pick a Dockerfile from patterns/deploy/dockerfiles/, copied to repo root)
docker build -t my-app:test .

# 2. Run it against a throwaway Postgres on a shared network
docker network create vibe-test 2>/dev/null || true
docker run -d --name pg-test --network vibe-test \
  -e POSTGRES_USER=app -e POSTGRES_PASSWORD=app -e POSTGRES_DB=app postgres:16

# 3. Run the app container, pointed at that DB
docker run -d --name app-test --network vibe-test -p 3000:3000 \
  -e NODE_ENV=production \
  -e DATABASE_URL="postgres://app:app@pg-test:5432/app" \
  -e BETTER_AUTH_SECRET="test-secret-at-least-32-characters-long" \
  -e BETTER_AUTH_URL="http://localhost:3000" \
  my-app:test

# 4. Smoke test
sleep 3
curl -fsS http://localhost:3000/api/health        # expect 200 {"status":"ok"}
curl -fsS http://localhost:3000/                   # expect the built frontend (index.html)
```

## Pass when

- The image builds with no errors.
- Both containers stay up (`docker ps` — `app-test` not restarting/exited).
- `/api/health` returns 200 **and** `/` serves the frontend (proves Hono is serving `web/dist` in prod).

## On failure

- **Build fails:** usually a missing file in the build context (check `.dockerignore`) or a build-time env var.
  Read the failing stage.
- **Container exits immediately:** `docker logs app-test` — almost always a bad/missing env var or the server
  can't reach the DB (network name / DATABASE_URL host must be the container name `pg-test`, not `localhost`).
- **Frontend 404s but health works:** the prod static path is wrong — check the server serves `../web/dist`
  and the image copied `web/dist` (see the Dockerfile `COPY --from=build` lines).

## Teardown

```bash
docker rm -f app-test pg-test && docker network rm vibe-test
```

## Related

- `patterns/deploy/dockerfiles/` (the images), `recipes/deploy-to-a-vps.md` (the real deploy).
