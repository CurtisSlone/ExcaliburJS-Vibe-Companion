# Progression — level your whole ARMY, not a personal XP bar

> Harvested from the Warlord build — run 2 of the companion's dogfood loop, 2026-06-14. An alternative to the
> XP-bar that fits an army game: you advance by **training your whole force**, and that costs you.

## The one idea

The default progression is a personal experience bar: kill things, fill the bar, level up, get stronger. It's
fine — but for a game about commanding an **army** it says the wrong thing (your *hero* got better; the army
is set dressing). Flip it: **a level is the state of your whole force.** You advance a tier only when *every*
soldier is trained up to it — so growth is a project you invest in, not a number that ticks up while you play.

The shape, in one line: **soldiers earn veterancy in battle → you pay to promote them → the warband advances a
tier when the whole army is at the cap → the tier unlocks new gear/unit-types and raises the cap.** Every new
recruit drops your readiness, so *bigger army = slower to level* — a real tension, by construction.

## The technique — four interlocking pieces

**1. Per-unit veterancy (combat earns it).** Each soldier carries a `level` and a `vet` counter. The soldier
that lands a kill banks veterancy — and make it *scale with what it killed* and *cost more each level*, so it
isn't a flat grind:

```ts
// a kill is worth MORE the tougher the foe; the bar to promote RISES with the soldier's level
const vetGain = (foeMaxHp: number) => Math.max(1, Math.round(foeMaxHp / BASE_HP));
const vetNeed = (level: number) => VET_BASE + (level - 1) * VET_STEP; // each level a longer climb
```

**2. Hybrid promotion (gold confirms it).** Veterancy makes a soldier *ready*; a level-up is a **paid** action
(press a key → promote every ready soldier you can afford, cheapest first). Combat earns it, gold confirms it
— so promotion pulls against the money axis. A soldier can only be promoted up to the current **tier cap**.

```ts
const promoteCost = (level: number) => PROMO_BASE + level * PROMO_SCALE;
```

**3. Tier bands gate the army.** Levels group into bands of N (tier 1 = levels 1–5, tier 2 = 6–10, …). The
warband **tier** is your overall level; its band is `[(tier−1)·N + 1 … tier·N]`. A soldier can't be promoted
past `tier·N` until the *warband* advances — and a recruited/converted enemy joins at the band **floor**,
never below your worst. So your army's quality has a rising floor *and* a ceiling you raise together.

**4. Advance the warband — the "percentage of army" bar.** You advance tier→tier+1 only when you **field
enough soldiers AND every one is at the cap.** The HUD bar is the army's *average* progress through the band
(smooth, climbs as you promote), and it hits 100% exactly when all are capped. Advancing gives the kept reward
(a stat bump to you *and* the whole gang) **and an unlock** (armor slot, a new unit type — mortar, axe-lobber).

```ts
const advanceNeed = (tier: number) => NEED_BASE + (tier - 1) * NEED_STEP; // headcount to advance
// advance when: army.size >= advanceNeed(tier) AND every soldier.level === tier*N
```

## The tension this builds (why it's worth the wiring)

Because a fresh recruit enters at the band floor (under-leveled), **every recruit drops the advance bar.**
Growing the army *delays* the next tier until you train the newcomers. That's the whole design: you're always
choosing between a *bigger* army now and a *better* army sooner — the two-axis pull (size vs. quality, both
costing gold) made into the core loop. A personal XP bar can't say that.

## Make it scale off a factor, not a constant

Tie the *thresholds* to your force, not to floating magic numbers — `advanceNeed(tier)`, the enemy's response
(`patterns/game/echelon-spawning/` drives its whole force off one `threat` number). When difficulty and
progression both read the same few factors, the game stays a **tuning problem** — you balance the curve by
editing a handful of small functions, and watch the tests/HUD, not a spreadsheet.

## When to reach for this

- Games where the **army is the character** — squad tactics, auto-battlers, roguelite warbands.
- When you want growth to have an **economic cost** (it pulls against money/upkeep) rather than being free.
- When "level up" should unlock **content** (unit types, gear) gated behind *the whole force* being ready.

Reach for a plain XP bar instead when the hero genuinely *is* the progression (a single-character action game)
— don't bolt army-training onto a game that doesn't have an army.

## The pitfall

The bar can read **stuck at 0%** if you only count *fully-capped* soldiers — promoting 1→2 shows no movement
until someone hits the cap, then it jumps. Make the displayed bar the army's **average depth through the
band** (each soldier's `(level − floor + 1)/N`), which climbs smoothly *and* reaches 100% only when all are
capped. Same advance condition, a bar the player can actually read (principle: the progress you show must move
when the player acts).

## Where the build uses it

Warlord `server/src/rooms/WorldRoom.ts`: `creditKill`/`grantVet` (veterancy on the killing blow, scaled by foe
toughness), `promoteReady` (the paid hybrid promotion), `recomputeWarband`/`advanceWarband` (the army-average
bar + the all-at-cap advance with the +HP reward and a tier unlock), and tier-gated recruiting (`tierFloor`).
Design doc: `docs/leveling-plan.md`.

## Related

- `patterns/game/squad-units/` — the soldiers you're leveling; same combat grammar.
- `patterns/game/echelon-spawning/` — the *enemy's* force scales off one factor too; mirror it for your army.
- `patterns/ai/closed-set-commander/` — tier unlocks new unit types the commander/player then field.
- `reference/principles-from-the-build.md` — "level the army, not a hero" and "scale off a factor."
