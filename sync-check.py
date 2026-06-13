#!/usr/bin/env python3
"""Pre-release sync check for the vibe-companion.

The companion has three hand-maintained sources of truth (CLAUDE.md, ROUTING.md,
manifest.json) plus indexes that mirror the filesystem. They drift — the v1 "harvest
gap" markers proved it. Checks: manifest paths exist, md path references resolve,
counts match, manifest indexes mirror the filesystem both ways, no stale markers.

Two callers, same command:
  - the founder, before zipping a release
  - the companion itself, after editing one of its own files in a student's repo
    (CLAUDE.md rule 8 / workflows/self-correct.md) — to prove the edit didn't break
    the routing fabric

Usage:  python3 vibe-companion/sync-check.py    (checks the folder it lives in)
"""

import glob as globmod
import json
import os
import re
import sys

ROOT = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else
                       os.path.dirname(os.path.abspath(__file__)))
errors = []


def err(check, msg):
    errors.append(f"[{check}] {msg}")


def exists(token, base_dir=None):
    """A referenced path exists — relative to companion root, or to the citing file."""
    for base in filter(None, (ROOT, base_dir)):
        p = os.path.normpath(os.path.join(base, token))
        if "*" in token:
            if globmod.glob(p):
                return True
        elif token.endswith("/"):
            if os.path.isdir(p):
                return True
        elif os.path.exists(p):
            return True
    return False


# --- 1. manifest.json: every path-valued field points at a real file ---------
with open(os.path.join(ROOT, "manifest.json")) as f:
    manifest = json.load(f)

PATH_KEYS = {"load", "lesson", "pattern", "snippet", "recipe", "prompt", "script",
             "verify", "doc_template", "suggestions", "master_recipe", "index_file",
             "suggestions_file", "dir", "guide", "file", "path", "router",
             "local_change_log"}


def walk(node, ctx="manifest"):
    if isinstance(node, dict):
        for k, v in node.items():
            if k == "gap":
                err("manifest", f"stale 'gap' field at {ctx} — pattern shipped or not?")
            if k in PATH_KEYS:
                vals = v if isinstance(v, list) else [v]
                for val in vals:
                    if isinstance(val, str):
                        token = val.split()[0]  # "script.sh --check" → "script.sh"
                        if not exists(token):
                            err("manifest", f"{ctx}.{k}: missing path {token}")
            else:
                walk(v, f"{ctx}.{k}")
    elif isinstance(node, list):
        for i, v in enumerate(node):
            walk(v, f"{ctx}[{i}]")


walk(manifest)

# curated files are listed relative to their dir
idioms = manifest["index"]["reference"]["typescript_idioms"]
for c in idioms.get("curated", []):
    if not exists(c, os.path.join(ROOT, idioms["dir"])):
        err("manifest", f"typescript_idioms.curated: missing {c}")

# routing docs ids must be defined in the stack list
stack_ids = {s["id"] for s in manifest["stack"]}
for entry in manifest["routing"]:
    for d in entry.get("docs", []):
        if d not in stack_ids:
            err("manifest", f"routing '{entry['intent']}': docs id '{d}' not in stack[]")

# --- 2. markdown files: every companion-path reference resolves --------------
TOP = ("lessons/", "patterns/", "snippets/", "recipes/", "reference/", "workflows/",
       "scaffold/", "setup/", "docs-templates/", "CLAUDE.md", "ROUTING.md",
       "README.md", "INSTALL.md", "manifest.json", "stack.md", "out-of-scope.md",
       "CHANGES.local.md", "LICENSE")

scan = [os.path.join(ROOT, f) for f in os.listdir(ROOT) if f.endswith(".md")]
scan += globmod.glob(os.path.join(ROOT, "recipes", "*.md"))
scan += globmod.glob(os.path.join(ROOT, "workflows", "*.md"))
scan += [os.path.join(ROOT, "reference", "typescript-examples", "SUGGESTIONS.md"),
         os.path.join(ROOT, "patterns", "database", "data-modeling-suggestions.md")]

