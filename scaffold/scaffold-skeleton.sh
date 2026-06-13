#!/usr/bin/env bash
#
# Vibe Engineering — Project skeleton scaffold (Stage 3)
# Stands up a BARE, runnable SaaS skeleton on the opinionated stack:
#   pnpm workspace monorepo · web/ (React+Vite+Tailwind+TS) · server/ (Hono+TS) · Postgres in Docker
# In production, Hono serves the built frontend — one deployable unit.
#
# This produces an EMPTY skeleton (a health-check route + a placeholder page). You add your
# resource by walking the build journey from Stage 3 (recipes/00-ship-a-game.md).
#
# Usage:
#   bash scaffold-skeleton.sh <project-name>        # create ./<project-name>
#   bash scaffold-skeleton.sh my-app --no-install   # scaffold files, skip pnpm install
#   bash scaffold-skeleton.sh my-app --force        # allow a non-empty target dir
#
# Frameworks (Hono, React, Tailwind, TypeScript, Drizzle later) are PROJECT dependencies — this
# script adds them into the project with pnpm. They are not machine-level tools. (Machine toolchain:
# ../setup/setup-workbench.sh)
#
# Version-sensitive steps (adjust if a generator changed): `pnpm create vite` template name, and the
# Tailwind v4 Vite-plugin wiring. Everything else is explicit, deterministic file writes.

set -uo pipefail

# --- args -------------------------------------------------------------------
PROJECT=""; NO_INSTALL=0; FORCE=0
for a in "$@"; do
  case "$a" in
    --no-install) NO_INSTALL=1 ;;
    --force)      FORCE=1 ;;
    -h|--help)    grep '^#' "$0" | sed 's/^# \{0,1\}//'; exit 0 ;;
    -*)           echo "Unknown option: $a"; exit 2 ;;
    *)            PROJECT="$a" ;;
  esac
done
[ -z "$PROJECT" ] && { echo "Usage: bash scaffold-skeleton.sh <project-name> [--no-install] [--force]"; exit 2; }

# --- output -----------------------------------------------------------------
if [ -t 1 ]; then B=$(printf '\033[1m'); G=$(printf '\033[32m'); Y=$(printf '\033[33m'); R=$(printf '\033[31m'); C=$(printf '\033[36m'); X=$(printf '\033[0m'); else B=""; G=""; Y=""; R=""; C=""; X=""; fi
info() { printf "%s==>%s %s\n" "$C" "$X" "$*"; }
ok()   { printf "  %s✓%s %s\n" "$G" "$X" "$*"; }
warn() { printf "  %s!%s %s\n" "$Y" "$X" "$*"; }
die()  { printf "  %s✗%s %s\n" "$R" "$X" "$*"; exit 1; }
have() { command -v "$1" >/dev/null 2>&1; }

# --- preflight --------------------------------------------------------------
have pnpm || die "pnpm not found. Run ../setup/setup-workbench.sh first (then open a fresh terminal)."
have node || die "node not found. Run ../setup/setup-workbench.sh first."
have git  || warn "git not found — skipping 'git init'."

if [ -e "$PROJECT" ] && [ -n "$(ls -A "$PROJECT" 2>/dev/null)" ] && [ "$FORCE" = 0 ]; then
  die "Target '$PROJECT' exists and is not empty. Use --force to scaffold into it anyway."
fi

printf "\n%sScaffolding%s %s  (pnpm workspace · web + server · Postgres)\n" "$B" "$X" "$PROJECT"
mkdir -p "$PROJECT"; cd "$PROJECT" || die "cannot enter $PROJECT"
ROOT="$(pwd)"

# ===========================================================================
# 1. root workspace files
# ===========================================================================
info "Root workspace files"

cat > pnpm-workspace.yaml <<'YAML'
packages:
  - web
  - server
YAML

