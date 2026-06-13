#!/usr/bin/env bash
#
# Vibe Engineering — Workbench auto-installer (Stage 0)
# Installs the opinionated stack's local toolchain, idempotently, on macOS / Linux / WSL2.
# Mirrors Foundations · Module 0 (The Workbench). Safe to re-run.
#
# Usage:
#   bash setup-workbench.sh            # install everything (interactive for git identity)
#   bash setup-workbench.sh --check    # verify only; install nothing
#   bash setup-workbench.sh --yes      # non-interactive (uses GIT_NAME / GIT_EMAIL env vars)
#   bash setup-workbench.sh --with-ollama        # also install Ollama (used later, in AI Infra Basics)
#   bash setup-workbench.sh --with-security      # also install gitleaks (secret scanning; hygiene, not SAST)
#   bash setup-workbench.sh --skip-git-identity  # don't touch git config / SSH keys
#
# What it deliberately leaves manual (can't / shouldn't be scripted):
#   - Opening Docker Desktop on macOS the first time (GUI permission prompts)
#   - Pasting your SSH public key into GitHub (a web step)
#   - On Windows: VSCode itself is installed on Windows, not in WSL — run this INSIDE WSL2

set -uo pipefail

# ---------------------------------------------------------------------------
# flags
# ---------------------------------------------------------------------------
CHECK_ONLY=0; ASSUME_YES=0; WITH_OLLAMA=0; SKIP_GIT_ID=0; WITH_SECURITY=0
for arg in "$@"; do
  case "$arg" in
    --check|-c)          CHECK_ONLY=1 ;;
    --yes|-y)            ASSUME_YES=1 ;;
    --with-ollama)       WITH_OLLAMA=1 ;;
    --with-security)     WITH_SECURITY=1 ;;
    --skip-git-identity) SKIP_GIT_ID=1 ;;
    -h|--help)           grep '^#' "$0" | sed 's/^# \{0,1\}//'; exit 0 ;;
    *) echo "Unknown option: $arg (try --help)"; exit 2 ;;
  esac
done

# ---------------------------------------------------------------------------
# output helpers
# ---------------------------------------------------------------------------
if [ -t 1 ]; then
  B=$(printf '\033[1m'); G=$(printf '\033[32m'); Y=$(printf '\033[33m'); R=$(printf '\033[31m'); C=$(printf '\033[36m'); X=$(printf '\033[0m')
else B=""; G=""; Y=""; R=""; C=""; X=""; fi
info() { printf "%s==>%s %s\n" "$C" "$X" "$*"; }
ok()   { printf "  %s✓%s %s\n" "$G" "$X" "$*"; }
warn() { printf "  %s!%s %s\n" "$Y" "$X" "$*"; }
err()  { printf "  %s✗%s %s\n" "$R" "$X" "$*"; }
have() { command -v "$1" >/dev/null 2>&1; }

confirm() { # confirm "message" -> 0 if yes
  [ "$ASSUME_YES" = 1 ] && return 0
  printf "  %s?%s %s [y/N] " "$Y" "$X" "$1"; read -r reply </dev/tty
  case "$reply" in [yY]*) return 0 ;; *) return 1 ;; esac
}

# ---------------------------------------------------------------------------
# platform detection
# ---------------------------------------------------------------------------
OS="unknown"; IS_WSL=0
case "$(uname -s)" in
  Darwin) OS="mac" ;;
  Linux)
    OS="linux"
    if grep -qiE "(microsoft|wsl)" /proc/version 2>/dev/null; then IS_WSL=1; fi ;;
  MINGW*|MSYS*|CYGWIN*)
    err "This looks like native Windows (Git Bash / MSYS)."
    err "Set up WSL2 first ('wsl --install' in an admin PowerShell), then run this INSIDE your WSL2 Ubuntu terminal."
    exit 1 ;;
esac
[ "$OS" = "unknown" ] && { err "Unsupported OS: $(uname -s)"; exit 1; }

PLATFORM_LABEL="$OS"; [ "$IS_WSL" = 1 ] && PLATFORM_LABEL="linux (WSL2)"

# apt helper (Debian/Ubuntu only); returns 1 if not apt-based
APT=0; have apt-get && APT=1
apt_install() { sudo apt-get install -y "$@" >/dev/null 2>&1; }

