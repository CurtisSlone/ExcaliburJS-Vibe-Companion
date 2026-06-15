# Recipe — Ship a Game (the master journey)

This is the spine. It takes a vibe coder from an idea to a deployed multiplayer browser game on the
opinionated stack, in order. Each stage produces a **code artifact** *and* a **living doc** (generated from
the real code, so it can't drift). Walk the stages in sequence — the dependencies are real.

> **How to use this with your assistant:** tell it *"Let's build a game — start the Vibe Engineering build
> journey."* It works one stage at a time, finishes each with its documentation substep, and only moves on
> when the stage's verify checklist passes. Ask *"what's next?"* anytime to resume.

The journey's worked example is a **top-down multiplayer arena with a dungeon-master AI** — small enough to
finish, big enough to hit every stage. Swap in your own game; the stages don't change.

---

## Stage 0 — Set up the workbench *(prerequisite, one-time)*

- **Goal:** a working dev environment on the stack.
- **How:** ✅ `setup/setup-workbench.sh` — idempotent (macOS / Linux / WSL2); `--check` to verify.
- **Verify:** `bash vibe-companion-games/setup/setup-workbench.sh --check` reports all green.

---

## Stage 1 — Define the game *(design)*

- **Goal:** pin down the **core loop** in one sentence ("dodge, shoot, collect, repeat"), the win/lose
  condition, and an explicit *not-list* (no crafting, no story mode, no mobile — yet).
- **Produces:** a `CLAUDE.md` spec homebase in the student's repo.
- **Documentation (automatic):** `docs/README.md` — what the game is, for someone who's never seen it.
- **Verify:** the core loop fits in one sentence. The not-list is longer than the feature list.

---

## Stage 2 — Scaffold the skeleton *(build)*

- **Goal:** the empty stack wired together: `game/` (Vite + Excalibur + TS, Tailwind HUD overlay) +
  `server/` (Colyseus + Hono + TS), Postgres in Docker, `docs/` and `assets/` folders.
- **How:** `scaffold/scaffold-skeleton.sh` *(being adapted from the SaaS scaffold — see PLAN; until then,
  scaffold by hand from `stack.md` with your assistant)*.
- **Security checkpoint:** `.env` gitignored; `.env.example` committed with placeholders.
- **Documentation (automatic):** `docs/architecture.md` — game/server/db diagram + "run it locally."
- **Verify:** `pnpm dev` shows an empty Excalibur scene at 60fps; `/api/health` returns 200; no secrets in git.

---

## Stage 3 — The core loop *(build — fun before features)*

- **Goal:** one player Actor, input handling, one mechanic, one fail state. **Make it fun for 60 seconds.**
- **Why this early:** vibe-coded games die from asset shopping and systems-building before the loop is fun.
  Rule 11: no inventory, no skill tree, no settings menu until this stage's verify passes.
- **Architecture rule:** simulation as pure functions, Actors render the result — that's what makes the
  logic testable (`workflows/test.md`).
- **Combat loop?** If your mechanic is fighting: ✅ `patterns/game/melee-combat/` (attacks as a
  windup→strike→recover phase machine, interruptible, server-authoritative) + `reference/enemy-ai-as-geometry.md`
  (the chasing/stalking foe — geometry + a mood FSM, no AI call). Tune the feel in `workflows/playtest.md`.
- **Documentation (automatic):** `docs/game-design.md` — the loop, the mechanic, the fail state.
- **Verify:** `workflows/playtest.md` — a stranger plays 60 seconds without instructions and wants another
  round. Honest pass/fail.

---

## Stage 4 — Scenes & assets *(build)*

- **Goal:** real sprites, a Tiled map, sound; a menu → game → game-over scene flow.
- **How:** `@excaliburjs/plugin-tiled` for maps; drop raw files in `assets/`, then `recipes/manage-assets.md`
  (`scaffold/sort-assets.sh` + judgment) files them into the game.
- **Game-world patterns:** ✅ animate characters with `patterns/game/animated-sprite/` (idle/walk + one-shot
  attacks); build a multi-area world (overworld + caves/buildings + doorways) with
  `patterns/game/world-areas/`; render each area's tiles with `snippets/game/tiled-area-renderer.ts`. For a
  server-driven sprite, smooth the local player + camera with `snippets/game/state-render-mirror.ts` — or the
  world scrolls in steps on a high-refresh display.
- **Documentation (automatic):** scene map (Mermaid) appended to `docs/architecture.md`.
- **Verify:** scene transitions work; assets load from the right paths in dev *and* in a production build.

---

## Stage 5 — Persistence & auth *(build)*

- **Goal:** accounts, saves, and a leaderboard — the server-side spine.
- **How:** ✅ `patterns/backend/session-auth-better-auth/` + `patterns/database/drizzle-schema-and-migration/`
  (players/saves/scores instead of users/tasks — same idioms) + ✅ `patterns/backend/validated-hono-route/`
  (a leaderboard is owner-scoped CRUD).
- **Security checkpoint:** scores written by the **server**, never accepted from the client; consult
  `patterns/database/data-modeling-suggestions.md` for the saves schema.
- **Documentation (automatic):** `docs/data-model.md` (ER from the real schema) + `docs/api.md`.
- **Verify:** wrong password rejected; one user can't read another's saves; a hand-crafted
  `POST /scores 9999999` is rejected.

---

## Stage 6 — The multiplayer room *(build)*

- **Goal:** two browsers, one authoritative world. A Colyseus room owns the state; clients send intents.
- **How:** ✅ `patterns/multiplayer/colyseus-room/` (authoritative room + `@colyseus/schema` state) + ✅
  `patterns/multiplayer/client-integration/` (join from an Excalibur scene + render). If the world has
  distinct areas, make them server-authoritative with `patterns/game/world-areas/` and collide against the
  map with `snippets/game/tilemap-collision.ts`.
- **Security checkpoint:** the server validates every intent (speed caps, cooldowns); the client renders, it
  does not decide. Intents may carry modifier flags (e.g. `attacking` → the server damps speed) — but the
  *effect* stays server-side; never trust a client-sent result.
- **Documentation (automatic):** `docs/architecture.md` gains the room/state-sync diagram.
- **Verify:** two browsers see each other move; killing one socket doesn't crash the room; a modified
  client can't teleport.

---

## Stage 7 — The AI feature *(build — the ceiling)*

- **Goal:** a dungeon-master AI that picks the next encounter — prompt-only.
- **How:** the AI gateway route (server-side keys, token budget) + Ollama; ask for JSON
  `{"encounter": "..."}` from a closed list, validate with Zod, **count the misses** —
  `patterns/ai/local-ai-classify/` is the measuring harness, same shape.
- **For a richer AI feature** (a boss brain / enemy commander that *reads the situation and picks a tactic*),
  follow `recipes/add-an-ai-commander.md`: ship the **procedural** picker first, then layer the **measured**
  model over it (`patterns/ai/closed-set-commander/`). Same ceiling, same honesty — just a real feature.
- **Documentation (automatic):** `docs/ai-feature.md` — the prompt, the legal-action list, **the measured
  invalid-action rate**.
- **Verify:** it works on the happy path — and the student has logged the runs where the model picked an
  encounter that doesn't exist.
- **⚠ Ceiling:** that invalid-action rate **is** the Free-tier wall. Follow rule 5 — name the structural
  limit, sketch the honest fix (*generative action over generative text*), point to Premium's action chain
  pattern. Do not paper over it.

---

## Stage 8 — Juice & HUD *(build)*

- **Goal:** the game *feels* good: screen shake, hit feedback, sound on every meaningful event; DOM/Tailwind
  HUD (`patterns/game/html-hud/`) and **menus** (`patterns/game/screen-stack/` — title/pause/inventory as a
  stack that pauses the server; chat as a non-modal overlay) per `reference/ui-ux-principles.md`.
- **Verify:** the pre-flight checklist passes on every screen; opening a menu pauses the world and closing
  resumes; a muted, first-time player still understands what's happening.

---

## Stage 9 — Package & deploy *(ship)*

- **Goal:** a live URL over HTTPS, WebSockets working through nginx.
- **How:** ✅ `recipes/deploy-to-a-vps.md` + `patterns/deploy/` — plus the nginx WebSocket-upgrade block for
  the Colyseus path.
- **Security checkpoint:** HTTPS on; AI keys and rate limits server-side; DB not exposed; the room still
  validates intents in production.
- **Documentation (automatic):** `docs/deployment.md` — infra diagram + runbook.
- **Verify:** two phones on different networks play together at the live URL; a redeploy works.

---

## Stage 10 — Iterate *(loop)*

- **Goal:** add the next mechanic without re-deciding everything.
- **How:** `recipes/add-a-resource-end-to-end.md` for anything data-backed (new collectible, new stat);
  Stage 3's playtest gate for anything loop-touching.
- **Verify:** the new mechanic passes playtest; the docs reflect it; the room still validates it.

---

## The artifacts, end to end

By the end the student owns a deployed multiplayer game **and** a `docs/` folder that explains it — README,
architecture + scene map, ER diagram, API reference, the AI feature's measured failure rate, deployment
runbook. A game they understand, not a black box the AI handed them. That's the whole point.
