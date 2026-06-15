# Pattern — Projectiles: one server-owned system, a `side` tag for friend/foe

> Harvested from the Warlord build — run 2 of the companion's dogfood loop, 2026-06-13. The ranged half of
> combat: thrown axes, arrows, bullets, fireballs — one system the player, allies, and enemies all share.

A projectile flies on the **server**, carries a **`side`** that decides what it can hit, and the client just
draws a synced position + a cosmetic `kind`. That's the whole thing — and it covers every faction at once.

## The two ideas that matter most

> **1. A projectile is an effect, so it's server-authoritative.** It deals damage, so *where it is* and *what
> it hits* are authority, not presentation (principle #1, applied to ranged). The client renders the synced
> `x/y/dir/kind` and spins the sprite; it never decides a hit. A modified client can't make its shots hit
> harder or dodge yours.

> **2. A `side` tag IS the friend/foe story — don't write per-shooter collision.** Tag each shot `"good"`
> (the player's/allies' shots → hit enemies) or `"bad"` (enemies' shots → hit the player + allies). The step
> loop branches once on `side`. Adding a new ranged unit is just choosing a side and a `kind`; there's no new
> collision code. The hero's axe, the gang's thrown axe, and the enemy's hurled axe are the **same entity**
> differing only by `side` and `kind` (the client tints `"axe-foe"` red so *incoming* reads at a glance).

## A throw is a committed swing — reuse the phase machine

Don't invent a separate "throwing" action. A throw **is** an attack on the shared phase machine
(`../melee-combat/`): the `shoot` intent sets `phase = "windup"`, and on the **windup→strike edge** the room
spawns a projectile instead of applying the melee hitbox. You get the wind-up animation for free, and it's
**interruptible** — get hit mid-windup and the throw is cancelled, exactly like a melee swing. Allies and
enemies throw from their AI the same way (a ranged unit kites to a standoff, then fires).

## Split the data: synced vs server-only

Only sync what the client must draw. Position, facing, and `kind` are synced (`ProjectileState`). Velocity,
`side`, damage, and lifetime are **server-only** (`ProjMeta`) — the client has no business knowing them, and
keeping them off the wire is cheaper and harder to cheat against. Every projectile also has a **lifetime** so
a missed shot expires instead of flying forever.

## Aim with a vector, not a cardinal direction

A projectile already moves by a stored velocity — so don't snap throws to up/down/left/right. Spawn it with a
**unit aim vector** (`vx,vy`) and you get **diagonal/any-angle** shots for free: the hero aims along the way
they're *moving* (8-way) when moving, else along their facing; an ally/enemy aims the real line to its target
(`aim = normalize(target − self)`). Keep a cosmetic `dir` string for the sprite if you like (the axe spins, so
it barely matters), but the *trajectory* is the vector. One small refactor — `spawnProjectile(area, x, y, aim,
…)` instead of a cardinal `dir` — and every shooter can throw on a diagonal.

## Files

- `projectiles.ts` — pure helpers: `makeProjMeta` (velocity + side + lifetime for a new shot), `projHits`
  (box overlap), and a **sketch** of the room's per-tick step + the throw-as-a-swing spawn.
- `adapt.prompt.md` — graft it onto your room + client.

## What you still need to wire

- **A synced `Projectile` schema** (`area, x, y, dir, kind`) in a state map, and a **server-only** map of
  `ProjMeta` keyed by the same id.
- **A spawn** on the windup→strike edge of a `shoot` (player) or from a ranged AI (ally/enemy): create the
  synced entity at the muzzle, store its `ProjMeta` with the right `side`/`kind`/`dmg`.
- **The step loop** each tick (sketch in `projectiles.ts`): move, expire on lifetime, remove on wall/out-of-
  bounds, and on a hit branch by `side` to damage the right faction (reuse your enemy/player damage funcs).
- **Client render:** an actor per projectile id (mirror pattern), use the `kind` to pick the sprite/tint,
  spin it, and hide it when it's not in your area.

## Verify (scripted client, no browser)

- A `"good"` shot damages an enemy and is removed; it passes harmlessly through you and your allies.
- A `"bad"` shot (enemy throw) damages you/an ally and is removed; it ignores other enemies.
- A shot that hits nothing **expires** at its lifetime (the projectile count returns to zero).
- Throwing is a committed swing: getting hit during the wind-up cancels it (no projectile spawns).
- It's server-owned: a hacked client can't alter a shot's damage, side, or speed (they're never sent).

## Related

- `patterns/game/melee-combat/` — the phase machine a throw reuses (windup→strike→recover, interruptible).
- `patterns/game/squad-units/` — the ranged ally that kites + throws is built on this.
- `snippets/game/state-render-mirror.ts` — the actor-per-id render mirror for the flying sprites.
- `reference/principles-from-the-build.md` — "one system, many factions (tag the effect, don't fork the code)."
