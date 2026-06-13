# Workflow — Verify authoritative server logic (drive the room, assert on synced state)

> Harvested from the Driftdelve build (the companion's worked example), 2026-06-13.

**Run when:** you've changed anything the **server** decides — movement, collision, pickups, damage, the
drift/regeneration, an enemy FSM, the difficulty director. This is the **correctness** gate.
`workflows/playtest.md` is the **feel** gate (is it fun?); this one is "does the authoritative simulation
actually do what I claim?" Run both — they catch different failures.

The trick we leaned on constantly: a throwaway **`colyseus.js` client that drives the real server and
asserts on the state the server syncs back** — no browser, no human, no Excalibur. If the assertion passes,
the *server* is correct, because the client here is doing exactly what a player's browser does (send
intents, read synced state) and nothing else.

Two layers:

1. **Vitest on the pure sim** — fast, deterministic, no server. Already covered by
   `workflows/test.md` and the `core-loop` / `aabb-collision` tests. Run this first; it's where most
   logic bugs die.
2. **A scripted netclient against the running room** — proves the *composition* is right: that the room
   actually calls the pure sim, buffers input, and syncs the result. A green vitest with a broken room tick
   passes layer 1 and fails layer 2. That's the gap this workflow closes.

---

## 1. Run the unit tests first (cheapest)

```bash
cd server && pnpm test    # or: pnpm vitest run
```

Pass = every pure-sim rule holds. If a movement/collision test fails, fix it here before touching the live
server — you do not want to debug pure math through a socket.

## 2. Start the server in one terminal

```bash
cd server && pnpm dev     # Colyseus listening on ws://localhost:3000, room "drift"
```

Leave it running. The script below connects to it.

## 3. Drive it with a throwaway netclient

Create a temp ESM script **inside your web package** — it already depends on `colyseus.js`, so a bare import
resolves and you add no dependency. Run it with `node`. Adjust the room name / state fields to your game.

```js
// web/verify.mjs  — run from the web package:  node verify.mjs
import { Client } from "colyseus.js";

const URL = "ws://localhost:3000";
const ROOM = "game"; // your gameServer.define(...) name

let failures = 0;
const check = (name, ok, detail = "") => {
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? "  — " + detail : ""}`);
  if (!ok) failures++;
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const client = new Client(URL);
// create() makes a FRESH, ISOLATED room — never join a live session you might disturb,
// and never let two test runs land in the same room and fight over state.
const room = await client.create(ROOM);

// wait for the first state snapshot before reading anything
await new Promise((r) => room.onStateChange(() => r()));

const me = () => room.state.players.get(room.sessionId);

// --- Assertion: held RIGHT for 0.5s moves the server-side x by ~speed·dt ---
{
  const x0 = me().x;
  room.send("input", { up: false, down: false, left: false, right: true });
  await sleep(500);
  room.send("input", { up: false, down: false, left: false, right: false });
  await sleep(50);
  const dx = me().x - x0;
  // 160px/s · 0.5s ≈ 80px; allow slack for tick timing + wall clamping
  check("held right ~0.5s increases server x", dx > 40 && dx < 120, `dx=${dx.toFixed(1)}`);
}

// --- Assertion: walking into a wall never ends up overlapping it ---
// (drive the player into a known wall and confirm slideMove kept it out)
{
  room.send("input", { up: false, down: false, left: true, right: false });
  await sleep(1500); // push hard into the left edge
  room.send("input", { up: false, down: false, left: false, right: false });
  await sleep(50);
  // PLAYER_HALF = 10 in the build; the player center can't go below it
  check("blocked by the left wall, not inside it", me().x >= 9.5, `x=${me().x.toFixed(1)}`);
}

// --- Assertion: leave a chunk and the off-screen one re-rolls (drift) ---
// snapshot a far chunk's version, walk far enough that it leaves the viewport+margin,
// then walk back; the server should have regenerated it (version bumped).
{
  const farKey = "6,4"; // a corner chunk (GRID is 7×5); pick one well outside spawn's view
  const before = room.state.chunks.get(farKey)?.version;
  // walk down-right for a while so the far corner drops out of stability, then it re-rolls
  room.send("input", { up: false, down: true, left: false, right: true });
  await sleep(4000);
  room.send("input", { up: false, down: false, left: false, right: false });
  await sleep(300);
  const after = room.state.chunks.get(farKey)?.version;
  check("an off-screen chunk re-rolled (drift)", after !== undefined && after > before, `${before}→${after}`);
}

