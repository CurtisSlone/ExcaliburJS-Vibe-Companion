# Pattern — Gang maneuvers: player-issued tactical orders over a closed set

> Harvested from the Warlord build — run 2 of the companion's dogfood loop, 2026-06-14. These are the
> **player-side mirror** of the AI commander's closed-set picker (`../../ai/closed-set-commander/`): timed
> tactical orders you fire mid-fight that override the standing formation, then expire back to it.

You command a **gang** that holds a formation — and mid-fight you fire a one-key **maneuver** (`scramble /
flank / circle / charge`) that overrides the formation for a few seconds, then expires. Same machinery the AI
Warlord uses, on your keyboard.

## The two ideas

> **1. A player order is the SAME closed-set pattern as the AI commander.** The maneuvers are a fixed list
> (`GANG_MANEUVERS`). The client sends an order NAME; the server validates it against that list
> (`validateManeuver` — anything off-list is ignored), stores it as a timed `{ order, until }`, and clears it
> when `now >= until`. *Read → pick-from-a-closed-set → execute* — the player's keyboard is just another
> chooser over the same fixed action set the AI commander uses (`../../ai/closed-set-commander/`). Build the
> set closed from day one and the player and the AI share one execution layer.

> **2. Coordinate a maneuver on ONE shared focal target.** A maneuver is a *group* act. Compute one focal
> target per tick — the **hero's nearest enemy** — and pivot the WHOLE gang on it, so they act together
> instead of each soldier soloing its own fight. This is the lesson the build paid for (below).

## The lesson the build paid for — one shared focus

Early versions had **each soldier pick its OWN nearest enemy**. The result: maneuvers never coordinated — a
"circle" clustered on whichever side each soldier happened to face, a "flank" split toward two different
enemies and never closed. The fix is a **single shared focal target** (the hero's nearest enemy) computed
once per tick and passed into every soldier's target function. The geometry was always fine; the missing
piece was that they were all solving for the *same* point. (This is the same insight as `surround` in
`../squad-units/` — one shared target, not nearest-each.)

## The maneuvers (pure geometry, oriented to hero + focus)

- **scramble** — explode outward from the hero on a STABLE per-soldier heading (the **golden angle**,
  `slot * 2.399963229`, radius ~150). An even scatter that re-forms cleanly after. The one maneuver that needs
  no focus.
- **flank** — split into two wings (even slots one side, odd the other), each staged **perpendicular** to the
  hero→focus axis at ~130px out — your own pincer. **KEY:** a soldier must reach its WING before it engages,
  or it melee-locks on the near side and the pincer never forms — so the goal is the wing point, not the enemy.
- **circle** — a rotating ring around the focus (`theta = 2π·slot/count + (now/1000)·rotSpeed`, radius ~120);
  archers loose as they orbit.
- **charge** — everyone (melee AND archers) piles onto the ONE shared focus; an all-out focused rush at faster
  move speed.

(The build also has a **retreat** order — fall back and rally — handled separately, but it's the same
`{ order, until }` timed-order machinery.)

## Files

- `gang-maneuvers.ts` — pure: `GANG_MANEUVERS` + `GangManeuver`, `validateManeuver`, the per-soldier target
  functions (`scrambleTarget`, `flankTarget`, `circleTarget`, `chargeTarget`), a small constants block, and a
  comment **sketch** of the shared-focus tick loop at the bottom.
- `adapt.prompt.md` — graft it onto your room + client.

## What you still need to wire — the wrapper

The pure functions decide *where a soldier stands*; your authoritative room owns the order and the tick. A
server message handler stores the timed order:

```ts
// message handler — the player fired a maneuver key
onMessage("maneuver", (client, raw) => {
  const order = validateManeuver(raw);          // closed set — off-list is ignored
  if (!order) return;
  state.activeManeuver = order;                  // synced string → the HUD shows it
  this.order = { order, until: Date.now() + MANEUVER_MS };
});

// per tick — run the order, expire it, select each soldier's goal
const now = Date.now();
if (this.order && now >= this.order.until) {     // the order timed out → back to formation
  this.order = null;
  state.activeManeuver = "";
}
const focus = this.order ? nearestEnemyTo(hero) : null;   // ONE shared target for the whole gang
for (const s of allies) {
  let goal: Vec | null = null;
  if (this.order) {
    const m = this.order.order;
    goal =
      m === "scramble" ? scrambleTarget(hero, s.slot)
      : m === "flank"  ? flankTarget(hero, focus, s.slot)
      : m === "circle" ? circleTarget(focus, s.slot, allies.size, now)
      : chargeTarget(focus, s.slot, allies.size);
  }
  // no order, or no valid focus → fall back to the normal follow/auto-fight goal
  moveTowards(s, goal ?? defaultGoal(s));        // path the move steps (../pathfinding/)
}
```

## Verify (scripted client — no browser)

- `send("maneuver", "circle")` near an enemy: every soldier sits on a rotating ring around the SAME enemy
  (not clumped on one side). Wait `MANEUVER_MS` → the order clears and the gang reforms.
- `flank`: the gang splits into two wings staged off the hero→focus axis and closes from both sides.
- `scramble`: an even outward scatter (golden angle), no focus required; it re-forms after.
- `send("maneuver", "garbage")` is ignored (the order set is closed + server-validated).

## Related

- `../../ai/closed-set-commander/` — the AI uses the SAME machinery: read → pick-from-a-closed-set → execute.
  These player orders are that picker with the keyboard as the chooser.
- `../squad-units/` — the formations a maneuver overrides; `surround` is the same one-shared-target lesson.
- `../pathfinding/` — the move steps that carry each soldier to its maneuver goal.
- `reference/principles-from-the-build.md` — "player commands are a closed set too" and "one shared target."