cat > package.json <<JSON
{
  "name": "$PROJECT",
  "private": true,
  "type": "module",
  "scripts": {
    "dev": "pnpm -r --parallel run dev",
    "build": "pnpm -r run build",
    "typecheck": "pnpm -r run typecheck",
    "db:up": "docker compose up -d",
    "db:down": "docker compose down"
  }
}
JSON

cat > .gitignore <<'GI'
node_modules/
dist/
.env
*.log
.DS_Store
GI

cat > .env.example <<'ENV'
# Copy to .env (which is gitignored) and fill in.
DATABASE_URL=postgres://app:app@localhost:5432/app
SESSION_SECRET=change-me-to-a-long-random-string
PORT=3000
# Frontend talks to the API here. "/api" is proxied to the server in dev.
VITE_API_URL=/api
ENV

cat > docker-compose.yml <<'YML'
services:
  db:
    image: postgres:16
    restart: unless-stopped
    environment:
      POSTGRES_USER: app
      POSTGRES_PASSWORD: app
      POSTGRES_DB: app
    ports:
      - "5432:5432"
    volumes:
      - pgdata:/var/lib/postgresql/data
volumes:
  pgdata:
YML

cat > biome.json <<'BJ'
{
  "formatter": { "enabled": true, "indentStyle": "space", "indentWidth": 2 },
  "linter": { "enabled": true, "rules": { "recommended": true } }
}
BJ

mkdir -p docs
cat > docs/README.md <<'MD'
# docs

Living documentation for this app, generated from the real code as you build.
The Vibe companion fills these in at each build stage (see vibe-companion/CLAUDE.md rule 6):
README.md · architecture.md · data-model.md · auth.md · api.md · deployment.md · CHANGELOG.md
MD

mkdir -p assets
cat > assets/README.md <<'MD'
# assets — your asset inbox

Drop anything your app needs here, in any structure you like: images, SVGs/glyphs, fonts,
videos, audio, PDFs. **Nothing in this folder is served or bundled** — it's a staging area.

When you're ready, ask the companion to file these into the app:

> "Sort my assets into the project."

It runs the resource workflow (vibe-companion-games/recipes/manage-assets.md): mechanical moves go
to sensible defaults (images → web/public/img, fonts → web/public/fonts, video → web/public/video,
SVG icons → web/src/assets/icons), and the companion handles the judgment calls — which images are
component assets vs. static, and wiring the references in your code. Re-run anytime you add more.
MD

cat > README.md <<MD
# $PROJECT

A SaaS on the Vibe Engineering stack: React + Vite + Tailwind + TypeScript (web/), Hono + TypeScript
(server/), PostgreSQL + Drizzle, deployed as one unit.

## Run it locally

