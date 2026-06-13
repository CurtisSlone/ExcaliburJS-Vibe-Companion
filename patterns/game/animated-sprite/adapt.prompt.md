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
> - Wire the derivation: in my state→actor mirror, track each entity's previous position, compute the delta
>   each frame, derive `facing` with `facingFromVelocity`, and call `actor.setState(facing, moving)`.
> - Do NOT add a `facing` field to my Colyseus schema unless there's a real reason the server needs it —
>   infer it on the client.

**What to verify after:**

- The character animates only while moving, and faces the way it's going.
- Releasing all keys leaves it idle facing its last direction (not snapping to a default).
- It still works for a REMOTE player (the one you don't control) — because facing is derived from synced
  position, not from local input.
- No new authoritative state crept into the schema just for animation.
