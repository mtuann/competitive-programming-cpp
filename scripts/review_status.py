#!/usr/bin/env python3
"""Report which English pages have been reviewed against the topic review standard.

A page counts as reviewed when its front matter has

    review:
      status: reviewed
      date: 2026-12-01

(see web/src/content/docs/docs/authoring/topic-review-standard.mdx). Pages without `review`
are not reviewed yet, so already-reviewed pages are never picked again.

Usage:
    python3 scripts/review_status.py                  # summary per area for topics/
    python3 scripts/review_status.py --next 5         # the next 5 pages to review (level, area, prerequisite order)
    python3 scripts/review_status.py --scope notebook # other sections: topics, practice, notebook, docs
    python3 scripts/review_status.py --list           # every page with its state
"""

from __future__ import annotations

import argparse
import json
import re
from collections import Counter, defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DOCS = ROOT / "web" / "src" / "content" / "docs"
# Same area order as the homepage map and the sidebar (web/src/lib/levels.json `areaOrder`).
AREA_ORDER = json.loads((ROOT / "web" / "src" / "lib" / "levels.json").read_text(encoding="utf-8"))["areaOrder"]


def front_matter(text: str) -> str:
    m = re.match(r"^---\r?\n(.*?)\r?\n---", text, re.S)
    return m.group(1) if m else ""


def review_state(fm: str) -> tuple[str, str]:
    m = re.search(r"^review:\s*\n((?:[ \t]+.*\n?)+)", fm, re.M)
    if not m:
        return "unreviewed", ""
    block = m.group(1)
    status = re.search(r"status:\s*([\w-]+)", block)
    date = re.search(r"date:\s*['\"]?([\d-]+)", block)
    return (status.group(1) if status else "unreviewed"), (date.group(1) if date else "")


def level_of(fm: str) -> int:
    m = re.search(r"^level:\s*(\d+)", fm, re.M)
    return int(m.group(1)) if m else 9


def pages(scope: str) -> list[dict]:
    base = DOCS / scope
    out = []
    for path in sorted(base.rglob("*.mdx")):
        rel = path.relative_to(DOCS).with_suffix("").as_posix()
        fm = front_matter(path.read_text(encoding="utf-8"))
        status, date = review_state(fm)
        parts = rel.split("/")
        area = parts[1] if len(parts) > 2 else (parts[1] if len(parts) == 2 and scope == "topics" else parts[0])
        if scope == "topics" and len(parts) == 2:
            continue  # area overview pages (topics/graphs.mdx) are reviewed with their area
        out.append({"route": rel, "status": status, "date": date, "level": level_of(fm), "area": area})
    return out


def prerequisite_depth() -> dict[str, int]:
    """Longest prerequisite chain per topic route, so a batch reviews a page after what it builds on."""
    try:
        from lint_topics import load_topics, prerequisite_depths
    except ImportError:
        return {}
    return prerequisite_depths(load_topics())


def area_rank(area: str) -> int:
    return AREA_ORDER.index(area) if area in AREA_ORDER else len(AREA_ORDER)


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--scope", default="topics", choices=["topics", "practice", "notebook", "docs"])
    ap.add_argument("--next", type=int, metavar="N", help="print the next N pages to review")
    ap.add_argument("--list", action="store_true", help="print every page with its state")
    args = ap.parse_args()

    rows = pages(args.scope)
    depth = prerequisite_depth() if args.scope == "topics" else {}
    rows.sort(key=lambda r: (r["level"], area_rank(r["area"]), depth.get(r["route"], 0), r["route"]))

    if args.next:
        todo = [r for r in rows if r["status"] != "reviewed"]
        for r in todo[: args.next]:
            print(f"{r['route']}  (level {r['level'] if r['level'] < 9 else '-'}, {r['status']})")
        return 0
    if args.list:
        for r in rows:
            mark = {"reviewed": "x", "in-review": "~"}.get(r["status"], " ")
            print(f"[{mark}] {r['route']}" + (f"  ({r['date']})" if r["date"] else ""))
        return 0

    per_area: dict[str, Counter] = defaultdict(Counter)
    for r in rows:
        per_area[r["area"]][r["status"]] += 1
    total = Counter(r["status"] for r in rows)
    print(f"Review status for {args.scope}/ ({len(rows)} pages)")
    for area in sorted(per_area, key=area_rank):
        c = per_area[area]
        n = sum(c.values())
        print(f"  {area:<16} {c['reviewed']:>3}/{n:<3} reviewed" + (f", {c['in-review']} in review" if c["in-review"] else ""))
    print(f"  {'total':<16} {total['reviewed']:>3}/{len(rows):<3} reviewed")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
