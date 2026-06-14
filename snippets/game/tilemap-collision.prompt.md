# Adapt-it prompt — Per-tile collision + slide

Run this with your assistant to make walls / water / obstacles block the player, with smooth sliding.

---

**Prompt:**

> Add `snippets/game/tilemap-collision.ts` to my SERVER code (the server owns position).
> - I have a tile map as a row-major string (or I can build one). Define which characters are solid as a
>   `Set` and build a `SolidAt` with `solidFromString(terrain, cols, rows, SOLID)`.
> - In my movement step, after computing the desired next position and clamping it to the area bounds, call
>   `slideMove(solid, TILE, {x,y}, want, HALF)` and use the result as the player's new position (HALF =
>   half the player box).
> - Keep this server-side and pure; the client just renders the synced position.
> - Add unit tests: a box on open ground is clear; a box centred on a solid tile reports a hit; a box that
>   straddles into a solid tile reports a hit; moving diagonally into a wall slides along one axis.

**What to verify after:**

- You can't walk into walls / water / obstacles, and you **slide** along them (moving into a wall
  diagonally still lets you move along it, you don't stick).
- The thing you SEE blocking you is the thing that blocks you — because the client renders the same tile
  string the server collides against.
- It's resolved on the server; the client never decides collision.
