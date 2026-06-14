# Pattern — Animated, directional sprites

> Authored for the games companion, 2026-06-13. Fills a real gap: the rest of the companion (and the
> Driftdelve worked example) only used *static* sprites. Technique studied from a third-party top-down
> demo, re-implemented from scratch — no third-party code or art used.

A character that **faces a direction and animates when it moves** — idle vs walk, per direction — built from
one sprite sheet. The reusable shape: pre-build an `Animation` per `(state, facing)`, then each frame swap
to the one that matches the character's current facing + moving flag.

## The rule that matters most

> **Animation is presentation, not truth.** In a server-authoritative game the server owns *where* an
> entity is; which animation frame is showing is a purely client-side decision. So you **derive** facing and
> moving from the synced state (usually from the entity's velocity / position delta — the server rarely needs
> to send "facing" at all) and swap animations locally. Never let "what frame is showing" become game state.

If you find yourself adding a `facing` field to your Colyseus schema just to animate, stop — infer it on the
client. Two derivations, use the right one: a **remote** entity → `facingFromVelocity` (how its synced
position moved); the **local player** → `facingFromInput` (held keys). The local player must use input, not
velocity: position deltas wobble on diagonals and wall-slides, which flip-flops the facing and keeps
restarting the walk cycle (frozen legs). Sync the *minimum*.

## One-shot actions (attacks, casts)

Locomotion loops; an attack plays **once**. The sheet takes an optional `attack: Record<Facing, AnimSpec>`,
built with the **Freeze** strategy (play through, hold the last frame). Three things make it feel right:

- **Per-frame timing.** `AnimSpec.durationMs` accepts an array, so a swing gets *weight* — a long windup, a
  snappy strike on the contact frame, a slow recover (Warlord's axe: `[220, 90, 90, 250]`).
- **`playAttack(facing)` is idempotent** — it no-ops while already playing, so you can call it every frame
  for the action's duration. The *owner* runs the timer (how long the action commits the character) and
  calls `setState()` again when it ends.
- **Commit without breaking server-authority.** "Can't re-swing / turn mid-swing" is a client animation
  window (a timer + locked facing + **edge-triggered** so holding can't auto-repeat). But anything that
  affects the *world* — being rooted, or moving slower while swinging — is the **server's** call, because it
  owns movement. Don't fake it on the client: ride a flag on the move intent (`{...input, attacking: true}`)
  and let the server scale the speed. Presentation on the client; effect on the server.

## Files

- `animated-sprite.ts` — `buildCharacterAnimations(image, sheet)` (sheet layout → a `{"walk-down": Animation}`
  map) + an `AnimatedCharacter` Actor with `setState(facing, moving)` and `playAttack(facing)` (both only swap
  the graphic when the key actually changes, so calling them every frame is free). Plus `facingFromVelocity`
  (remote) and `facingFromInput` (local), and the flip-the-side-frame optimisation.
- `adapt.prompt.md` — graft it in for your character + sheet.

## What you still need to wire

- **A character sheet laid out by direction.** Free CC0 character packs (Kenney's *Tiny Dungeon* /
  *Roguelike Characters*, etc.) ship walk frames; describe your sheet's rows/columns in the `CharacterSheet`
  config. (Do NOT rip sheets from commercial games — that's the licensing trap; see
  `reference/principles-from-the-build.md` §9.)
- **The derive-and-call seam.** In your state→actor mirror (`snippets/game/state-render-mirror.ts`), track
  each entity's last position, compute its delta this frame, derive facing, and call
  `actor.setState(facing, moving)`.
- **Idle frames** (optional). If your sheet has none, reuse frame 0 of each walk row as the idle.

## Related

- `snippets/game/state-render-mirror.ts` — where you call `setState()` from (this is the animation layer on
  top of the mirror).
- `snippets/game/direction-queue.ts` — the *input* side of "facing" for the local player (cardinal movement).
- `patterns/game/html-hud/` + `reference/principles-from-the-build.md` §1 — the same "client renders, server
  owns" line, applied to animation.
