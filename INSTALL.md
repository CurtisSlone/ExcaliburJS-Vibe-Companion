# Install

The companion is a folder you drop into your own project. Three steps.

## 1. Copy the folder in

Put this whole folder at the root of your project, named `vibe-companion-games/`:

```
your-game/
├── vibe-companion-games/   ← this folder
├── game/
├── server/
└── CLAUDE.md               ← your project's existing CLAUDE.md (create one if you don't have it)
```

(Or download the zip from the free-member resources in the
[Vibe Engineering Skool group](https://www.skool.com/vibe-engineering-9169) and unzip it here.)

## 2. Wire it into your root CLAUDE.md

Add this one line to your project's root `CLAUDE.md` (create the file if it doesn't exist):

```
@vibe-companion-games/CLAUDE.md
```

That `@import` tells Claude Code to load the companion's router every session. If you use Cursor or another
assistant that doesn't support `@import`, just tell it once: *"Read `vibe-companion-games/CLAUDE.md` and
follow it."*

## 3. First prompt: "set me up"

If this is a fresh machine, make your **very first prompt** to your assistant:

> **set me up**

It runs the guided onboarding ([`setup/onboarding.md`](setup/onboarding.md)) — installs the toolchain and
walks you through creating your GitHub and DigitalOcean accounts. When it's done, say **"what's next?"**
to start the build journey.

## 4. Build

- "Let's build a game — start the Vibe Engineering build journey."
- "Add a leaderboard with saves."
- "Two browsers, one world — set up the multiplayer room."
- "The AI keeps picking encounters that don't exist — what do I do?"

It'll pull the right pattern, snippet, or recipe and apply it to *your* code.

## Updating

Re-download and replace the `vibe-companion-games/` folder. Your game code is untouched — the companion is
read-only reference; it never owns your app's files.

## Uninstall

Delete the folder and remove the `@vibe-companion-games/CLAUDE.md` line from your root `CLAUDE.md`.
