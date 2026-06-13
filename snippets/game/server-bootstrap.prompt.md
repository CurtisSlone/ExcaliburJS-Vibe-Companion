# Adapt-it prompt — One-port Hono + Colyseus server bootstrap

Run this with your assistant to graft `server-bootstrap.ts` into your project instead of pasting it blind.

---

**Prompt:**

> Add the one-port server bootstrap from `vibe-companion/snippets/game/server-bootstrap.ts` as my game
> server entry (`server/src/index.ts` — or wherever my server package's entry lives; check first).
> - Wire it to MY room class: replace `GameRoom` with my actual authoritative room and fix the import path.
>   If I don't have a room yet, use the `patterns/multiplayer/colyseus-room/` pattern to create one first.
> - Keep BOTH protocols on one server: Hono via `getRequestListener(app.fetch)` into a single
>   `createServer`, and `WebSocketTransport({ server })` so REST and WS share the port. Do not spin up a
>   second HTTP server or a second port.
> - Check my `package.json` dependencies. I must depend on **`@colyseus/core`**, `@colyseus/ws-transport`,
>   `@colyseus/schema` (^3), `@hono/node-server`, and `hono` — NOT the `colyseus` meta-package. If I have
>   `colyseus` installed, tell me before changing anything (see the verify list for why).
> - Point the `.env` load at my real env file location, and confirm `PORT` resolves where I expect.
> - Mount any REST routes I already have onto the `app` instance; don't drop them.

**What to verify after:**

- **One port, two protocols.** `curl http://localhost:3000/api/health` returns `{"status":"ok"}` AND a
  Colyseus client can `joinOrCreate` on the same port. If WS connects but `/api/health` 404s (or vice
  versa), you've split them across two servers — they must share the one `createServer`.
- **You depend on `@colyseus/core`, not `colyseus`.** The `colyseus` meta-package pulls in a uWebSockets
  transport built from a **git** dependency — slow/flaky installs and a native build step you don't want.
  `@colyseus/core` + `@colyseus/ws-transport` is the lean, pure-Node path. Run `npm ls colyseus`; it should
  be empty.
- **`process.loadEnvFile` resolves your real `.env`.** Log `process.env.PORT` on boot. Node must be ≥20.12
  for `loadEnvFile` to exist; if it's missing, you're on an old Node — upgrade rather than re-adding
  `dotenv`.
- **`gameServer.define(name, …)` matches the name your client joins.** A typo here is a silent "room not
  found" on the client.