await room.leave();
console.log(failures === 0 ? "\nALL PASS" : `\n${failures} FAILED`);
process.exit(failures === 0 ? 0 : 1);
```

Run it:

```bash
node /tmp/verify-drift.mjs
```

**Pass/fail convention:** every assertion prints `PASS`/`FAIL`; the script exits `0` only if all passed.
Read the per-line output — a single `FAIL` with its `detail` (the actual number) usually tells you exactly
which rule broke and by how much.

## 4. Clean up

```bash
rm /tmp/verify-drift.mjs
```

It's a throwaway. Don't commit it — if an assertion is worth keeping, promote the *pure* version into a
vitest in `server/src/sim/` (step 1), which is faster and needs no running server.

---

## The recipe, generalized

Any server-authoritative rule verifies the same way:

1. `client.create(ROOM)` — an **isolated** room (not `joinOrCreate`/`join` — don't disturb a live game).
2. `await new Promise(r => room.onStateChange(() => r()))` — wait for the first synced snapshot.
3. `room.send("input", …)` / `room.send("throw")` — send the **intent**, exactly like a browser would.
4. `await sleep(ms)` — let the server tick (it simulates at its own rate; you're observing, not stepping).
5. Read `room.state.…` and assert. You're asserting on **synced state**, so a pass means the *client sees*
   the right thing — which is the only thing that matters.

Things worth asserting (each is one `check`): held-direction → position changed by ~speed·dt · diagonal
isn't faster than straight · walked into a wall → never overlaps it · stepped on a pickup → it's gone and
score went up · took a hit → hearts dropped and i-frames engaged · left a chunk and returned → it re-rolled.

## Visual complement (optional, secondary)

Scripted assertions are **primary** — they're deterministic and fast. When you also want to *see* the real
render (catch a sprite that's drawn at the wrong offset, a tilemap that didn't rebuild), grab a headless
screenshot of the running web build:

```bash
chromium-browser --headless=new --enable-unsafe-swiftshader --use-gl=angle --use-angle=swiftshader \
  --virtual-time-budget=8000 --window-size=800,450 \
  --screenshot=/tmp/drift.png http://localhost:5173
```

Then open `/tmp/drift.png`. Caveat from the build: under **software WebGL** (swiftshader — what you get
headless without a GPU) this is **slow and flaky on heavy scenes** — tilemaps and many Actors can render
half-drawn or time out the virtual-time budget. Treat it as a spot-check, never a gate. If it's blank or
partial, bump `--virtual-time-budget`, but trust the scripted assertions over the picture.

## Pass when

`pnpm test` is green (layer 1) **and** the netclient script exits `0` with every line `PASS` (layer 2).
A green vitest with a failing netclient means your room isn't composing the pure sim correctly — fix the
room's tick, not the test.

## On failure

- A **pure-sim** assertion fails → the bug is in `movement.ts`/`collision.ts`/your FSM — fix it in the
  pure function and its vitest, where it's deterministic.
- A **netclient** assertion fails but vitest passes → the room's tick is wrong: it's not calling the sim,
  not buffering input, or not writing the result back into synced state. Re-read
  `patterns/game/core-loop/` (how `step` composes the sim).
- The client could move the player without the server agreeing → the client is authoritative somewhere.
  That's ship-blocking; the server must own every position. (`patterns/multiplayer/colyseus-room/`.)
- If fixes spiral, `workflows/rollback.md`.

## Related

- `workflows/test.md` — the vitest layer on its own (layer 1).
- `workflows/playtest.md` — the **feel** gate; this one is the **correctness** gate. Run both.
- `patterns/game/core-loop/` — the pure sim this drives, and how the room composes it.
- `snippets/game/aabb-collision.ts` — the wall/solid resolution the "never overlaps a wall" check verifies.
- `patterns/multiplayer/colyseus-room/` — the authoritative room you're connecting to.
