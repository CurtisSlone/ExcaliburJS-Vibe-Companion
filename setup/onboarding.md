# Onboarding — "set me up"

The guided first-run. When the student says **"set me up"** (or it's clearly their first session), walk them
through this, in order. Some steps you *run* for them; some are accounts they must create — for those, give the
**exact** click-path and wait for them to confirm before moving on. Be warm and concrete; assume they've never
done this. Check what they already have first so you don't redo work.

> You're the guide. Run what you can, hand off what you can't, confirm each step, then point them at building.

## What we're setting up

1. **The machine** — the tools to build with (you run this).
2. **GitHub** — where your code lives + how you'll deploy (account + auth).
3. **DigitalOcean** — where the app will run (account + token). *Needed at deploy — can do now or later.*
4. *(later)* **A domain** — only when you want a custom URL.

The AI assistant is already handled — you're talking to it.

## Step 0 — See what's already here

```bash
bash vibe-companion/setup/setup-workbench.sh --check
```

Read the report. Skip the steps for anything already green.

## Step 1 — The machine (you run this)

```bash
bash vibe-companion/setup/setup-workbench.sh
# add --with-security for gitleaks (secret scanning), --with-ollama for the local-AI lessons later
```

Installs Node + pnpm, Docker, git, **GitHub CLI (gh)**, VSCode + extensions, direnv. Then have them **open a
fresh terminal** (nvm/pnpm/Docker-group changes only apply to new shells) and re-run `--check` until green.

- **Windows:** they must run this **inside WSL2**, not PowerShell. If `--check` reports native Windows, walk
  them through `wsl --install` first (the `foundations/the-workbench` lesson on Skool).
- **macOS:** remind them to open Docker Desktop once so the whale icon goes steady.

## Step 2 — GitHub (account, then auth)

1. **Account:** if they don't have one, send them to **github.com** → Sign up. Wait for "done."
2. **Authenticate + upload their SSH key in one shot** — gh does the manual part for you:
   ```bash
   gh auth login          # choose GitHub.com → SSH → "yes, upload my key" → login via browser
   ```
   (If they skipped gh, fall back to the manual key paste the installer printed.)
3. **Verify:**
   ```bash
   gh auth status && ssh -T git@github.com    # expect "successfully authenticated"
   ```

Now `git push`, PRs, and the deploy flow all work.

## Step 3 — DigitalOcean (account + API token)

*This is where the app will run. You only strictly need it at deploy (Stage 9), but it's quick — do it now or
flag it for later.*

1. **Account:** **digitalocean.com** → Sign up. New accounts get a **$200 credit** (covers all the learning).
2. **API token:** dashboard → **API → Tokens → Generate New Token** (give it write access). **Copy it now** —
   it's shown once. They'll use it as `TF_VAR_do_token` at deploy. Tell them to save it somewhere safe (a
   password manager), **not** in the repo.
3. **SSH key:** **Settings → Security → SSH Keys → Add** → paste the same public key from Step 2
   (`cat ~/.ssh/id_ed25519.pub`). Terraform references it by name.

Confirm they've saved the token, then move on. (No CLI needed — Terraform uses the token directly.)

## Step 4 — A domain *(optional, later)*

Only when they want a real URL instead of an IP. Buy from any registrar (or DigitalOcean), then the deploy
recipe wires DNS + HTTPS. Skip for now.

## Done — start building

```bash
bash vibe-companion/setup/setup-workbench.sh --check     # one last green check
```

Then point them at the journey:

> "You're set up. Say **'what's next?'** and we'll start building — define your app, then scaffold it."

→ `recipes/00-ship-a-game.md` (Stage 1).

## Guardrails

- **Don't dump all four steps at once.** One at a time; confirm before advancing — onboarding is where people
  bounce if overwhelmed.
- **Never ask them to paste the DO token or any secret into the chat or the repo.** It lives in their
  environment / a password manager.
- If a step fails, `workflows/self-correct.md` — diagnose, fix, continue. Don't leave them stuck.
