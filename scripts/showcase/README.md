# Showcase asset scripts

These scripts re-render the static showcase images (README GIFs, OG image, city PNGs) from the running dev server. Each image bakes in the topic counts, so re-run the matching script after topics are added. Pages render the live components and do not need these images.

Requirements:
- the dev server at `http://localhost:4330/competitive-programming-cpp/`;
- Python with `playwright` and `Pillow`;
- optional: `PW_CHROMIUM=/path/to/chromium` to choose the browser binary.

**One command (recommended):** `scripts/showcase/regen_all.sh [all|og|galaxy|tiles|city|icon]` runs the scripts below in a temporary directory and copies the results into `docs-assets/showcase` (the README pictures; the site does not serve them) and `web/public` (the touch icon). Set `PYTHON` to a Python with playwright and Pillow (for example `PYTHON=~/miniconda3/envs/ml/bin/python`). Then check `git status docs-assets web/public`, look at the images, and commit them. Re-run it whenever topics, levels, areas or prerequisites change.

To run one script by hand, run it from a scratch directory with `python -I`; it writes into the current directory unless an output path is given.

| Script | Output | Copy to |
| --- | --- | --- |
| `galaxy_og.py [t_ms]` | `og2x.png` (2400×1260); downscale to 1200×630 | `docs-assets/showcase/galaxy/galaxy-og.png` |
| `galaxy_anim.py [t_ms] [frames]` | frames in `anim/` | used by `galaxy_mkgif.py` |
| `galaxy_mkgif.py <size> <step> <out>` | the galaxy GIF built from `anim/` | `docs-assets/showcase/galaxy/` |
| `area_tiles_gif.py <outdir> <dark\|light> [fps] [tile px] [grid px] [--grid-only]` | the grid GIF; without `--grid-only` also one GIF per area (not committed, no page uses them) | `docs-assets/showcase/area-tiles/` |
| `city_png.py` | `topic-city-{dark,light}.png` (1600 px wide) | `docs-assets/showcase/city/` |
| `touch_icon.py <favicon.svg> <out.png>` | the 180×180 `apple-touch-icon.png` (square corners) | `web/public/` |

The social preview of the site is `web/public/showcase/galaxy/galaxy-og.jpg`: make it again from `galaxy-og.png` (`sips -s format jpeg -s formatOptions 82`).

The favicon itself (`web/public/favicon.svg`) is a hand-written SVG; edit it directly, then re-run `regen_all.sh icon`.