printf "\n%sVibe Engineering — Workbench setup%s  (%s)\n" "$B" "$X" "$PLATFORM_LABEL"
[ "$CHECK_ONLY" = 1 ] && info "Check-only mode: verifying, installing nothing."

# ===========================================================================
# installers (each is idempotent; each no-ops in --check mode)
# ===========================================================================

ensure_homebrew() { # mac only
  [ "$OS" = "mac" ] || return 0
  if have brew; then ok "Homebrew present"; return 0; fi
  [ "$CHECK_ONLY" = 1 ] && { err "Homebrew missing"; return 1; }
  confirm "Install Homebrew (needed to install GUI apps on macOS)?" || { warn "Skipped Homebrew"; return 1; }
  info "Installing Homebrew…"
  /bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"
  # load brew into this shell
  [ -x /opt/homebrew/bin/brew ] && eval "$(/opt/homebrew/bin/brew shellenv)"
  [ -x /usr/local/bin/brew ]   && eval "$(/usr/local/bin/brew shellenv)"
  have brew && ok "Homebrew installed" || { err "Homebrew install failed"; return 1; }
}

install_git() {
  info "git"
  if have git; then ok "git $(git --version | awk '{print $3}')"; return 0; fi
  [ "$CHECK_ONLY" = 1 ] && { err "git missing"; return 1; }
  if [ "$OS" = "mac" ]; then
    have brew && brew install git || xcode-select --install
  elif [ "$APT" = 1 ]; then
    sudo apt-get update >/dev/null 2>&1; apt_install git
  fi
  have git && ok "git installed" || err "install git manually"
}

install_gh() {
  info "GitHub CLI (gh) — streamlines auth + uploads your SSH key in onboarding"
  if have gh; then ok "gh $(gh --version | head -1 | awk '{print $3}')"; return 0; fi
  [ "$CHECK_ONLY" = 1 ] && { warn "gh missing"; return 1; }
  if [ "$OS" = "mac" ]; then
    have brew && brew install gh
  elif [ "$APT" = 1 ]; then
    info "Installing gh (GitHub apt repo)…"
    apt_install wget
    sudo mkdir -p -m 755 /etc/apt/keyrings
    wget -qO- https://cli.github.com/packages/githubcli-archive-keyring.gpg | sudo tee /etc/apt/keyrings/githubcli-archive-keyring.gpg >/dev/null
    sudo chmod go+r /etc/apt/keyrings/githubcli-archive-keyring.gpg
    echo "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/githubcli-archive-keyring.gpg] https://cli.github.com/packages stable main" | sudo tee /etc/apt/sources.list.d/github-cli.list >/dev/null
    sudo apt-get update >/dev/null 2>&1; apt_install gh
  fi
  have gh && ok "gh installed" || warn "couldn't install gh — git+SSH still works; install from cli.github.com"
}

install_node_pnpm() {
  info "nvm + Node (LTS) + pnpm"
  export NVM_DIR="${NVM_DIR:-$HOME/.nvm}"
  # load nvm if already installed
  [ -s "$NVM_DIR/nvm.sh" ] && . "$NVM_DIR/nvm.sh"

  if ! have nvm && [ ! -s "$NVM_DIR/nvm.sh" ]; then
    if [ "$CHECK_ONLY" = 1 ]; then err "nvm missing"; else
      info "Installing nvm…"
      curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/master/install.sh | bash
      . "$NVM_DIR/nvm.sh"
    fi
  fi
  [ -s "$NVM_DIR/nvm.sh" ] && ok "nvm present" || warn "nvm not loaded (open a new terminal)"

  if have node; then ok "node $(node --version)"; else
    [ "$CHECK_ONLY" = 1 ] && err "node missing" || { info "Installing Node LTS…"; nvm install --lts >/dev/null 2>&1; nvm use --lts >/dev/null 2>&1; have node && ok "node $(node --version)"; }
  fi

  if have pnpm; then ok "pnpm $(pnpm --version)"; else
    if [ "$CHECK_ONLY" = 1 ]; then err "pnpm missing"; elif have corepack; then
      info "Enabling pnpm via corepack…"; corepack enable pnpm >/dev/null 2>&1; have pnpm && ok "pnpm $(pnpm --version)" || warn "open a new terminal, then: corepack enable pnpm"
    else warn "corepack not found — install Node first"; fi
  fi
}

