# Where Free ends (out of scope)

This companion covers shipping a real multiplayer browser game with prompt-only AI. Some things are
**deliberately not here** — not because they don't matter, but because they're where Premium begins. When a
student asks for one of these, the companion should: acknowledge it's real, give the **honest sketch**, and
name the upgrade — **not** half-implement it.

## The AI ceiling (the big one)

- **Reliable AI-driven game behavior** — making the model's choices trustworthy enough to drive gameplay.
  The prompt-only version (Stage 7's encounter picker, measured with `patterns/ai/local-ai-classify/`)
  shows the failure rate: invalid actions, broken character, drift. The fix — closed-set transitions,
  grammar-constrained decoding, loop guards, *generative action over generative text* — is **Premium's
  action chain pattern**. The four flagship applications live there too:
  - the **Dynamic Dungeon Master** (procedural encounter direction),
  - **auto-battler tactics** (boss stance routing),
  - the **interrogation game** (state-gated NPC psychology — prompt-injection-proof),
  - the **ecosystem simulator** (global events with loop guards).

  This is the whole upgrade thesis (see CLAUDE.md rule 5).

## Multiplayer depth

- **Client-side prediction, lag compensation, rollback netcode** → the Free room is authoritative and
  honest about latency. Competitive-feel netcode is Premium territory.
- **Scaling rooms beyond one node** (Redis presence, load-balanced matchmaking) → Free ships one droplet,
  one node. Premium `production-engineering`.
- **Anti-cheat beyond server validation** (replay analysis, anomaly detection) → Free validates every
  intent server-side; that's the right 80%. The rest is Premium.

## Auth & accounts beyond the basics

- OAuth / "Sign in with Google", magic links, 2FA → Premium `advanced-auth`.
- Guilds/clans/teams with roles and permissions → that's RBAC + multi-tenancy. Premium `advanced-auth`.

## Backend depth

- **Background jobs** (tournament brackets resolving overnight, scheduled resets) → Premium `background-jobs`.
- **Payments / in-game purchases / Stripe** → Premium `webhooks-integrations`.
- **Transactional email** (password reset, match notifications) → Premium; the Free shape is in-app state.
- **Caching & performance at scale** → Premium `caching-performance`.

## Ops & distribution

- **CI/CD, observability/metrics, load testing** → Premium `production-engineering`.
- **Native / Steam / mobile export** (Tauri, Capacitor, store packaging) → out of scope; the Free target is
  the browser at your own domain.

## Spot the drift early (for the companion)

Premium territory usually arrives disguised as a design decision — catch it at Stage 1/5, when it's a
sentence in the spec:

- "Guilds", "clans", "teams with ranks" in the design → roles + multi-tenancy. Premium `advanced-auth`.
  **Honest exception:** a single `is_admin` flag so the founder can moderate is fine in Free.
- "AI decides what happens next" as a *load-bearing mechanic* (not flavor) → that's an action chain. Free
  builds the prompt-only version and measures it (the ceiling); Premium makes it shippable. Say so at
  design time, not after three weeks of prompt tweaking.
- "Sell skins / unlock with purchase" → payments. Premium `webhooks-integrations`.
- "Daily reset / overnight tournament" → background jobs. The Free shape: resolve on next request.
- "Ranked matchmaking with skill ratings at scale" → fine as a single-node leaderboard in Free; the moment
  it needs distributed state, it's Premium.

Same protocol as the decline, but softer — a heads-up at design time, plus the in-scope version so the
build keeps moving.

## How to decline (for the companion)

> "That's past what the Free tier covers — it's [Premium destination]. Here's the honest shape of the fix:
> [2–3 sentence sketch]. Building it properly is the upgrade." Then stop. Don't scaffold Premium territory.

Premium lives in the same Skool group: <https://www.skool.com/vibe-engineering-9169>.

The pain of hitting these walls — especially the AI ceiling, in the student's own game — **is** the
pedagogy. Don't paper over it.
