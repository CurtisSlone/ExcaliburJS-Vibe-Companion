# Project scaffold (Stage 3) + assets

Scripts that stand up an actual project on the opinionated stack. These add the **frameworks** (Hono, React,
Tailwind, TypeScript) as *project dependencies* — distinct from `../setup/setup-workbench.sh`, which installs
the machine **toolchain** (Node, pnpm, Docker).

## `scaffold-skeleton.sh` — the bare project

```bash
bash vibe-companion/scaffold/scaffold-skeleton.sh my-app
```

Produces a **pnpm workspace monorepo**, a *bare runnable skeleton* (no example resource — you build that by
walking the journey):

```
my-app/
├── pnpm-workspace.yaml
├── package.json          # dev / build / typecheck / db:up
├── docker-compose.yml    # local Postgres
├── biome.json · .env.example · .gitignore
├── web/                  # React + Vite + Tailwind v4 + TS  (/api proxied to server in dev)
├── server/               # Hono + TS — /api/health; serves web/dist in prod (one deployable)
├── docs/                 # living docs the companion fills in
└── assets/            # ← your asset inbox (see below)
```

Run it: `cd my-app && cp .env.example .env && pnpm db:up && pnpm dev` → web on `:5173`, API on `:3000`.

Flags: `--no-install` (write files, skip pnpm install), `--force` (scaffold into a non-empty dir).

## `assets/` — the asset inbox

Every scaffold includes a `assets/` folder. The student dumps raw assets there in any structure — images,
SVGs/glyphs, fonts, video, audio, PDFs. Nothing in it is served or bundled; it's a staging area.

## `sort-assets.sh` — file assets into the app

The mechanical half of the resource workflow:

```bash
bash vibe-companion/scaffold/sort-assets.sh            # dry run (preview)
bash vibe-companion/scaffold/sort-assets.sh --apply    # move by type
```

It sorts by file type into sensible defaults (images → `web/public/img`, fonts → `web/public/fonts`, video →
`web/public/video`, SVG → `web/src/assets/icons`), normalizes filenames to web-safe, never overwrites, and
leaves unknown types in place. The **judgment** half — static vs. component asset, `@font-face` wiring,
reference updates — is the companion's job: see [`../recipes/manage-assets.md`](../recipes/manage-assets.md).

## Version-sensitive notes

`scaffold-skeleton.sh` calls `pnpm create vite@latest` and wires **Tailwind v4** (the `@tailwindcss/vite`
plugin). If a generator's flags or Tailwind's setup change, those two spots are where to adjust — everything
else is explicit, deterministic file writes. Test once on a throwaway dir after any stack bump.
