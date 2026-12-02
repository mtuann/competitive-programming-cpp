#!/usr/bin/env python3
"""Build data/vnoj-index.json: VNOJ problem codes linked from VNOI Wiki articles.

oj.vnoi.info sits behind a bot check, so we take problem codes from the public VNOI Wiki
repository (https://github.com/VNOI-Admin/vnoi_wiki), where each algorithm article lists
practice problems. Reviewers use the index to pick classroom problems for a topic page.

Usage:
    python3 scripts/build_vnoj_index.py                    # shallow-clones the wiki to a temp dir
    python3 scripts/build_vnoj_index.py --wiki path/to/vnoi_wiki
"""

from __future__ import annotations

import argparse
import json
import re
import subprocess
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "data" / "vnoj-index.json"
WIKI_URL = "https://github.com/VNOI-Admin/vnoi_wiki"
LINK_RE = re.compile(r"\[([^\]]*)\]\((https?://oj\.vnoi\.info/problem/([A-Za-z0-9_]+))[^)]*\)")


def build(wiki: Path) -> list[dict]:
    found: dict[str, dict] = {}
    for path in sorted(wiki.rglob("*.md")):
        text = path.read_text(encoding="utf-8", errors="replace")
        m = re.search(r"^#\s+(.+)$", text, re.M)
        title = m.group(1).strip() if m else path.stem
        for mm in LINK_RE.finditer(text):
            code = mm.group(3).lower()
            name = mm.group(1).strip()
            entry = found.setdefault(code, {"names": set(), "articles": set()})
            if name and name.lower() != code:
                entry["names"].add(name)
            entry["articles"].add((path.relative_to(wiki).as_posix(), title))
    return [
        {
            "code": code,
            "url": f"https://oj.vnoi.info/problem/{code}",
            "names": sorted(e["names"]),
            "articles": [{"path": p, "title": t} for p, t in sorted(e["articles"])],
        }
        for code, e in sorted(found.items())
    ]


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--wiki", type=Path, help="existing checkout of the VNOI wiki")
    args = ap.parse_args()
    with tempfile.TemporaryDirectory() as tmp:
        wiki = args.wiki
        if wiki is None:
            wiki = Path(tmp) / "vnoi_wiki"
            subprocess.run(["git", "clone", "-q", "--depth", "1", WIKI_URL, str(wiki)], check=True)
        rev = subprocess.run(["git", "-C", str(wiki), "rev-parse", "--short", "HEAD"], capture_output=True, text=True).stdout.strip()
        rows = build(wiki)
    OUT.write_text(
        json.dumps(
            {
                "source": WIKI_URL,
                "revision": rev,
                "note": "VNOJ problem codes linked from VNOI Wiki articles. Pick classroom problems per topic from here.",
                "problems": rows,
            },
            ensure_ascii=False,
            indent=1,
        )
        + "\n",
        encoding="utf-8",
    )
    print(f"{len(rows)} problems -> {OUT.relative_to(ROOT)}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
