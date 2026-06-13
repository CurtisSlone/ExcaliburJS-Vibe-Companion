# Pattern — Input controller (intents, not actions)

A reusable controller that turns raw device input into **named intents**, tracks held state, and
ships only the *changes* to the server. `input-controller.ts` has an engine-agnostic core (a
bindings table, `readMoveIntent`, `makeIntentSender`) plus an Excalibur wiring example.

## The rule that matters most

> The controller produces **intents** ("I'm holding right", "I want to throw"), not **actions**
> ("I moved 4px right", "a dagger spawned"). It separates *what the player is asking for* from
> *what happens* — and *what happens* is the **server's** decision.

The controller is only the first half of the loop. In an authoritative game the second half — the
simulation — lives on the server, because **the server owns game truth**. A controller that moved
the player locally would be telling the server an action, and an action a client can assert is an
action a cheater can fake and a laggy client can desync on.

## Why intents (the one-line why)

Movement, firing, cooldowns, collision, facing — all of it is decided server-side from the intent.
The client says "right is down"; the server integrates position against walls and the other player.
The client says "throw"; the server checks the cooldown, reads the authoritative facing, and decides
whether a projectile spawns at all. The client never asserts an outcome.

## Two things this gets right

1. **One bindings table.** All physical input (keyboard now; gamepad/touch at the marked extension
   points) maps into the *same* intent shape. The server only ever sees the intent — it has no idea,
   and no need to know, which device produced it. Rebinding keys is a data change, not a code change.
2. **Send-on-change, not every frame.** Held intent flips a handful of times a second, not 60×.
   `makeIntentSender` diffs the encoded intent and transmits only on a change; the server keeps
   applying the last intent until told otherwise. This is exactly what the Driftdelve build does.

## Before / after — the Driftdelve hand-roll

**Before.** `main.ts` had a raw `readInput()` returning a WASD/arrows→booleans blob, with the diff
logic inlined in the preupdate handler and a hand-rolled string encoding:

```ts
const readInput = (): Input => ({
  up: kb.isHeld(Keys.W) || kb.isHeld(Keys.Up),
  /* …three more booleans… */
});
let lastSent = "";
game.on("preupdate", () => {
  const input = readInput();
  const encoded = `${+input.up}${+input.down}${+input.left}${+input.right}`;
  if (encoded !== lastSent) { room.send("input", input); lastSent = encoded; }
  if (game.input.keyboard.wasPressed(Keys.Space)) room.send("throw");
});
```

It works, and it already has the two right instincts (booleans, send-on-change) — but the key map
is welded into the read function (no rebinding, no second device), and the diff/encoding is loose
in the loop where the next person will copy-paste it wrong.

**After.** The bindings move to a table, the read becomes `readMoveIntent(bindings, isHeld)`, and
the diff becomes a named `makeIntentSender` you can't get subtly wrong:

```ts
const sendIntent = makeIntentSender(intent => room.send("input", intent));
game.on("preupdate", () => {
  const isHeld = (code: string) => game.input.keyboard.isHeld(EX[code]);
  sendIntent(readMoveIntent(DEFAULT_KEYBOARD, isHeld)); // diffed for you
  if (DEFAULT_KEYBOARD.throw!.some(c => game.input.keyboard.wasPressed(EX[c]))) room.send("throw");
});
```

Same behaviour, same wire format — now with a rebindable table and a single place that owns the diff.

## What you still need to wire

- **The `send`** — your colyseus.js `room.send("input", intent)`. The message name and the server's
  intent type must match the room (see `patterns/multiplayer/colyseus-room/`).
- **The `isHeld` adapter** — map your engine's key check (Excalibur `game.input.keyboard.isHeld`)
  to the binding codes. The example includes the `Keys` mapping.
- **One-shot actions** (throw, interact) are edge events — send them with `wasPressed`, not held
  state. Keep them out of the diffed move intent so the steady-state intent stays tiny.
- **The server must still validate the intent.** Booleans are cheap to trust, but read them
  defensively in the room's message handler (coerce to `=== true`) — never assume the client sent a
  well-formed object.
- **Gamepad/touch** plug in at the commented extension points: a second bindings table feeding the
  same `MoveIntent`. The intent the server sees never changes.

## Related

- Pattern: [`patterns/multiplayer/colyseus-room/`](../../multiplayer/colyseus-room/) — the other half
  of the loop: the server that receives the intent and simulates the outcome.
- Pattern: [`patterns/game/core-loop/`](../core-loop/) — where the preupdate hook lives in the
  client's render/sync loop.
- Snippet: [`snippets/game/direction-queue.ts`](../../../snippets/game/direction-queue.ts) — for 4-direction
  (cardinal) games, the "most-recently-pressed wins" answer to *which* direction an intent means when two
  keys are held.
- Pattern: [`patterns/game/animated-sprite/`](../animated-sprite/) — uses the same "facing" the controller
  produces to choose which walk animation to show.
