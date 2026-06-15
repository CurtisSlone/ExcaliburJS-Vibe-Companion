# Pattern — Echelon hierarchy: size buys power but costs mobility (factor-driven force levels)

> Harvested from the Warlord build — run 2 of the companion's dogfood loop, 2026-06-14. This is the evolution
> of `../spawn-director/` from "fill a body quota" into a force **STRUCTURE**: instead of a flat pool of goons
> under a cap, the enemy fields three *echelons* with a size↔mobility tradeoff, and every force level on the
> map is driven off a single `threat` number — which makes it scale with the player *and* with extra players
> for free.

Three echelons — **platoon / company / battalion** — where bigger means stronger but slower, and **one
`threat` number** decides how many of each the world fields. The whole thing is pure functions a server tick
reads; the room owns the actual spawning.

## The two ideas

> **1. Size buys power but costs mobility.** Each echelon trades body-count against how fast it can *arrive*.
> A **platoon** is small + **FAST** (`speedMul 1.0`) — skirmishers and interceptors that actually chase you.
> A **company** is medium + **slow while advancing** (`speedMul 0.45`) — an anvil that holds the edges; you
> see it coming and can reposition. A **battalion** is large + **crawling** (`speedMul 0.3`) — the heavy
> reserve. The `ECHELON` map encodes this as three numbers per kind (`floor`, `scale`, `speedMul`), and
> `unitSize(kind, strength, rng)` scales each gang UP from a low floor with the player's strength
> (`floor + ⌊strength·scale⌋ + jitter`). The mobility penalty is `advanceSpeed(baseSpeed, kind)` — and it
> applies **only while advancing**; once a unit is engaged it gets your normal combat speed back. So the
> tradeoff is felt in *positioning*, not in a sluggish fight.

> **2. One `threat` number drives ALL force levels — and it's multiplayer-ready for free.**
> `threatLevel(fighters, tier) = fighters + (tier−1)·2`, where `fighters` is the count of **all** player-side
> combatants on the field (the player(s) *plus* their allies/gang). Counting *every* combatant is the trick:
> when a second player or a bigger gang shows up, `threat` rises, so the response scales up with **no extra
> code** when multiplayer lands. Everything downstream is a pure, clamped function of that one number —
> `roamingWanted(threat)` (patrol density, 1–4), `interceptorsWanted(threat)` (hunters, 1–3), and two boolean
> gates, `commitsCompanyHammer(threat)` (≥14, "you're established") and `deploysBattalion(threat)` (≥22,
> "you're dominating"). Tuning the whole pressure curve is editing four small functions.

**Placement intent** (the room wires this, not the pure code): roaming **platoons** patrol the interior;
**companies** hold the edges; **battalions** muster at a home base ("the keep") and crawl in. The strategic
commander (`../../ai/closed-set-commander/`) commits the right echelon for the moment — interceptor platoons
normally, a company **hammer** when you're established, a battalion when you dominate. Each echelon's
*temperament* (a platoon harasses; a company grinds; a battalion is an immovable mass) is just a hint the
commander reads when it picks a maneuver.

## Files

- `echelon-spawning.ts` — pure + server-owned: the `ECHELON` config + `Echelon` type, `unitSize`,
  `threatLevel`, the four factor-driven count functions, `advanceSpeed`, `clampInt`, and a tiny `forceMix`
  worked example. No engine imports.
- `adapt.prompt.md` — graft it onto your server sim.

## How a server tick uses it

```ts
// each spawn-director tick (the ROOM owns this; echelon-spawning.ts is pure):
const threat = threatLevel(fightersOnField(), player.tier); // ONE number, MP-ready

// keep patrols topped up to the wanted density
while (countKind("platoon", "roaming") < roamingWanted(threat)) {
  const base = findOffscreenPoint();                         // from ../spawn-director/
  if (base) spawnGang(base, "platoon", "roaming", unitSize("platoon", player.strength, rng));
}

// the strategic commander commits the right echelon for the moment
if (commitsCompanyHammer(threat) && hammerOffCooldown()) commitHammer(); // a company advances on you
if (deploysBattalion(threat) && battalionOffCooldown()) deployFromKeep(); // the keep musters a battalion

// each enemy tick: slow ONLY while advancing; full combat speed once engaged
const speed = enemy.engaged ? baseSpeed : advanceSpeed(baseSpeed, enemy.kind);
```

## What you still need to wire

- **An `echelon` field** on your enemy/squad schema (`"platoon" | "company" | "battalion"`), set at spawn.
- **`fightersOnField()`** — count every player-side combatant (players + allies) so `threat` is honest and
  scales in multiplayer. **`player.tier`/`strength`** — your own measures of progress and army size.
- **Cooldowns** for the hammer and battalion (these are *commitments*, not a per-tick habit) and a **reach**
  check so a far-off company/battalion doesn't lumber across the whole map forever.
- **The placement** — off-screen patrol points for platoons (`../spawn-director/`), edge points for
  companies, a fixed keep for battalions.

## Verify (scripted server, no browser)

- `forceMix(10)` → `{ roaming: 2, interceptors: 1, hammer: false, battalion: false }`; `forceMix(22)` →
  `{ roaming: 3, interceptors: 3, hammer: true, battalion: true }`. The curve is monotonic in `threat`.
- A platoon advances at full `baseSpeed`; a company at ~0.45×; a battalion at ~0.3× — **but** any of them at
  full combat speed once `engaged` is true.
- `unitSize` grows with `strength` from the echelon's floor; a battalion is always the biggest gang.
- Add a second player (or a bigger gang) → `threat` rises → more roaming platoons appear, no code change.

## Related

- `patterns/game/spawn-director/` — the off-screen/capped/grouped base this grows out of (the WHEN/WHERE).
- `patterns/game/squad-units/` — the squads you tag with an echelon kind; same combat grammar, three sizes.
- `patterns/ai/closed-set-commander/` — the strategic chooser that commits the right echelon for the moment.
- `reference/enemy-ai-as-geometry.md` — the advance/engage steering `advanceSpeed` scales.
- `reference/principles-from-the-build.md` — "one factor drives the force; size buys power but costs mobility."
