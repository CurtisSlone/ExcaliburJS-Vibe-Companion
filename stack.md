# The Stack This Companion Assumes

Everything here — patterns, snippets, recipes — assumes one opinionated stack. It's deliberately narrow so
you can go deep instead of drowning in choices. You can branch later, once you can articulate why.

| Layer | Pick | Why this one |
|---|---|---|
| Editor | **VSCode** (Windows: WSL2 + Remote-WSL) | Free, standard. WSL2 kills "works on mac, breaks on Windows." |
| AI assistant | **Claude Code** (Cursor/Copilot/Continue OK) | Matches "you own the loop." Principles transfer. |
| Game engine | **Excalibur.js** (+ TypeScript + Vite) | TS-native 2D engine: Engine/Scene/Actor, physics, input, audio built in. You learn game architecture, not canvas plumbing. BSD-2. |
| HUD / menus | **Plain DOM + Tailwind overlay** — *no React in the game package* | React's reconciliation fights the game loop. Simulation state ≠ UI state. |
| Maps / assets | **Tiled** (+ `@excaliburjs/plugin-tiled`) · `assets/` inbox | A real level editor; assets workflow via `sort-assets.sh`. |
| Multiplayer | **Colyseus** | TS, room-based, **authoritative server by design**, delta state sync (`@colyseus/schema`), matchmaking included, self-hosts in Docker. The server owns the truth; clients render it. |
| REST API | **Hono + TypeScript** | Auth, saves, leaderboards. One language end to end. |
| Database | **PostgreSQL + Drizzle ORM** | Players, saves, match history, generated-content cache. Real Postgres from day one. |
| Local AI | **Ollama** behind a **server-side AI gateway** | Run a model you own; keys and rate limits live on the server, never in the browser. |
| Hosting | **DigitalOcean** (VPS) + **Terraform** + **Docker** + nginx (with WebSocket upgrade) | Real server, real domain, ~$4–12/mo. |
| Tooling | **Git + GitHub · pnpm · Biome · vitest · direnv + `.env`** | Stricter, faster, fewer tools. |
| Auth | **Session-based** (better-auth), session checked on the WebSocket handshake too | Sessions over JWT for a first product; one auth story for REST *and* realtime. |

## Notes

- **One language end to end.** TypeScript in the game, the server, and the rooms. No plain JavaScript.
- **The server owns the truth.** Game state lives in the Colyseus room; clients send *intents*, the server
  validates and broadcasts. Never trust the client with score, position authority, or inventory.
- **Simulation separate from rendering.** Game logic as pure, testable functions; Excalibur Actors render
  the result. This is what makes `vitest` useful in a game.
- **AI calls go through the gateway.** The browser never holds a model API key. Local dev runs Ollama;
  production can point the same gateway at a hosted model.
- **Self-host where it matters.** A real VPS over a magic deploy button — when it breaks, you know where
  to look.

## When *not* to follow it

When you're solving a problem where one of these picks is genuinely wrong **and you can say why**. For the
first year or two of serious work, that's rare. By the time it isn't, you'll have the depth to decide.

> This is the companion's opinionated-stack reference — the single source for what to build with.
