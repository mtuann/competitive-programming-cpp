#!/usr/bin/env bash
# Re-render every showcase image after topics, levels or prerequisites change, and copy the results into
# docs-assets/showcase (the README pictures) and web/public (the touch icon). Needs the dev server at http://localhost:4330/competitive-programming-cpp/ and a Python with
# playwright + Pillow (set PYTHON, e.g. PYTHON=~/miniconda3/envs/ml/bin/python; optional PW_CHROMIUM).
# Usage: scripts/showcase/regen_all.sh [all|og|galaxy|tiles|city|icon]
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
HERE="$ROOT/scripts/showcase"
PUB="$ROOT/web/public"
PIC="$ROOT/docs-assets/showcase"   # README pictures, not part of the site
PY="${PYTHON:-python3}"
WHAT="${1:-all}"
WORK="$(mktemp -d "${TMPDIR:-/tmp}/showcase.XXXXXX")"
cd "$WORK"   # scripts write into the current directory; -I keeps this directory off sys.path
echo "work dir: $WORK"

if [ "$WHAT" != icon ]; then
  curl -fsS -o /dev/null "http://localhost:4330/competitive-programming-cpp/" \
    || { echo "dev server at :4330 is not answering; start it first" >&2; exit 1; }
fi

run() { "$PY" -I "$HERE/$1" "${@:2}"; }

if [ "$WHAT" = all ] || [ "$WHAT" = og ]; then
  run galaxy_og.py
  "$PY" -I -c 'import sys; from PIL import Image; Image.open(sys.argv[1]).convert("RGB").resize((1200,630), Image.LANCZOS).save(sys.argv[2], optimize=True)' og2x.png "$PIC/galaxy/galaxy-og.png"
fi
if [ "$WHAT" = all ] || [ "$WHAT" = galaxy ]; then
  run galaxy_anim.py 2600 120
  run galaxy_mkgif.py 560 1 "$PIC/galaxy/galaxy.gif"
fi
if [ "$WHAT" = all ] || [ "$WHAT" = tiles ]; then
  run area_tiles_gif.py "$PIC/area-tiles" dark 10 200 960 --grid-only
  run area_tiles_gif.py "$PIC/area-tiles" light 10 200 960 --grid-only
fi
if [ "$WHAT" = all ] || [ "$WHAT" = city ]; then
  run city_png.py
  cp topic-city-dark.png topic-city-light.png "$PIC/city/"
fi
if [ "$WHAT" = all ] || [ "$WHAT" = icon ]; then
  run touch_icon.py "$PUB/favicon.svg" "$PUB/apple-touch-icon.png"
fi
echo "done; review with: git status docs-assets web/public"