install_docker() {
  info "Docker"
  if have docker; then ok "docker $(docker --version | awk '{print $3}' | tr -d ,)"; else
    if [ "$CHECK_ONLY" = 1 ]; then err "docker missing"; return 1; fi
    if [ "$OS" = "mac" ]; then
      if have brew; then info "Installing Docker Desktop…"; brew install --cask docker; warn "Open Docker Desktop once to finish setup (menu-bar whale must be steady)."; fi
    else
      confirm "Install Docker Engine via get.docker.com (uses sudo)?" || { warn "Skipped Docker"; return 1; }
      curl -fsSL https://get.docker.com | sh
      sudo usermod -aG docker "$USER"
      warn "Log out/in (or run: newgrp docker) so you can run docker without sudo."
    fi
  fi
  # WSL2: enable systemd so the daemon starts automatically
  if [ "$IS_WSL" = 1 ] && [ "$CHECK_ONLY" = 0 ]; then
    if ! grep -q "systemd=true" /etc/wsl.conf 2>/dev/null; then
      info "WSL2: enabling systemd in /etc/wsl.conf…"
      printf "[boot]\nsystemd=true\n" | sudo tee /etc/wsl.conf >/dev/null
      warn "WSL2: also set mirrored networking on the Windows side, then run 'wsl --shutdown':"
      warn '       PowerShell:  "[wsl2]`nnetworkingMode=mirrored" | Set-Content "$HOME\.wslconfig"'
    fi
  fi
}

install_vscode_and_extensions() {
  info "VSCode + extensions"
  if [ "$IS_WSL" = 1 ] && ! have code; then
    warn "On WSL2, install VSCode on the WINDOWS side + the 'WSL' extension, then reconnect (it injects 'code')."
  elif ! have code; then
    if [ "$CHECK_ONLY" = 1 ]; then err "VSCode 'code' CLI missing"; else
      if [ "$OS" = "mac" ] && have brew; then info "Installing VSCode…"; brew install --cask visual-studio-code
      elif [ "$OS" = "linux" ] && [ "$APT" = 1 ]; then
        info "Installing VSCode (Microsoft apt repo)…"
        apt_install wget gpg
        wget -qO- https://packages.microsoft.com/keys/microsoft.asc | gpg --dearmor > /tmp/packages.microsoft.gpg
        sudo install -D -o root -g root -m 644 /tmp/packages.microsoft.gpg /etc/apt/keyrings/packages.microsoft.gpg
        echo "deb [arch=amd64,arm64,armhf signed-by=/etc/apt/keyrings/packages.microsoft.gpg] https://packages.microsoft.com/repos/code stable main" | sudo tee /etc/apt/sources.list.d/vscode.list >/dev/null
        rm -f /tmp/packages.microsoft.gpg; sudo apt-get update >/dev/null 2>&1; apt_install code
      fi
    fi
  fi
  have code && ok "code $(code --version 2>/dev/null | head -1)"

  if have code && [ "$CHECK_ONLY" = 0 ]; then
    local exts=(bradlc.vscode-tailwindcss biomejs.biome eamodio.gitlens ms-vscode-remote.remote-containers)
    [ "$IS_WSL" = 1 ] && exts+=(ms-vscode-remote.remote-wsl)
    local installed; installed=$(code --list-extensions 2>/dev/null)
    for e in "${exts[@]}"; do
      if printf '%s\n' "$installed" | grep -qix "$e"; then ok "ext $e"; else
        info "Installing extension $e…"; code --install-extension "$e" >/dev/null 2>&1 && ok "ext $e" || warn "couldn't install $e"
      fi
    done
  fi
}

