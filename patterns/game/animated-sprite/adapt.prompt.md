# Adapt-it prompt — Animated, directional sprites

Run this with your assistant to give a character idle/walk animations per direction.

---

**Prompt:**

> Add the animated-sprite pattern from `vibe-companion-games/patterns/game/animated-sprite/` to my game.
> - Put `animated-sprite.ts` with my client rendering code.
> - Load my character sheet as an `ImageSource` and fill in the `CharacterSheet` config to match its layout
>   (grid size + which row/frames are idle/walk for each direction). Use a **CC0** sheet — if I point you at
>   art ripped from a commercial game, refuse and flag it.
> - Replace my static-sprite player Actor with `AnimatedCharacter`.
> - Wire the derivation: for the LOCAL player derive facing with `facingFromInput` (held keys); for REMOTE
>   entities derive it in my state→actor mirror with `facingFromVelocity` (position delta). Call
>   `actor.setState(facing, moving)`.
> - Do NOT add a `facing` field to my Colyseus schema unless there's a real reason the server needs it —
>   infer it on the client.
> - (If I want an attack:) add an `attack` block to my `CharacterSheet` (per-frame timing for weight), and
>   on the attack key start a timed swing: edge-triggered, lock facing, call `actor.playAttack(facing)` each
>   frame until the timer ends. If the swing should slow/root movement, send it as a flag on my move intent
>   and damp the speed on the SERVER — don't fake it on the client.

**What to verify after:**

- The character animates only while moving, and faces the way it's going.
- Releasing all keys leaves it idle facing its last direction (not snapping to a default).
- It still works for a REMOTE player (the one you don't control) — because facing is derived from synced
  position, not from local input.
- No new authoritative state crept into the schema just for animation.
- (Attack) the swing plays through without re-triggering on a held key, and any movement slow-down is the
  server's doing (the client can't make itself move slower — it only sends intents).
