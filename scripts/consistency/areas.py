#!/usr/bin/env python3
"""The Learn area list, read from web/src/lib/levels.json `areas` (the only place it is written).

Imported by check_notebook.py, scripts/new_topic.py and the other checks; run it alone to print the mapping and the
problems found (a topic in no area, an area whose sidebar group does not exist, a missing cheatsheet).

A topic belongs to the area whose `sidebarGroup` places it in the sidebar, using the rule of scripts/build_sidebar.py:
the sidebarGroups group that lists its route, else the group named after its folder (`topics/<folder>/...`). Inside an
area, a `part` whose `subgroups` contain the topic's sidebar sub-group gives the cheatsheet (Math: Number Theory,
Combinatorics); otherwise the area's own `cheatsheet`. A cheatsheet that does not exist yet is reported, not an error.

Usage:
    python3 scripts/consistency/areas.py            # table: area, cheatsheet (exists?), number of topics
    python3 scripts/consistency/areas.py --topics   # every topic route with its area and cheatsheet
"""
from __future__ import annotations

import argparse
import json
import sys
from dataclasses import dataclass
from functools import lru_cache
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
DOCS = ROOT / "web/src/content/docs"
LEVELS = ROOT / "web/src/lib/levels.json"


@dataclass(frozen=True)
class Placement:
    route: str  # topics/<folder>/.../<leaf>
    area: str  # area slug
    part: str | None  # part slug inside the area, if any
    cheatsheet: str  # notebook slug, e.g. graph-cheatsheet
    group: str  # sidebar group id
    subgroup: str | None  # sidebar sub-group label


@lru_cache(maxsize=1)
def levels() -> dict:
    return json.loads(LEVELS.read_text())


def areas() -> list[dict]:
    return list(levels().get("areas", []))


def area_by_slug() -> dict[str, dict]:
    return {a["slug"]: a for a in areas()}


def topic_routes() -> list[str]:
    """Every topic page route (EN): topics/<folder>/.../<leaf>, without area overviews topics/<area>.mdx."""
    root = DOCS / "topics"
    out = []
    for p in sorted(root.rglob("*.mdx")):
        if p.parent == root:
            continue
        rel = p.relative_to(DOCS).with_suffix("")
        if rel.name == "index":
            rel = rel.parent
        out.append(rel.as_posix())
    return out


def _group_tables() -> tuple[dict[str, str], dict[str, str]]:
    """route -> sidebar group id, route -> sub-group label, from levels.json sidebarGroups."""
    groups = levels().get("sidebarGroups", {}).get("groups", {})
    gid_of, sub_of = {}, {}
    for gid, spec in groups.items():
        for r in spec.get("routes", []):
            gid_of[r] = gid
        for sub in spec.get("subgroups", []):
            for r in sub.get("routes", []):
                gid_of[r] = gid
                sub_of[r] = sub.get("label")
    return gid_of, sub_of


def placements() -> tuple[dict[str, Placement], list[str]]:
    """Placement of every topic route, and the problems found (strings)."""
    gid_of, sub_of = _group_tables()
    by_group = {a["sidebarGroup"]: a for a in areas()}
    errors: list[str] = []
    order = levels().get("sidebarGroups", {}).get("order", [])
    for a in areas():
        if a["sidebarGroup"] not in order:
            errors.append(f"levels.json areas: {a['slug']}: sidebar group {a['sidebarGroup']!r} is not in sidebarGroups.order")
    for gid in order:
        if gid not in by_group:
            errors.append(f"levels.json sidebarGroups.order: group {gid!r} has no entry in `areas`")
    known = {f for a in areas() for f in a.get("folders", [])}
    for f in sorted({r.split("/")[1] for r in topic_routes()} - known):
        errors.append(f"topics/{f}/: folder is in no area's `folders` (levels.json areas)")
    out: dict[str, Placement] = {}
    for r in topic_routes():
        folder = r.split("/")[1]
        gid = gid_of.get(r, folder)
        a = by_group.get(gid)
        if a is None:
            errors.append(f"{r}: no area places it (sidebar group {gid!r}); list it in levels.json sidebarGroups")
            continue
        sub = sub_of.get(r)
        part = next((p for p in a.get("parts", []) if sub in p.get("subgroups", [])), None)
        out[r] = Placement(r, a["slug"], part["slug"] if part else None,
                           part["cheatsheet"] if part else a["cheatsheet"], gid, sub)
    return out, errors


def cheatsheet_topics() -> dict[str, list[str]]:
    """cheatsheet slug -> topic routes it must list (every cheatsheet named in `areas`, existing or not)."""
    res: dict[str, list[str]] = {}
    for a in areas():
        res.setdefault(a["cheatsheet"], [])
        for p in a.get("parts", []):
            res.setdefault(p["cheatsheet"], [])
    for r, pl in placements()[0].items():
        res[pl.cheatsheet].append(r)
    return res


def cheatsheet_exists(slug: str, lang: str = "en") -> bool:
    return (DOCS / ("vi/" if lang == "vi" else "") / "notebook" / f"{slug}.mdx").exists()


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    ap.add_argument("--topics", action="store_true", help="print every topic with its area and cheatsheet")
    a = ap.parse_args()
    pl, errors = placements()
    if a.topics:
        for r, p in sorted(pl.items()):
            print(f"{r}\t{p.area}{'/' + p.part if p.part else ''}\t{p.cheatsheet}")
    else:
        for slug, routes in cheatsheet_topics().items():
            mark = "" if cheatsheet_exists(slug) else "  (missing: coverage not checked)"
            print(f"{slug:32} {len(routes):3} topics{mark}")
    for e in errors:
        print("ERROR " + e, file=sys.stderr)
    return 1 if errors else 0


if __name__ == "__main__":
    sys.exit(main())
