# Adapt-it prompt — Input controller (intents, not actions)

---

**Prompt:**

> Using `vibe-companion/patterns/game/input-controller/input-controller.ts` as the template, refactor
> my client input into an intent controller.
> - Find where I currently read keys and send to the server (likely an Excalibur `preupdate` in my
>   main/renderer). Pull the key map out into a `Bindings` table; replace the inline read with
>   `readMoveIntent`, and the inline "send on change" with `makeIntentSender`.
> - Keep my **existing wire format and message name** so the server doesn't change — match what my
>   Colyseus room's `onMessage("input", …)` expects. If the shapes differ, tell me before editing.
> - Keep one-shot actions (throw/interact) as `wasPressed` edge events, separate from the held intent.
> - Map my engine's key check to the binding codes (Excalibur `Keys`) in one adapter object.
> - Do NOT make the controller move the player or decide outcomes — it only emits intent. The server
>   simulates. Show me the before/after of the one preupdate handler.

**The rule to hold onto:** the controller says *what the player wants*; the **server** decides *what
happens*. If you find yourself updating a position or spawning a projectile on the client, stop —
that belongs on the server (it owns game truth).

**What to verify after:**

- **Only the held set changing causes a send** — log inside the sender; hold a key and confirm it
  fires once on press and once on release, not every frame.
- **The server still receives the same message** — the room's `onMessage("input")` handler is
  unchanged and players still move.
- **Rebinding is a data change** — swap WASD for, say, IJKL in the `Bindings` table only; movement
  follows, no other code touched.
- **No client-side authority crept in** — search the controller for position math or `room.state`
  writes; there should be none.
- Then play it for 60 seconds (`vibe-companion/workflows/playtest.md`) — movement should feel the
  same as before the refactor.
