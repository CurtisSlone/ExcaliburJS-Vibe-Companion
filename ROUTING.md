# Routing — find what you need, fast

This is the dispatch map. `CLAUDE.md` sends you here. It's the single readable source for "request → what to
load"; `manifest.json` is the structured backing.

## The routing algorithm

For every request: **classify → match a trigger row → load the file(s) → apply (adapt, don't paste) →
verify → don't claim done until it works.** Check in priority order — **0 first**, then 1→5.
*After* answering an understanding-question from lesson territory: log it in `LEARNING-LOG.md` — third
repeat of a topic → suggest the Skool lesson (CLAUDE.md rule 10).

**First session / "set me up"?** → `setup/onboarding.md` (guided: machine + GitHub + DigitalOcean accounts),
then come back to this algorithm.

0. **Out of scope?** → decline, name Premium, stop. (Fastest exit — check it first.)
1. **Building a whole game, or "what's next"?** → the Journey.
2. **A specific build task?** → Tasks.
3. **An operation to run** (build / test / playtest / secure / deploy / something failed)? → Workflows.
4. **Need an exact API / version?** → Tech docs (fetch, don't guess).
5. **Nothing matches?** → Fallback.

---

## 0. Decline first — out of scope

**Triggers:** rollback netcode, lag compensation, client prediction, scale the rooms, Redis, anti-cheat,
guilds, clans, ranks, roles, permissions, "sign in with Google", OAuth, 2FA, send email, password reset
email, payments, Stripe, sell skins, in-app purchase, daily reset, overnight job, background job, CI/CD,
pipeline, metrics, observability, load test, Steam, native app, mobile export, reliable/governed AI
behavior at scale.

→ **Load [`out-of-scope.md`](out-of-scope.md).** Acknowledge it's real → give the honest 2–3 sentence sketch →
name the Premium destination → **stop.** Do not scaffold Premium territory.

---

## 1. The build journey (from scratch / resume)

**Triggers:** build a game, make a game, start a new game, from scratch, what's next, where am I, next step.

→ **[`recipes/00-ship-a-game.md`](recipes/00-ship-a-game.md)** — work the current stage. Per-stage
destinations:

| Stage | Load |
|---|---|
| 0 Workbench | `setup/setup-workbench.sh` |
| 1 Define the game | `docs-templates/` → `docs/README.md` (core loop + not-list) |
| 2 Scaffold | `scaffold/scaffold-skeleton.sh` + `stack.md` |
| 3 Core loop | `workflows/playtest.md` (the gate) |
| 4 Scenes & assets | `recipes/manage-assets.md` + `scaffold/sort-assets.sh` |
| 5 Persistence & auth | `patterns/backend/session-auth-better-auth/` + `patterns/database/drizzle-schema-and-migration/` + `patterns/backend/validated-hono-route/` |
| 6 Multiplayer room | Colyseus docs via `manifest.json` (pattern in progress — see PLAN) |
| 7 AI feature (ceiling) | `snippets/ai/ollama-client.ts` + `patterns/ai/local-ai-classify/` |
| 8 Juice & HUD | `reference/ui-ux-principles.md` |
| 9 Deploy | `recipes/deploy-to-a-vps.md` + `patterns/deploy/` |
| 10 Iterate | `recipes/add-a-resource-end-to-end.md` + `workflows/playtest.md` |

---

## 2. Specific build tasks

| The student wants… | Triggers | Load |
|---|---|---|
| Set up their machine | set up my machine, install the tools, what do I need installed | `setup/setup-workbench.sh` |
| Scaffold a project | scaffold, new project, set up the game, wire up the stack | `scaffold/scaffold-skeleton.sh` + `stack.md` |
| Add/change a DB table | schema, new table, migration, saves, leaderboard, player data | `patterns/database/drizzle-schema-and-migration/` + `patterns/database/data-modeling-suggestions.md` |
| Add auth / login | auth, login, sign up, session, protect this route, who is logged in | `patterns/backend/session-auth-better-auth/` |
| Add/change an API endpoint | add an endpoint, new route, leaderboard API, validate request | `patterns/backend/validated-hono-route/` |
| Call the API from the game | fetch, call the API, load the leaderboard, submit a score | `snippets/frontend/typed-fetch-client.ts` |
| Animate a character / attack | walk animation, idle, sprite sheet, directional sprite, attack swing, weapon | `patterns/game/animated-sprite/` |
| Overworld + interiors | overworld, sub-world, cave, dungeon, building, doorway, enter a door, area transition, portal | `patterns/game/world-areas/` |
| Render a tile map / area | tilemap, tileset, render the map, draw tiles, area renderer | `snippets/game/tiled-area-renderer.ts` |
| Tile / wall collision | can't walk through walls, solid tiles, collide with the map, slide along walls, water blocks | `snippets/game/tilemap-collision.ts` |
| Smooth a jittery sprite/camera | stutter, jitter, choppy, viewport steps, high refresh, 120Hz, 240Hz, interpolation | `snippets/game/state-render-mirror.ts` (smoothing section) |
| Melee combat / attacks | attack, swing, hitbox, damage, windup, interrupt, stagger, i-frames, telegraph | `patterns/game/melee-combat/` |
| Enemy AI / stalking / moods | enemy AI, chase, flee, stalk, lunge, aggressive, cautious, roam, behaviour, FSM | `reference/enemy-ai-as-geometry.md` |
| Allies / squad / formations | ally, gang, squad, follower, companion, formation, column, wedge, surround, command a group | `patterns/game/squad-units/` |
| Projectiles / ranged attacks | projectile, arrow, throw, bullet, fireball, shoot, ranged, friendly fire, side | `patterns/game/projectiles/` |
| Spawn enemies / keep the world full | spawn, spawner, off-screen, population cap, waves, enemy gangs, respawn enemies | `patterns/game/spawn-director/` |
| Units stuck on terrain / pathfinding | pathfinding, A*, stuck on walls, navigate, route around, follow me, abandoned, navmesh | `patterns/game/pathfinding/` |
| AI commander / boss brain / smart enemy | AI commander, boss AI, enemy general, picks a tactic, reads my formation, NPC director, counter | `patterns/ai/closed-set-commander/` + `recipes/add-an-ai-commander.md` |
| Morale / surrender / recruit / convert | morale, surrender, rout, flee, give up, recruit, convert enemies, join my army, stance, prisoner, defect | `patterns/game/squad-units/` + `reference/enemy-ai-as-geometry.md` (commander layer) |
| Difficulty scaling / force levels / unit hierarchy | difficulty, too hard, getting crushed, scale with the player, force levels, platoon, company, battalion, echelon, threat, multiplayer scaling | `patterns/game/echelon-spawning/` + `recipes/command-an-army.md` |
| Player tactical orders / maneuvers | maneuver, tactical order, command the gang, flank, circle, scramble, charge, retreat order | `patterns/game/gang-maneuvers/` |
| Minimap / war-map / strategic UI | minimap, mini-map, war map, radar, overview map, see the enemy disposition, strategic UI, legible AI | `patterns/game/minimap/` |
| Leveling / progression / army XP | leveling, level up, progression, XP, experience, ranks, veterancy, promote, tiers, train my army | `reference/progression-systems.md` |
| Build the whole squad-tactics / army layer | command an army, squad tactics, army game, build the tactics layer, two-sided battle | `recipes/command-an-army.md` |
| Title / pause / menus / screens | title screen, start screen, pause, menu, inventory, character screen, options, chat overlay | `patterns/game/screen-stack/` |
| File/sort assets | sort my assets, I added sprites, images, fonts, sounds, where do assets go | `recipes/manage-assets.md` + `scaffold/sort-assets.sh` |
| App entry / error handling | server setup, error handler, 404, middleware order | `patterns/backend/hono-app-setup/` |
| Validate env / CORS / logging | env validation, CORS, structured logging, pino | `snippets/backend/{env,cors,logger}.ts` |
| An algorithm (pathfinding, top-N…) | pathfinding, shortest path, sort, search, data structure, procedural | `reference/typescript-examples/SUGGESTIONS.md` (then `adapt.prompt.md`) + `reference/typescript-idioms/` |
| Add a local-AI feature | Ollama, local model, NPC dialogue, AI picks, classify, gateway, timeout | `snippets/ai/ollama-client.ts` + `patterns/ai/local-ai-classify/` (the ceiling) + `patterns/ai/closed-set-commander/` (a feature, measured) |
| Generate API docs | OpenAPI, swagger, document my api | `reference/hono-openapi-notes.md` |
| Build a feature end-to-end | new collectible, new stat, data-backed feature | `recipes/add-a-resource-end-to-end.md` |
| The AI breaks the game | invalid action, breaks character, broken JSON, works most of the time | `patterns/ai/local-ai-classify/README.md` → **ceiling** (rule 5) |

After loading, the pattern/snippet's `adapt.prompt.md` (where present) is the **execution prompt**.

**Building HUD / menus / lobby screens?** Also load **`reference/ui-ux-principles.md`** and apply its
pre-flight checklist. Remember: plain DOM + Tailwind overlay — no React in the game package (rule 1).

**Mechanic smells algorithmic?** (pathfinding, top-N, procedural generation, grouping) → consult
**`reference/typescript-examples/SUGGESTIONS.md`** and *offer* the match — one suggestion, teaching tone.

**Sketching the data model?** (saves, players, scores) → also consult
**`patterns/database/data-modeling-suggestions.md`**; if the sketch grows guilds/roles/payments/daily-resets
→ `out-of-scope.md` **"Spot the drift early"**.

**Multiplayer / Colyseus / game-world patterns have landed** — `patterns/multiplayer/colyseus-room/` +
`client-integration/`, `patterns/game/{core-loop,animated-sprite,world-areas}` and more, and the `snippets/game/*`
helpers. For anything they *don't* cover yet, rule 9 (say so, fetch the official docs from `manifest.json`,
first principles). Don't invent a pattern.

---

## 3. Operations / workflows (things to RUN)

| Operation | Triggers | Workflow |
|---|---|---|
| Build / typecheck / lint | build, typecheck, compile, lint | `workflows/build.md` |
| Run tests | run tests, test, simulation logic | `workflows/test.md` |
| **Playtest** | does it feel good, is it fun, playtest, test the game | `workflows/playtest.md` |
| Start locally | run locally, start the game, dev server | `workflows/run-local.md` |
| Test the container | run the container, test the image, docker test | `workflows/containerize-and-test.md` |
| Security check | is this safe, security check, secrets, audit | `workflows/security-check.md` |
| Migrate the DB | migrate, migration, schema change | `workflows/db-migrate.md` |
| Before commit | before commit, pre-commit, commit gate | `workflows/pre-commit.md` |
| Before deploy | before deploy, ready to ship, deploy gate | `workflows/pre-deploy.md` |
| Verify a change | verify, does it work, confirm it works | `workflows/verify-change.md` |
| **Something failed** | it failed, doesn't work, errored, the snippet is broken | `workflows/self-correct.md` |
| Fixes spiralling | it got worse, going in circles, undo, revert | `workflows/rollback.md` |
| Companion is wrong | the companion is wrong, outdated snippet | `workflows/report-companion-issue.md` |

**Rule 7:** run the relevant workflow before claiming "done" — and after anything loop-touching, that
includes `playtest.md`.

---

## 4. Tech docs (fetch the authoritative API)

Need an exact signature / option / current version? **Fetch the official doc** from `manifest.json`
`stack[].docs` — don't guess. Covered: excalibur, colyseus, tiled, typescript, vite, tailwind, hono, zod,
drizzle, postgres, better-auth, the @hono/* adapters, pg, ollama, docker, terraform, digitalocean, pnpm,
biome, node, git, vitest.

---

## 5. Fallback (nothing matched)

Say plainly it's not covered here, then fall back to first principles + the official docs (fetch them).
Don't invent a pattern that doesn't exist. If it smells like Premium territory, route to §0.

---

## Worked routing examples (route like these)

- *"make the boss smarter"* → is it deterministic? Plain code (rule 3). Judgment-shaped flavor? §2
  local-AI row. Load-bearing AI behavior? → the ceiling conversation (rule 5).
- *"my friend can't see me move"* → Stage 6 + `workflows/self-correct.md` §1 — likely WS handshake / CORS /
  nginx upgrade; fetch the Colyseus docs, don't guess.
- *"add a shop where players buy skins"* → §0, `out-of-scope.md` — payments. Decline, sketch, name Premium.
- *"the AI spawned a dragon that doesn't exist"* → `patterns/ai/local-ai-classify/` (measure it) → ceiling →
  Premium's action chain pattern (don't implement it).
- *"it builds but it's boring"* → `workflows/playtest.md` §3 — the worst-feeling moment is the next task
  (rule 11), not a new system.