\`\`\`bash
cp .env.example .env      # then edit .env
pnpm install
pnpm db:up                # Postgres in Docker
pnpm dev                  # web on :5173, server on :3000
\`\`\`

Health check: http://localhost:5173/api/health (proxied to the server).

## Next

Walk the build journey from Stage 4: vibe-companion-games/recipes/00-ship-a-game.md
MD
ok "root files written"
[ "${FORCE:-0}" = 0 ] && have git && { git init -q 2>/dev/null && ok "git initialized"; }

# ===========================================================================
# 2. web/ — React + Vite + Tailwind + TypeScript (bare)
# ===========================================================================
info "web/ — Vite + React + TS (this calls the official generator)"
# create-vite: project name + template, non-interactive. Adjust template if the generator changed.
pnpm create vite@latest web --template react-ts >/dev/null 2>&1 || die "pnpm create vite failed (check the template name)"
ok "Vite React-TS app created"

# Overwrite the generated entry/config with a known-good, Tailwind-wired, API-proxied setup.
cat > web/vite.config.ts <<'TS'
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    // proxy API calls to the Hono server in dev
    proxy: { "/api": "http://localhost:3000" },
  },
});
TS

cat > web/src/index.css <<'CSS'
@import "tailwindcss";
CSS

cat > web/src/App.tsx <<'TSX'
export default function App() {
  return (
    <main className="min-h-screen flex items-center justify-center bg-slate-50 text-slate-900">
      <div className="text-center px-6">
        <h1 className="text-3xl font-bold">Your app skeleton is running.</h1>
        <p className="mt-2 text-slate-600">
          web: React + Vite + Tailwind + TS · api: <code>/api/health</code>
        </p>
        <p className="mt-1 text-slate-500">
          Next: build your resource — Stage 4 of the build journey.
        </p>
      </div>
    </main>
  );
}
TSX
# main.tsx from the template already imports ./index.css and renders <App/>. Drop the unused App.css.
rm -f web/src/App.css
ok "web/ wired (Tailwind v4 plugin + /api proxy + bare page)"

# ===========================================================================
# 3. server/ — Hono + TypeScript (bare)
# ===========================================================================
info "server/ — Hono + TS"
mkdir -p server/src

cat > server/package.json <<'JSON'
{
  "name": "server",
  "private": true,
  "type": "module",
  "scripts": {
    "dev": "tsx watch src/index.ts",
    "build": "tsc",
    "start": "NODE_ENV=production node dist/index.js",
    "typecheck": "tsc --noEmit"
  }
}
JSON

cat > server/tsconfig.json <<'JSON'
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "ESNext",
    "moduleResolution": "Bundler",
    "outDir": "dist",
    "rootDir": "src",
    "strict": true,
    "skipLibCheck": true,
    "esModuleInterop": true,
    "types": ["node"]
  },
  "include": ["src"]
}
JSON

cat > server/src/index.ts <<'TS'
import { serve } from "@hono/node-server";
import { serveStatic } from "@hono/node-server/serve-static";
import { Hono } from "hono";

const app = new Hono();

// Health check — the one route the bare skeleton ships with.
app.get("/api/health", (c) => c.json({ status: "ok" }));

// TODO (Stage 6): mount your resource routes here, e.g. app.route("/api/tasks", tasks)

// In production, serve the built frontend so the whole app is one deployable.
if (process.env.NODE_ENV === "production") {
  app.use("/*", serveStatic({ root: "../web/dist" }));
}

const port = Number(process.env.PORT ?? 3000);
serve({ fetch: app.fetch, port }, (info) => {
  console.log(`server listening on http://localhost:${info.port}`);
});
TS
ok "server/ written (health route + prod static serving)"

# ===========================================================================
# 4. dependencies (current versions via pnpm — no stale pins)
# ===========================================================================
if [ "$NO_INSTALL" = 1 ]; then
  warn "Skipping install (--no-install). Later run: pnpm install && pnpm --filter web add tailwindcss @tailwindcss/vite && pnpm --filter server add hono @hono/node-server"
else
  info "Installing dependencies (pnpm)…"
  pnpm install >/dev/null 2>&1 || warn "initial pnpm install had warnings"
  pnpm --filter web add tailwindcss @tailwindcss/vite >/dev/null 2>&1 && ok "web: tailwindcss + @tailwindcss/vite" || warn "couldn't add Tailwind to web"
  pnpm --filter server add hono @hono/node-server >/dev/null 2>&1 && ok "server: hono + @hono/node-server" || warn "couldn't add Hono to server"
  pnpm --filter server add -D typescript tsx "@types/node" >/dev/null 2>&1 && ok "server: typescript + tsx + @types/node" || warn "couldn't add server dev deps"
  pnpm install >/dev/null 2>&1 && ok "workspace installed" || warn "final pnpm install had warnings"
fi

# ===========================================================================
# done
# ===========================================================================
printf "\n%s✓ Skeleton ready at ./%s%s\n\n" "$G" "$PROJECT" "$X"
cat <<NEXT
  Next steps:
    cd $PROJECT
    cp .env.example .env
    pnpm db:up          # start Postgres in Docker
    pnpm dev            # web :5173  ·  server :3000  (try /api/health)

  Then build your resource — Stage 4 onward:
    vibe-companion-games/recipes/00-ship-a-game.md
NEXT
