#!/usr/bin/env python3
"""Generate the "Learn" group and the Build Kit notebook groups of web/src/sidebar.json.

Everything else in sidebar.json (Start Here, Practice, the first links of Build Kit, About And Contribute) is
edited by hand. This script rewrites:

1. the "Learn" group: the "Learning Areas" link, then one collapsed group per area with

- the area overview (topics/<area>),
- the topic pages of Levels 0-3 in learning order,
- a collapsed "Further (Level 4)" group with the Level 4 pages.

Learning order is the order of the homepage algorithm map (web/src/components/overview/algorithm-map.ts,
`learningSort`): by level, then prerequisites first; among pages that could come next, the
web/src/lib/levels.json `learningOrder` list first, then the shorter prerequisite chain, then the route.
Areas follow levels.json `areaOrder` (new areas alphabetically after it). A new topic page therefore
lands in the right place as soon as it has `level` and `prerequisites`.

2. the "Cheatsheets" and "Workflows" groups inside "Build Kit", from the files in web/src/content/docs/notebook/:
`*-cheatsheet` pages are cheatsheets, other pages that are not `*-hot-sheet` are workflows (hot sheets are listed
on the Notebook page only). Order: web/src/lib/notebook-order.json, then alphabetically. The Notebook page
(components/buildkit/NotebookList.astro) uses the same rule.

Usage:
    python3 scripts/build_sidebar.py           # rewrite web/src/sidebar.json
    python3 scripts/build_sidebar.py --check   # exit 1 if sidebar.json is not up to date (CI)
"""

from __future__ import annotations

import argparse
import json
import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from lint_topics import DOCS, LEVELS_JSON, front_matter, load_topics, prerequisite_depths, route_of  # noqa: E402

ROOT = Path(__file__).resolve().parents[1]
SIDEBAR = ROOT / "web" / "src" / "sidebar.json"
LEARN = "Learn"
BUILD_KIT = "Build Kit"
NOTEBOOK_ORDER = ROOT / "web" / "src" / "lib" / "notebook-order.json"
NOTEBOOK_GROUPS = (("cheatsheet", "Cheatsheets"), ("workflow", "Workflows"))
FURTHER = "Further (Level 4)"
FURTHER_LEVEL = 4


def fm_value(fm: str, key: str) -> str | None:
    m = re.search(rf"^{key}:[ \t]*(.*?)[ \t]*$", fm, re.M)
    if not m:
        return None
    v = m.group(1)
    if len(v) >= 2 and v[0] == v[-1] and v[0] in "\"'":
        v = v[1:-1].replace('\\"', '"') if v[0] == '"' else v[1:-1].replace("''", "'")
    return v


def area_rank(area: str, order: list[str]) -> tuple[int, str]:
    return (order.index(area), "") if area in order else (len(order), area)


def learning_sort(pages: list[dict], order: list[str]) -> list[dict]:
    """Same rule as learningSort() in algorithm-map.ts."""
    ids = {p["route"] for p in pages}
    rank = {r: i for i, r in enumerate(order)}

    def key(p: dict) -> tuple:
        return (rank.get(p["route"], len(order)), p["depth"], p["route"])

    waiting = {p["route"]: len({q for q in p["prerequisites"] if q in ids and q != p["route"]}) for p in pages}
    ready = [p for p in pages if waiting[p["route"]] == 0]
    out: list[dict] = []
    while ready:
        ready.sort(key=key)
        nxt = ready.pop(0)
        out.append(nxt)
        for p in pages:
            if nxt["route"] in p["prerequisites"] and p["route"] in waiting:
                waiting[p["route"]] -= 1
                if waiting[p["route"]] == 0:
                    ready.append(p)
    rest = sorted((p for p in pages if p not in out), key=key)  # only on a cycle; lint_topics.py rejects those
    return out + rest


