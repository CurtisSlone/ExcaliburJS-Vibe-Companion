# Recipe — Manage assets (the asset inbox → the app)

The scaffold gives every project a `assets/` inbox: a staging folder where the student dumps raw assets
(images, SVGs/glyphs, fonts, video, audio, PDFs) in any structure. Nothing there is served or bundled. This
recipe files those assets into the right place in the app — the **mechanical** part with a script, the
**judgment** part with you (the companion).

> Triggered by: *"sort my assets"*, *"file my assets"*, *"I added images to assets"*, *"move my assets
> into the project."*

## Step 1 — Mechanical sort (the script)

Preview, then apply:

```bash
bash vibe-companion/scaffold/sort-assets.sh            # dry run — moves nothing
bash vibe-companion/scaffold/sort-assets.sh --apply    # moves by type
```

Defaults (web-safe filenames, lowercased, spaces → dashes):

| Type | Destination |
|---|---|
| raster images (png jpg jpeg webp gif avif) | `web/public/img/` |
| svg | `web/src/assets/icons/` |
| fonts (woff woff2 ttf otf eot) | `web/public/fonts/` |
| video (mp4 webm mov m4v) | `web/public/video/` |
| audio (mp3 wav ogg m4a) | `web/public/audio/` |
| pdf | `web/public/files/` |
| unknown | left in `assets/`, reported |

## Step 2 — Judgment (you, the companion)

The script picks safe defaults. Now apply judgment the script can't:

1. **Static vs. component asset.** Files in `web/public/` are served as-is and referenced by URL
   (`<img src="/img/hero.png">`) — right for large media, favicons, OG images, anything not transformed.
   An image that a component imports and Vite should fingerprint/optimize belongs in `web/src/assets/` and is
   imported (`import hero from "./assets/hero.png"`). Move the ones that are clearly component assets, and
   say why.
2. **Fonts need wiring.** For each font moved to `web/public/fonts/`, add an `@font-face` rule (in
   `web/src/index.css`) and reference the family. Confirm the format matches the file (`woff2`, etc.).
3. **SVGs: icon vs. image.** An SVG used inline as an icon is often better as a React component; a decorative
   SVG can stay a static asset. Decide per file; don't blanket-convert.
4. **Place the unknowns.** Anything left in `assets/` — ask the student what it's for, then file it.
5. **Wire the references.** Update the components that should use these assets, using the real paths. Don't
   leave assets filed but unreferenced unless the student is staging them for later.

## Step 3 — Verify

- `assets/` contains only things genuinely still unplaced (ideally just its `README.md`).
- The app still runs (`pnpm dev`); no broken `src`/`import` paths.
- Fonts render; images load; nothing 404s in the browser console.

## Re-running

The inbox is reusable. Whenever the student drops new assets in `assets/`, run Step 1 again, then
Step 2 only for the new files. Safe to repeat — the sorter never overwrites (it suffixes `-1`, `-2`).

> On-brand note: the sort is mechanical, so it's a script (no AI needed). The *placement and wiring* are
> judgment-shaped, so that's where you, the companion, add value. Matches the school's "no AI unless the
> decision is genuinely judgment-shaped."
