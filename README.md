# Vibe Engineering Game Companion

A drop-in companion for your game project that makes your AI assistant teach you while you build — applying
[Vibe Engineering](https://www.skool.com/vibe-engineering-9169)'s engineering patterns and recipes to **your
actual game**: a multiplayer browser game you deploy to your own domain.

> Vibe coding gets you a demo. Vibe Engineering gets you a product you own.

## What's inside

- **`recipes/`** — step-by-step playbooks; the master one is `00-ship-a-game.md`, the 10-stage journey from
  empty folder to a deployed multiplayer game.
- **`patterns/`** — whole reusable units: validated API routes, schema + migrations, session auth, the
  deploy stack, the measured prompt-only AI pattern.
- **`snippets/`** — small drop-in fragments with adapt-it prompts.
- **`workflows/`** — runbooks your assistant *runs* before claiming done — including `playtest.md`, the
  "is it actually fun?" gate.
- **`stack.md`** — the opinionated stack everything assumes.
- **`manifest.json`** — the routing brain + official-docs index for every tool in the stack.
- **Lessons live on Skool** (companion-first): the companion notices what you keep asking about and points
  you at the free classroom that covers it. Act first, learn as you go.

## Install

Copy this folder into your repo as `vibe-companion-games/`, then add one line to your project's root
`CLAUDE.md`:

```
@vibe-companion-games/CLAUDE.md
```

Then ask your assistant to build something — "start the build journey", "add a leaderboard", "why does the
AI keep spawning things that don't exist?" — and it routes through the companion.

## The stack it assumes

Excalibur.js + TypeScript + Vite for the game · plain DOM + Tailwind for HUD/menus · Colyseus for
multiplayer rooms · Hono + TypeScript REST API · PostgreSQL + Drizzle · Ollama behind a server-side AI
gateway · DigitalOcean + Terraform + Docker for hosting. See [stack.md](stack.md) for the why.

## Scope

This is the **free tier**. It ships a real multiplayer browser game with prompt-only AI — and it's honest
about where that ends: when AI behavior has to be *reliable* enough to drive gameplay, you'll measure the
failure rate in your own game. That ceiling is where
[Premium](https://www.skool.com/vibe-engineering-9169)'s action chain pattern picks up.

## License

The companion's own content — see `LICENSE`. Official tool docs are **linked, not redistributed**; fetch
them from the sources in `manifest.json`.
