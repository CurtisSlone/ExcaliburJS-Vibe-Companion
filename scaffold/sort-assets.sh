#!/usr/bin/env bash
#
# Vibe Engineering — Resource sorter
# Files raw assets from ./assets (the inbox) into the right place in the app, by type.
# This is the MECHANICAL half of the resource workflow. The judgment half — which images are
# component assets vs. static, and wiring references in code — is the companion's job
# (recipes/manage-assets.md). Run this first, then let the companion finish.
#
# Default destinations (relative to the project root):
#   raster images (png jpg jpeg webp gif avif)  -> web/public/img
#   svg                                          -> web/src/assets/icons
#   fonts (woff woff2 ttf otf eot)               -> web/public/fonts
#   video (mp4 webm mov m4v)                     -> web/public/video
#   audio (mp3 wav ogg m4a)                      -> web/public/audio
#   docs  (pdf)                                  -> web/public/files
#   anything else                                -> left in assets/, reported
#
# Usage:
#   bash sort-assets.sh                # DRY RUN from current dir — preview only, moves nothing
#   bash sort-assets.sh --apply        # actually move the files
#   bash sort-assets.sh <project-dir> --apply
#   bash sort-assets.sh --no-normalize # keep original filenames (default lowercases + dashes spaces)

set -uo pipefail

PROJECT="."; APPLY=0; NORMALIZE=1
for a in "$@"; do
  case "$a" in
    --apply)        APPLY=1 ;;
    --no-normalize) NORMALIZE=0 ;;
    -h|--help)      grep '^#' "$0" | sed 's/^# \{0,1\}//'; exit 0 ;;
    -*)             echo "Unknown option: $a"; exit 2 ;;
    *)              PROJECT="$a" ;;
  esac
done

if [ -t 1 ]; then B=$(printf '\033[1m'); G=$(printf '\033[32m'); Y=$(printf '\033[33m'); C=$(printf '\033[36m'); X=$(printf '\033[0m'); else B=""; G=""; Y=""; C=""; X=""; fi

cd "$PROJECT" 2>/dev/null || { echo "No such dir: $PROJECT"; exit 1; }
[ -d assets ] || { echo "No ./assets inbox here. Run from your project root (or pass its path)."; exit 1; }

dest_for() { # $1 = lowercase extension -> echo destination dir, or empty if unknown
  case "$1" in
    png|jpg|jpeg|webp|gif|avif) echo "web/public/img" ;;
    svg)                        echo "web/src/assets/icons" ;;
    woff|woff2|ttf|otf|eot)     echo "web/public/fonts" ;;
    mp4|webm|mov|m4v)           echo "web/public/video" ;;
    mp3|wav|ogg|m4a)            echo "web/public/audio" ;;
    pdf)                        echo "web/public/files" ;;
    *)                          echo "" ;;
  esac
}

normalize() { # $1 = filename -> web-safe name
  [ "$NORMALIZE" = 0 ] && { echo "$1"; return; }
  echo "$1" | tr '[:upper:]' '[:lower:]' | tr ' ' '-' | tr -s '-'
}

uniq_path() { # $1 = full dest path -> a non-colliding path (suffix -1, -2…)
  local p="$1"; [ ! -e "$p" ] && { echo "$p"; return; }
  local d b e n=1; d=$(dirname "$p"); b=$(basename "$p"); e="";
  case "$b" in *.*) e=".${b##*.}"; b="${b%.*}";; esac
  while [ -e "$d/$b-$n$e" ]; do n=$((n+1)); done
  echo "$d/$b-$n$e"
}

printf "\n%sResource sort%s  (%s)\n" "$B" "$X" "$([ "$APPLY" = 1 ] && echo "APPLY — moving files" || echo "dry run — preview only")"
moved=0; unknown=0
declare -A counts

while IFS= read -r f; do
  base=$(basename "$f")
  [ "$base" = "README.md" ] && continue
  ext=$(echo "${base##*.}" | tr '[:upper:]' '[:lower:]')
  dir=$(dest_for "$ext")
  if [ -z "$dir" ]; then
    printf "  %s?%s %s  →  (unknown type — left in assets/)\n" "$Y" "$X" "$f"
    unknown=$((unknown+1)); continue
  fi
  target="$dir/$(normalize "$base")"
  target=$(uniq_path "$target")
  printf "  %s→%s %s  →  %s\n" "$C" "$X" "$f" "$target"
  counts[$dir]=$(( ${counts[$dir]:-0} + 1 ))
  if [ "$APPLY" = 1 ]; then
    mkdir -p "$dir"
    mv "$f" "$target"
  fi
  moved=$((moved+1))
done < <(find assets -type f | sort)

printf "\n%sSummary%s\n" "$B" "$X"
for d in "${!counts[@]}"; do printf "  %s%s%s files → %s\n" "$G" "${counts[$d]}" "$X" "$d"; done
[ "$unknown" -gt 0 ] && printf "  %s%s%s unknown type(s) left in assets/ for you/the companion to place\n" "$Y" "$unknown" "$X"
printf "\n  %d file(s) %s.\n" "$moved" "$([ "$APPLY" = 1 ] && echo "moved" || echo "would move — re-run with --apply")"
cat <<NOTE

  Then ask the companion to finish the judgment half:
    - which images are component assets (web/src/assets) vs. static (web/public)
    - add @font-face for any fonts
    - wire the references into your components
  See vibe-companion/recipes/manage-assets.md
NOTE
