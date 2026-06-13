# Reference — Client-authoritative & peer-to-peer multiplayer (and why we don't ship it)

> Captured for future reference, 2026-06-13. Described from studying a third-party P2P top-down demo — the
> *model* and its trade-offs, in our own words. No third-party code is reproduced here.

This companion's whole multiplayer story is **server-authoritative** (`patterns/multiplayer/colyseus-room/`):
clients send intents, one server owns the truth, clients render it. There's an older, simpler-looking model
you'll meet in tutorials and jam games — **client-authoritative, often peer-to-peer (P2P)** — and it's worth
understanding precisely so you know what you're choosing *against*.

## What the model is

Every client runs its **own** copy of the simulation and is trusted to report its **own** state. There is no
referee. Two common shapes:

- **P2P broadcast (no server).** Each client computes its player's state, serialises it (often to a small
  string), and — only when it changes — emits it to the other peers over a peer connection (WebRTC/PeerJS).
  Each peer applies what it receives. The demo we studied did exactly this: a `diff-and-emit` updater that
  skips the send when the serialised state is unchanged.
- **Client-authoritative with a relay.** A server exists but only **relays** messages; it doesn't validate
  or simulate. "I'm at (x, y) now" from a client is taken as fact and forwarded.

In both, the sentence that defines the model is: **the client decides where it is, and everyone believes it.**

## Why it's tempting

- **Almost no server.** No tick loop, no authoritative state, sometimes no server at all — cheap to host.
- **Zero input latency for your own avatar.** You move yourself instantly because you *are* the authority;
  there's no round-trip to feel.
- **Fast to prototype.** A weekend co-op demo or a LAN party game gets on screen quickly.

## Why this stack rejects it (the trade-offs)

- **Trivially cheatable.** If the client owns its position/score/health, a player edits a value and teleports,
  becomes invincible, or sets their score to 9999. There is no place to *stop* them, because there's no
  authority — validation has nowhere to live. (Our `colyseus-room` exists precisely to give it a home.)
- **No single source of truth → desync.** Two clients disagreeing about the world have no referee to settle
  it. Collisions, pickups, "who got there first" become ambiguous; you get rubber-banding and ghosts.
- **It breaks the game's *design*, not just its security.** Driftdelve's drifting dungeon only works because
  the **server** decides what a chunk regenerates into and what's stable — if clients owned that, two players
  would see different dungeons. Many mechanics are *impossible* without one authority.
- **P2P has its own operational tax.** NAT traversal, connection meshes that grow with player count, and
  **host migration** (what happens when the "authoritative-ish" peer disconnects?) — real complexity that a
  single authoritative server simply doesn't have.

## The honest nuance

Client-authoritative isn't "wrong" everywhere — it's a legitimate pick for **trusted, non-competitive,
small-N** settings: a LAN co-op toy, a splitscreen-over-network hangout, a prototype where cheating is a
non-issue. The mistake is shipping it for anything **public or competitive**, where "the client owns the
truth" means "anyone can rewrite the truth."

And note the thing P2P clients get for free that we deliberately give up: **instant local movement.** We pay
a round-trip (your avatar snaps to server state — see `patterns/multiplayer/client-integration/` §latency).
Closing that gap *without* surrendering authority is **client-side prediction + server reconciliation** —
real netcode, out of scope for this tier (Premium). The cheap "fix" of just trusting the local position is
exactly the slide back into this model.

## The one-line summary

> **Client-authoritative/P2P:** the client owns the truth — fast and cheap, but anyone can rewrite it.
> **Server-authoritative (our stack):** the server owns the truth — clients send intents and render results.
> For anything public, the second is the only honest choice.

## Related

- `patterns/multiplayer/colyseus-room/` — the server-authoritative pattern this contrasts with.
- `patterns/multiplayer/client-integration/` — the client half, and the honest latency trade we accept.
- `reference/principles-from-the-build.md` §1 — "the server owns the truth; the client renders it."
- `out-of-scope.md` — client-side prediction / rollback netcode lives in Premium.
