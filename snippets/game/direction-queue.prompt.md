# Adapt-it prompt — Direction queue (last-press-wins input)

Run this with your assistant to add tight 4-direction input to your game.

---

**Prompt:**

> Add the `DirectionQueue` from `vibe-companion-games/snippets/game/direction-queue.ts` to my game's input.
> - Put it with my input/controller code (if I have `patterns/game/input-controller/`, fold it in there).
> - Pump it from my Excalibur `preupdate`: `press(dir)` on `wasPressed`, `release(dir)` on `wasReleased`,
>   for the four arrow/WASD keys.
> - This game is **server-authoritative**, so DON'T move the player from the queue directly. Send
>   `dirs.direction` (or the held set) as an **intent** the server validates and acts on. The client never
>   sets position.
> - If my game uses free 8-direction movement (not cardinal), tell me — last-press priority is a
>   4-direction concept and the boolean-per-axis approach is the right fit instead.

**What to verify after:**

- Hold one direction, tap a second, release it → you snap back to the first (that's the whole point).
- The player still doesn't move when the *server* says it can't (e.g., during a stun / game-over) — because
  the queue only produces an intent; the server owns the outcome.
- No `any`. `Dir` stays a union of the four strings.
