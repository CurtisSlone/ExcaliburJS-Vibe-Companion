# Workflow — Playtest (the feel gate)

**Run when:** after building or changing anything the player touches — a mechanic, controls, pacing, a
scene transition. Green builds don't mean the game is good; this is the gate `workflows/verify-change.md`
can't be for games. (Rule 11: fun before features — this workflow is how "fun" gets checked honestly.)

## 1. Build it fresh

```bash
pnpm build && pnpm preview   # play the PRODUCTION build — dev mode hides asset/path bugs
```

## 2. Play 60 seconds, hands on

Not a code review — actually play. In order:

- **Cold start:** could someone play without being told the controls? (If keys must be explained, that's
  a finding, not a footnote.)
- **The loop:** do one full loop (play → fail/win → restart). Does restart take one input?
- **Feel:** does every meaningful action have feedback (sound, flash, motion)? Any input that feels
  late or mushy?
- **Fail state:** lose on purpose. Is it clear *why* you lost?

## 3. The honest questions

Answer in one line each, in chat, before claiming done:

1. Did you want a second round? (The only metric that matters at this stage.)
2. What's the single worst-feeling moment?
3. Did anything happen the player can't explain?

## 4. Multiplayer addendum (Stage 6+)

- Two browser windows side by side: do both see the same world within a beat?
- Kill one tab mid-game: does the room survive and the other player see them leave?
- Throttle the network (devtools): does the game degrade or desync?

## Pass when

The production build runs, the cold-start test needs no explanation, and the answer to "second round?" is
an honest yes. **A "no" on second-round blocks new systems** (rule 11) — fix the loop, don't bury it.

## On failure

The worst-feeling moment from §3 is the next task — not a new feature. If the fix spirals,
`workflows/rollback.md`.

## Related

- `workflows/verify-change.md` (the generic verify), `workflows/test.md` (simulation logic),
  `reference/ui-ux-principles.md` (HUD/menus pre-flight).
