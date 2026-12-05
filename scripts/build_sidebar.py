#!/usr/bin/env python3
"""Generate the "Learn" group and the Build Kit notebook groups of web/src/sidebar.json.

Everything else in sidebar.json (Start Here, Practice, the first links of Build Kit, About And Contribute) is
edited by hand. This script rewrites:

1. the "Learn" group: the "Learning Areas" link, then one collapsed group per sidebar group with

- the area overview (topics/<area>) when the group is a route area,
- the topic pages of Levels 0-3 in learning order (or sub-groups, each in learning order),
- a collapsed "Further (Level 4)" group with the Level 4 pages (per sub-group; a group may turn this off with
  `further: false`, and then the Level 4 pages close their group or sub-group).

A topic page's sidebar group is its route area (topics/<area>/...) unless the web/src/lib/levels.json `sidebarGroups`
table lists it in another group or in a sub-group; URLs never change. Groups follow `sidebarGroups.order`, then the
remaining areas in `areaOrder`. The script fails when the table names a missing page, names a page twice, or leaves a
page of a regrouped area out of its sub-groups, or puts a page before its prerequisite inside one group (for example
a sub-group listed before the sub-group holding the prerequisite); lint_topics.py runs the same check. A new page of an area that the
table does not regroup needs no entry.

Learning order is the order of the homepage algorithm map (web/src/components/overview/algorithm-map.ts,
`learningSort`): by level, then prerequisites first; among pages that could come next, the
web/src/lib/levels.json `learningOrder` list first, then the shorter prerequisite chain, then the route.
A new topic page therefore lands in the right place as soon as it has `level` and `prerequisites`.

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


def sorted_links(pages: list[dict], learning_order: list[str], further: bool = True) -> list[dict]:
    """Links in learning order: by level, then learning_sort(); Level 4 pages go into a collapsed "Further" group."""
    out: list[dict] = []
    late: list[dict] = []
    for level in sorted({p["level"] for p in pages}):
        links = [{"label": p["title"], "slug": p["route"]} for p in learning_sort([p for p in pages if p["level"] == level], learning_order)]
        (late if further and level >= FURTHER_LEVEL else out).extend(links)
    if late:
        out.append({"label": FURTHER, "collapsed": True, "items": late})
    return out


def table_routes(spec: dict) -> list[str]:
    """Every route a group of the sidebarGroups table lists (its own routes and those of its sub-groups)."""
    return list(spec.get("routes", [])) + [r for sub in spec.get("subgroups", []) for r in sub.get("routes", [])]


def table_overviews(spec: dict) -> list[str]:
    return ([spec["overview"]] if spec.get("overview") else []) + [sub["overview"] for sub in spec.get("subgroups", []) if sub.get("overview")]


def check_table(table: dict, routes: set[str], overviews: dict[str, str]) -> list[str]:
    """Problems in the levels.json `sidebarGroups` table: unknown or repeated routes, groups without a label."""
    errors: list[str] = []
    groups: dict = table.get("groups", {})
    order: list[str] = table.get("order", [])
    seen: dict[str, str] = {}
    for gid in order:
        if gid not in groups and gid not in overviews and gid not in {r.split("/")[1] for r in routes}:
            errors.append(f"sidebarGroups.order: {gid!r} is neither a group of sidebarGroups.groups nor a route area")
    if len(set(order)) != len(order):
        errors.append("sidebarGroups.order lists a group twice")
    for gid, spec in groups.items():
        if gid not in order:
            errors.append(f"sidebarGroups.groups.{gid}: missing from sidebarGroups.order")
        if gid not in overviews and not spec.get("label"):
            errors.append(f"sidebarGroups.groups.{gid}: a group that is not a route area needs a label")
        for sub in spec.get("subgroups", []):
            if not sub.get("label"):
                errors.append(f"sidebarGroups.groups.{gid}: a sub-group has no label")
        for r in table_routes(spec):
            if r not in routes:
                errors.append(f"sidebarGroups.groups.{gid}: {r} is not a topic page")
            elif r in seen:
                errors.append(f"sidebarGroups: {r} is listed twice ({seen[r]} and {gid})")
            seen.setdefault(r, gid)
        for o in table_overviews(spec):
            area = o.split("/")[1] if o.count("/") == 1 else None
            if area not in overviews:
                errors.append(f"sidebarGroups.groups.{gid}: overview {o} is not an area overview (topics/<area>)")
            elif o in seen:
                errors.append(f"sidebarGroups: overview {o} is listed twice ({seen[o]} and {gid})")
            seen.setdefault(o, gid)
    return errors


def build_learn_items(pages: list[dict], overviews: dict[str, str], table: dict, area_order: list[str], learning_order: list[str]) -> tuple[list[dict], list[str]]:
    """The groups of "Learn" and the problems found.

    A page goes to the group of the levels.json `sidebarGroups` table that lists it, else to the group of its route
    area (`topics/<area>/...`). A group whose id is a route area is labeled with the area overview's title and starts
    with that overview; it takes the area's pages that no group lists. Groups follow `sidebarGroups.order`, then the
    remaining areas in `areaOrder`. In a group with sub-groups every page must be listed in a sub-group.
    """
    groups: dict = table.get("groups", {})
    by_route = {p["route"]: p for p in pages}
    errors = check_table(table, set(by_route), overviews)
    listed = {r: gid for gid, spec in groups.items() for r in table_routes(spec) if r in by_route}
    placed_overviews = {o for spec in groups.values() for o in table_overviews(spec)}

    order = list(table.get("order", []))
    for area in sorted({p["area"] for p in pages} | set(overviews), key=lambda a: area_rank(a, area_order)):
        if area not in order:
            order.append(area)

    items: list[dict] = []
    for gid in order:
        spec = groups.get(gid, {})
        is_area = gid in overviews or any(p["area"] == gid for p in pages)
        rest = [p for p in pages if is_area and p["area"] == gid and p["route"] not in listed]
        own = [by_route[r] for r in table_routes(spec) if r in by_route]
        if not rest and not own and not spec:
            if is_area and f"topics/{gid}" not in placed_overviews and gid in overviews:
                errors.append(f"area overview topics/{gid} has no sidebar group")
            continue
        group: list[dict] = []
        overview = spec.get("overview") or (f"topics/{gid}" if gid in overviews and f"topics/{gid}" not in placed_overviews else None)
        if overview:
            group.append({"label": "Overview", "slug": overview})
        further = spec.get("further", True)
        if spec.get("subgroups"):
            for sub in spec["subgroups"]:
                sub_items: list[dict] = []
                if sub.get("overview"):
                    sub_items.append({"label": "Overview", "slug": sub["overview"]})
                sub_items += sorted_links([by_route[r] for r in sub.get("routes", []) if r in by_route], learning_order, further)
                group.append({"label": sub["label"], "collapsed": sub.get("collapsed", True), "items": sub_items})
            for p in rest:
                errors.append(f"{p['route']}: not placed in a sub-group of the sidebar group {gid!r} (levels.json sidebarGroups)")
            group += sorted_links(rest, learning_order, further)
        else:
            group += sorted_links([by_route[r] for r in spec.get("routes", []) if r in by_route] + rest, learning_order, further)
        label = spec.get("label") or overviews.get(gid) or gid.replace("-", " ").title()
        items.append({"label": label, "collapsed": True, "items": group})

    # Every topic page and every area overview exactly once.
    def slugs(xs: list[dict]) -> list[str]:
        return [s for x in xs for s in (slugs(x["items"]) if "items" in x else [x["slug"]])]

    counts: dict[str, int] = {}
    for s in slugs(items):
        counts[s] = counts.get(s, 0) + 1
    for r in list(by_route) + [f"topics/{a}" for a in overviews]:
        if counts.get(r, 0) != 1:
            errors.append(f"{r}: placed {counts.get(r, 0)} times in the Learn group (must be exactly once)")
    # Inside one group, a prerequisite comes first (sub-groups are read in table order, so their order matters).
    for group in items:
        order = slugs(group["items"])
        at = {s: i for i, s in enumerate(order)}
        for s in order:
            for q in by_route[s]["prerequisites"] if s in by_route else []:
                if at.get(q, -1) > at[s]:
                    errors.append(f"{s}: its prerequisite {q} comes later in the sidebar group {group['label']!r} (reorder the sub-groups in levels.json sidebarGroups)")
    return items, errors


def load_pages() -> tuple[list[dict], dict[str, str]]:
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
    return pages, overviews


def learn_group() -> tuple[dict, list[str]]:
    levels = json.loads(LEVELS_JSON.read_text(encoding="utf-8"))
    pages, overviews = load_pages()
    items, errors = build_learn_items(pages, overviews, levels.get("sidebarGroups", {}), levels["areaOrder"], levels["learningOrder"])
    return {"label": LEARN, "collapsed": False, "items": [{"label": "Learning Areas", "slug": "topics"}] + items}, errors


def sidebar_errors() -> list[str]:
    """Problems of the sidebarGroups table (used by lint_topics.py)."""
    return learn_group()[1]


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
    new_learn, errors = learn_group()
    if errors:
        print(f"build_sidebar: {len(errors)} problem(s) in the Learn group (web/src/lib/levels.json sidebarGroups)")
        for e in errors:
            print(f"  {e}")
        return 1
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