write_vscode_settings() {
  [ "$CHECK_ONLY" = 1 ] && return 0
  info "VSCode settings (formatOnSave, Biome, tabSize 2, LF)"
  local dir
  case "$OS" in
    mac)   dir="$HOME/Library/Application Support/Code/User" ;;
    linux) dir="$HOME/.config/Code/User" ;;
  esac
  if [ "$IS_WSL" = 1 ]; then
    warn "WSL2: settings live in your Windows VSCode. Add via F1 → 'Preferences: Open User Settings (JSON)':"
    printf '       {"editor.formatOnSave":true,"editor.defaultFormatter":"biomejs.biome","editor.tabSize":2,"files.eol":"\\n"}\n'
    return 0
  fi
  mkdir -p "$dir"; local f="$dir/settings.json"
  if [ ! -f "$f" ]; then
    cat > "$f" <<'JSON'
{
  "editor.formatOnSave": true,
  "editor.defaultFormatter": "biomejs.biome",
  "editor.tabSize": 2,
  "files.eol": "\n"
}
JSON
    ok "wrote $f"
  elif have python3; then
    python3 - "$f" <<'PY'
import json,sys
p=sys.argv[1]
try: d=json.load(open(p))
except Exception: d={}
d.update({"editor.formatOnSave":True,"editor.defaultFormatter":"biomejs.biome","editor.tabSize":2,"files.eol":"\n"})
json.dump(d,open(p,"w"),indent=2)
PY
    ok "merged settings into $f"
  else
    warn "settings.json exists; add these keys manually: formatOnSave, defaultFormatter=biomejs.biome, tabSize=2, files.eol=\\n"
  fi
}

install_direnv() {
  info "direnv"
  if have direnv; then ok "direnv present"; else
    [ "$CHECK_ONLY" = 1 ] && { err "direnv missing"; return 1; }
    if [ "$OS" = "mac" ] && have brew; then brew install direnv
    elif [ "$APT" = 1 ]; then apt_install direnv; fi
    have direnv && ok "direnv installed"
  fi
  # shell hook
  if [ "$CHECK_ONLY" = 0 ] && have direnv; then
    local rc="$HOME/.bashrc"; [ -n "${ZSH_VERSION:-}" ] && rc="$HOME/.zshrc"
    if ! grep -q 'direnv hook' "$rc" 2>/dev/null; then
      printf '\neval "$(direnv hook %s)"\n' "$(basename "${SHELL:-bash}")" >> "$rc"
      ok "added direnv hook to $rc (open a new terminal to load it)"
    fi
  fi
}

setup_git_identity() {
  [ "$SKIP_GIT_ID" = 1 ] && { info "git identity / SSH — skipped (--skip-git-identity)"; return 0; }
  info "git identity + SSH key for GitHub"
  have git || { warn "git not installed; skipping identity"; return 0; }

  local name email
  name=$(git config --global user.name || true)
  email=$(git config --global user.email || true)
  if [ -z "$name" ] || [ -z "$email" ]; then
    if [ "$CHECK_ONLY" = 1 ]; then err "git user.name/user.email not set"; return 1; fi
    name="${GIT_NAME:-}"; email="${GIT_EMAIL:-}"
    if [ "$ASSUME_YES" = 0 ]; then
      [ -z "$name" ]  && { printf "  %s?%s Your name for git commits: " "$Y" "$X"; read -r name </dev/tty; }
      [ -z "$email" ] && { printf "  %s?%s Your email (same as GitHub): " "$Y" "$X"; read -r email </dev/tty; }
    fi
    [ -n "$name" ]  && git config --global user.name "$name"
    [ -n "$email" ] && git config --global user.email "$email"
  fi
  [ -n "$name" ] && [ -n "$email" ] && ok "git identity: $name <$email>" || warn "git identity incomplete"

  # SSH key
  if [ -f "$HOME/.ssh/id_ed25519" ]; then ok "SSH key exists (~/.ssh/id_ed25519)"
  elif [ "$CHECK_ONLY" = 1 ]; then err "no SSH key (~/.ssh/id_ed25519)"
  else
    info "Generating an ed25519 SSH key (press Enter for defaults)…"
    ssh-keygen -t ed25519 -C "${email:-vibe@workbench}" -f "$HOME/.ssh/id_ed25519" -N "" </dev/tty
    eval "$(ssh-agent -s)" >/dev/null 2>&1; ssh-add "$HOME/.ssh/id_ed25519" >/dev/null 2>&1
    ok "SSH key generated"
    if have gh; then
      printf "\n  %sEasiest:%s run  gh auth login  — it signs you into GitHub and uploads this key for you.\n" "$B" "$X"
    fi
    printf "\n  %sOr add it manually at GitHub → Settings → SSH and GPG keys → New SSH key:%s\n\n" "$B" "$X"
    sed 's/^/      /' "$HOME/.ssh/id_ed25519.pub"
    printf "\n  Then verify with:  ssh -T git@github.com\n"
  fi
}

