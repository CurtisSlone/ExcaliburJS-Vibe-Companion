# Pattern — Melee combat as a phase machine (windup → strike → recover)

> Harvested from the Warlord build — run 2 of the companion's dogfood loop, 2026-06-13. Fills a gap: the
> companion had movement, collision, and enemy steering, but no **attack** mechanic.

An attack is a tiny **server-side state machine over time**: `windup → strike → recover`. Only `strike` has a
live damage hitbox; `windup` is the **exposed pull-back**, and `recover` is the committed tail. Get hit during
your windup and your swing is **cancelled** (you're staggered). That one rule is what makes combat read as a
*timing dance* instead of a button-mash — for both you and the enemies, who run the **same machine** with a
slower, telegraphed timing.

## The two ideas that matter most

> **1. The attack is an EFFECT on the world, so it lives on the server.** The damage hitbox, the timeline,
> whether a hit interrupts it — all **authority**, not presentation. The client *requests* a swing
> (`send("attack", {dir})`) and **renders the synced `phase`**; the server owns when the hitbox is live and
> when the swing cancels. The animation just follows the phase (frame timings lined up with the durations),
> so when the server staggers you, the on-screen swing cuts mid-motion. This is principle #1 applied to
> attacks — and the reason it had to move off the client when it started dealing damage.

> **2. Interruptibility = phases, not a flag.** "Can I be interrupted right now?" isn't a boolean, it's
> *which phase am I in.* Windup is interruptible (exposed); strike/recover are committed. So a hit checks the
> target's phase: `windup` → cancel to `stagger`; otherwise the swing still lands (a fair trade). Make the
> enemy's windup **longer and telegraphed** so the player can read it — dodge it, or punish it by landing a
> hit during it. Symmetric rules for player and enemy make the whole exchange legible.

## Files

- `melee-combat.ts` — pure, tested: `phaseAt(elapsed, windup, strike, recover)` (one function for every
  attacker), `isAttackPhase`, `meleeHitbox` (a box in front of the attacker by facing), `hitboxHits`. No
  engine, no RNG. The room owns each attacker's `elapsed` + timers and runs the timeline (sketch at the
  bottom of the file).
- `adapt.prompt.md` — graft it into your authoritative room + client.

## What you still need to wire

- **On the server:** per-attacker `phase` (+ `dir`) on the schema (synced so the client animates it) and a
  server-only `elapsed` timer. On an `attack` intent (only if `phase === "idle"`), start the windup. Each
  tick advance `elapsed`, recompute `phaseAt`, apply the hitbox **once** on the windup→strike edge, and flip
  to `idle` when done. On taking a hit while in `windup`, set `stagger`. Use **i-frames** so one strike can't
  multi-hit (see `reference/enemy-ai-as-geometry.md`).
- **Movement while attacking:** ride a flag on the move intent (`{...input, attacking: true}`) and let the
  server **scale the speed** — committed but not always rooted (see `patterns/multiplayer/colyseus-room/`,
  "intents can carry modifiers").
- **On the client:** drive the swing animation from the synced `phase` (line the frame durations up with
  `windup/strike/recover` so picture matches truth) — see `patterns/game/animated-sprite/` one-shot actions.
- **Enemies reuse all of it:** the enemy attack is this exact machine with slower durations + its own hitbox,
  fired by the AI when in range (see the mood-FSM in `reference/enemy-ai-as-geometry.md`).

## Verify

- A swing only damages during `strike` (stand a dummy at the edge of `reach` and confirm windup/recover whiff).
- Getting hit during your **windup** cancels the swing (no strike goes out); during strike it still lands.
- The enemy's telegraph is long enough to react to — you can dodge it *or* interrupt it by hitting first.
- It's all server-side: a modified client can't extend its hitbox or skip its recover.

## Related

- `patterns/multiplayer/colyseus-room/` — the room that owns the timeline + the move-modifier flag.
- `patterns/game/animated-sprite/` — render the swing as a one-shot animation driven by the synced phase.
- `reference/enemy-ai-as-geometry.md` — the enemy AI that *decides when* to fire this machine (and the moods).
- `reference/principles-from-the-build.md` — "presentation on the client, effect on the server" + combat
  readability (telegraph + interruptible windows).
