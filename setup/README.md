# Workbench setup (Stage 0)

`setup-workbench.sh` installs the opinionated stack's local toolchain in one command, idempotently, on
**macOS / Linux / WSL2**. It mirrors Foundations → Module 0 (The Workbench) — so the script and the lessons
agree. Safe to re-run; it skips anything already installed.

## Run it

```bash
# from the companion folder in your project
bash vibe-companion/setup/setup-workbench.sh
```

| Flag | Effect |
|---|---|
| *(none)* | Install everything; prompt once for your git name/email + SSH key |
| `--check` / `-c` | Verify only — installs nothing, prints a pass/fail report |
| `--yes` / `-y` | Non-interactive; reads `GIT_NAME` / `GIT_EMAIL` env vars |
| `--with-ollama` | Also install Ollama (you don't need it until AI Infrastructure Basics) |
| `--with-security` | Also install **gitleaks** — a secret scanner (hygiene, *not* SAST). Powers the real secret scan in `workflows/security-check.md` + `pre-commit.md`. Optional — those fall back to grep without it. |
| `--skip-git-identity` | Leave git config / SSH keys untouched |
| `--help` / `-h` | Print usage |

> **New here?** The guided first-run is [`onboarding.md`](onboarding.md) — tell your assistant **"set me up"**
> and it walks you through this script *plus* creating your GitHub and DigitalOcean accounts.

## What it installs

- **git** + **GitHub CLI (`gh`)** (+ your identity and an ed25519 SSH key; `gh auth login` uploads it for you)
- **nvm → Node LTS → pnpm** (via Corepack — the school uses pnpm, not npm)
- **Docker** (Engine on Linux/WSL2 via `get.docker.com`; Docker Desktop on macOS)
- **VSCode** + extensions: Tailwind CSS IntelliSense, Biome, GitLens, Dev Containers (+ WSL on Windows)
- **VSCode settings**: `formatOnSave`, Biome as default formatter, `tabSize: 2`, LF line endings
- **direnv** (+ the shell hook)

## What stays manual (on purpose)

- **macOS:** open Docker Desktop once to finish its setup (GUI permission prompts).
- **Everyone:** paste the SSH public key the script prints into GitHub → *Settings → SSH and GPG keys*.
- **Windows:** install VSCode on the **Windows** side + the **WSL** extension, and run this script **inside**
  your WSL2 Ubuntu terminal — not in PowerShell or Git Bash. The script detects native Windows and stops with
  instructions.
- **WSL2:** if the script enables systemd or you set mirrored networking, run `wsl --shutdown` from Windows
  once so both take effect.

## After it runs

Open a **fresh terminal** (nvm, pnpm, the docker group, and the direnv hook only apply to new shells), then:

```bash
bash vibe-companion/setup/setup-workbench.sh --check   # confirm everything's green
```

Then you're ready for Stage 1 of [`../recipes/00-ship-a-game.md`](../recipes/00-ship-a-game.md).

## Safety

Idempotent and inspectable — read it before you run it. It uses `sudo` only where required (Docker Engine,
apt packages, the WSL systemd flag) and prints what it's doing. It never deletes anything and never
overwrites an existing VSCode `settings.json` blindly (it merges with `python3`, or leaves it alone).