# ===========================================================================
# run
# ===========================================================================
ensure_homebrew
install_git
install_gh
install_node_pnpm
install_docker
install_vscode_and_extensions
write_vscode_settings
install_direnv
setup_git_identity
if [ "$WITH_OLLAMA" = 1 ]; then
  info "Ollama (optional — used later in AI Infrastructure Basics)"
  if have ollama; then ok "ollama present"
  elif [ "$CHECK_ONLY" = 1 ]; then err "ollama missing"
  elif [ "$OS" = "mac" ] && have brew; then brew install ollama
  else curl -fsSL https://ollama.com/install.sh | sh; fi
fi
if [ "$WITH_SECURITY" = 1 ]; then
  # gitleaks — a secrets scanner (hygiene, NOT SAST). Powers the secret scan in
  # workflows/security-check.md and pre-commit.md. Optional: those workflows fall back to git-grep without it.
  info "gitleaks (optional — secret scanning for security-check / pre-commit)"
  if have gitleaks; then ok "gitleaks present"
  elif [ "$CHECK_ONLY" = 1 ]; then warn "gitleaks missing (optional)"
  elif [ "$OS" = "mac" ] && have brew; then brew install gitleaks
  else
    # Linux/WSL: fetch the latest release binary into /usr/local/bin
    gver=$(curl -fsSL https://api.github.com/repos/gitleaks/gitleaks/releases/latest | grep -oE '"tag_name": *"v[0-9.]+"' | grep -oE '[0-9.]+' | head -1)
    case "$(uname -m)" in x86_64) ga=x64 ;; aarch64|arm64) ga=arm64 ;; *) ga="" ;; esac
    if [ -n "$gver" ] && [ -n "$ga" ]; then
      curl -fsSL "https://github.com/gitleaks/gitleaks/releases/download/v${gver}/gitleaks_${gver}_linux_${ga}.tar.gz" | tar -xz -C /tmp gitleaks 2>/dev/null \
        && sudo mv /tmp/gitleaks /usr/local/bin/ && ok "gitleaks installed (v$gver)" || warn "couldn't fetch gitleaks — install manually from github.com/gitleaks/gitleaks"
    else warn "couldn't determine gitleaks version/arch — install manually"; fi
  fi
fi

# ---------------------------------------------------------------------------
# doctor — final verification
# ---------------------------------------------------------------------------
printf "\n%sWorkbench check%s\n" "$B" "$X"
check() { if have "$1"; then ok "$2: $($1 $3 2>&1 | head -1)"; else err "$2: missing"; FAILED=1; fi; }
FAILED=0
check git "git" --version
have gh && ok "gh: $(gh --version 2>/dev/null | head -1)" || warn "gh: missing (optional; git+SSH works without it)"
check node "node" --version
check pnpm "pnpm" --version
check docker "docker" --version
have code && ok "vscode: $(code --version 2>/dev/null | head -1)" || { [ "$IS_WSL" = 1 ] && warn "vscode: install on Windows + WSL ext" || { err "vscode: missing"; FAILED=1; }; }
have direnv && ok "direnv: present" || warn "direnv: missing (optional but recommended)"
have gitleaks && ok "gitleaks: present (secret scanning)" || warn "gitleaks: none (optional — run with --with-security)"
[ -f "$HOME/.ssh/id_ed25519" ] && ok "ssh key: present" || warn "ssh key: none (run without --skip-git-identity)"

printf "\n"
if [ "$FAILED" = 0 ]; then
  printf "%s✓ Workbench ready.%s Next: Foundations → Debugging in the AI Age, or start the build journey:\n" "$G" "$X"
  printf "   recipes/00-ship-a-game.md\n"
else
  printf "%s! Some tools are missing.%s Re-run after opening a new terminal, or install the flagged ones by hand.\n" "$Y" "$X"
  printf "   Open a fresh terminal first — nvm/pnpm/docker-group changes only apply to new shells.\n"
fi
[ "$IS_WSL" = 1 ] && printf "   WSL note: if you enabled systemd or mirrored networking, run 'wsl --shutdown' from Windows once.\n"
exit "$FAILED"