for md in scan:
    rel = os.path.relpath(md, ROOT)
    text = open(md).read()
    # path candidates appear in `backticks` and markdown (links)
    tokens = re.findall(r"`([^`\n]+)`", text) + re.findall(r"\]\(([^)\s]+)\)", text)
    for raw in tokens:
        t = raw.strip().lstrip("@").removeprefix("vibe-companion/").rstrip(".,;:§")
        if "://" in t or " " in t or "<" in t:  # URLs, prose, <placeholders>
            continue
        if "{" in t and "}" in t:  # brace expansion: a/{x,y}.ts → a/x.ts, a/y.ts
            pre, rest = t.split("{", 1)
            opts, post = rest.split("}", 1)
            candidates = [pre + o + post for o in opts.split(",")]
        else:
            candidates = [t]
        for cand in candidates:
            # only companion-rooted refs — ./ and ../ in workflow/recipe text point
            # at the STUDENT's repo (./drizzle, ../web/dist), which we can't check
            if cand.startswith(TOP):
                if not exists(cand, os.path.dirname(md)):
                    err("md-paths", f"{rel}: missing {cand}")

# --- 3. stale markers ---------------------------------------------------------
for dirpath, dirs, files in os.walk(ROOT):
    for fn in files:
        if fn.endswith(".md"):
            p = os.path.join(dirpath, fn)
            if "harvest gap" in open(p).read():
                err("stale", f"{os.path.relpath(p, ROOT)}: contains 'harvest gap'")

# --- 4. counts (only where the manifest claims one — lessons may live on Skool) -
claimed = manifest["index"].get("lessons", {}).get("count")
if claimed is not None:
    lesson_pages = [p for p in globmod.glob(os.path.join(ROOT, "lessons", "**", "*.md"),
                                            recursive=True)
                    if os.path.basename(p) not in ("INDEX.md", "README.md", "Overview.md")]
    if len(lesson_pages) != claimed:
        err("counts", f"lessons: manifest says {claimed}, found {len(lesson_pages)} pages")

claimed = (manifest["index"].get("reference", {})
           .get("typescript_examples", {}).get("count"))
if claimed is not None:
    ts_files = globmod.glob(os.path.join(ROOT, "reference", "typescript-examples",
                                         "**", "*.ts"), recursive=True)
    if len(ts_files) != claimed:
        err("counts", f"typescript-examples: manifest says {claimed}, found {len(ts_files)}")

# --- 5. bidirectional indexes (manifest ↔ filesystem) --------------------------
def bidir(check, on_disk, indexed):
    for f in sorted(set(on_disk) - set(indexed)):
        err(check, f"on disk but not in manifest: {f}")
    for f in sorted(set(indexed) - set(on_disk)):
        err(check, f"in manifest but not on disk: {f}")


bidir("workflows",
      [f"workflows/{f}" for f in os.listdir(os.path.join(ROOT, "workflows"))
       if f.endswith(".md") and f != "README.md"],
      [w["file"] for w in manifest["workflows"]["items"]])

snippet_files = []
for dirpath, dirs, files in os.walk(os.path.join(ROOT, "snippets")):
    snippet_files += [os.path.relpath(os.path.join(dirpath, f), ROOT)
                      for f in files if f.endswith((".ts", ".tsx"))]
bidir("snippets", snippet_files, [s["path"] for s in manifest["index"]["snippets"]])

bidir("recipes",
      [f"recipes/{f}" for f in os.listdir(os.path.join(ROOT, "recipes"))],
      [r["path"] for r in manifest["index"]["recipes"]])

bidir("doc-templates",
      [f"docs-templates/{f}" for f in os.listdir(os.path.join(ROOT, "docs-templates"))
       if f != "README.md"],
      [d["path"] for d in manifest["index"]["doc_templates"]])

pattern_dirs = []
for cat in os.listdir(os.path.join(ROOT, "patterns")):
    if cat == "deploy":  # indexed as one unit (patterns/deploy/)
        pattern_dirs.append("patterns/deploy/")
        continue
    for unit in os.listdir(os.path.join(ROOT, "patterns", cat)):
        if os.path.isdir(os.path.join(ROOT, "patterns", cat, unit)):
            pattern_dirs.append(f"patterns/{cat}/{unit}/")
bidir("patterns", pattern_dirs, [p["path"] for p in manifest["index"]["patterns"]])

# --- report -------------------------------------------------------------------
if errors:
    print(f"FAIL — {len(errors)} issue(s):\n")
    for e in errors:
        print(f"  ✗ {e}")
    sys.exit(1)
print(f"OK — manifest paths, md references, counts, and indexes are in sync ({ROOT})")