def learn_group() -> dict:
    levels = json.loads(LEVELS_JSON.read_text(encoding="utf-8"))
    area_order: list[str] = levels["areaOrder"]
    learning_order: list[str] = levels["learningOrder"]
    topics = load_topics()
    depth = prerequisite_depths(topics)

    pages: list[dict] = []
    for route, t in topics.items():
        fm = front_matter(t["path"].read_text(encoding="utf-8"))
        if fm_value(fm, "draft") == "true":
            continue
        pages.append(
            {
                "route": route,
                "area": route.split("/")[1],
                "title": fm_value(fm, "title") or route,
                "level": t["level"] if t["level"] is not None else 0,
                "prerequisites": [q.strip("/") for q in t["prerequisites"]],
                "depth": depth.get(route, 0),
            }
        )

    overviews = {}
    for path in sorted((DOCS / "topics").glob("*.md*")):
        overviews[route_of(path).split("/")[1]] = fm_value(front_matter(path.read_text(encoding="utf-8")), "title")

    items: list[dict] = [{"label": "Learning Areas", "slug": "topics"}]
    for area in sorted({p["area"] for p in pages}, key=lambda a: area_rank(a, area_order)):
        in_area = [p for p in pages if p["area"] == area]
        group: list[dict] = []
        if area in overviews:
            group.append({"label": "Overview", "slug": f"topics/{area}"})
        further: list[dict] = []
        for level in sorted({p["level"] for p in in_area}):
            links = [{"label": p["title"], "slug": p["route"]} for p in learning_sort([p for p in in_area if p["level"] == level], learning_order)]
            (further if level >= FURTHER_LEVEL else group).extend(links)
        if further:
            group.append({"label": FURTHER, "collapsed": True, "items": further})
        title = overviews.get(area) or area.replace("-", " ").title()
        items.append({"label": title, "collapsed": True, "items": group})
    return {"label": LEARN, "collapsed": False, "items": items}


def notebook_kind(name: str) -> str:
    if name.endswith("-cheatsheet"):
        return "cheatsheet"
    if name.endswith("-hot-sheet"):
        return "hot-sheet"
    return "workflow"


def notebook_groups() -> list[dict]:
    order = json.loads(NOTEBOOK_ORDER.read_text(encoding="utf-8"))
    pages: dict[str, list[tuple[str, str]]] = {}
    for path in sorted((DOCS / "notebook").glob("*.md*")):
        fm = front_matter(path.read_text(encoding="utf-8"))
        if fm_value(fm, "draft") == "true":
            continue
        pages.setdefault(notebook_kind(path.stem), []).append((path.stem, fm_value(fm, "title") or path.stem))
    groups = []
    for kind, label in NOTEBOOK_GROUPS:
        listed = order.get(kind, [])
        rank = lambda n: (listed.index(n) if n in listed else len(listed), n)  # noqa: E731
        items = [{"label": title, "slug": f"notebook/{name}"} for name, title in sorted(pages.get(kind, []), key=lambda p: rank(p[0]))]
        groups.append({"label": label, "collapsed": True, "items": items})
    return groups


def update_build_kit(sidebar: list) -> None:
    """Replace the generated notebook groups of the Build Kit group; its other (hand-edited) links stay."""
    group = next((g for g in sidebar if g.get("label") == BUILD_KIT), None)
    if group is None:
        return
    labels = {label for _, label in NOTEBOOK_GROUPS}
    kept = [item for item in group.get("items", []) if item.get("label") not in labels]
    group["items"] = kept + notebook_groups()


def render(sidebar: list) -> str:
    return json.dumps(sidebar, indent=1, ensure_ascii=False) + "\n"


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--check", action="store_true", help="fail if web/src/sidebar.json is out of date")
    args = ap.parse_args()

    current_text = SIDEBAR.read_text(encoding="utf-8")
    sidebar = json.loads(current_text)
    new_learn = learn_group()
    at = next((i for i, g in enumerate(sidebar) if g.get("label") == LEARN), None)
    if at is None:
        sidebar.insert(min(1, len(sidebar)), new_learn)
    else:
        sidebar[at] = new_learn
    update_build_kit(sidebar)
    text = render(sidebar)

    links = text.count('"slug"') + text.count('"link"')
    if args.check:
        if text != current_text:
            print("build_sidebar: web/src/sidebar.json is out of date; run python3 scripts/build_sidebar.py")
            return 1
        print(f"build_sidebar: OK ({links} sidebar links)")
        return 0
    SIDEBAR.write_text(text, encoding="utf-8")
    print(f"build_sidebar: wrote {SIDEBAR.relative_to(ROOT)} ({links} sidebar links)")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
