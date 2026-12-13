#!/usr/bin/env python3
"""Adding a topic: which steps of the checklist (docs/contributing "Adding A Topic") are still missing for one topic.

The checklist follows level4-reports/site-frame/review-b-maintainer.md (a), updated to the frame of 2026-12-13
(ladder pages, the Template Library and the area ladder index are generated; hot sheets render the topic's core with
<TopicCore>). Each step prints one status:

  ok        done
  MISSING   required and not done (exit status 1)
  todo      recommended, not done (does not fail)
  n/a       does not apply (for example the area has no cheatsheet yet)
  manual    no script can tell; check it by hand

Usage:
    python3 scripts/new_topic.py --check graphs/two-sat
    python3 scripts/new_topic.py --check topics/foundations/patterns/prefix-sums
    python3 scripts/new_topic.py --check web/src/content/docs/topics/dp/sos-dp.mdx
    python3 scripts/new_topic.py --check graphs/two-sat --json      # machine-readable
    python3 scripts/new_topic.py --check graphs/two-sat --only-missing
"""
from __future__ import annotations

import argparse
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DOCS = ROOT / "web/src/content/docs"
sys.path.insert(0, str(ROOT / "scripts"))
sys.path.insert(0, str(ROOT / "scripts/consistency"))
import areas as area_list  # noqa: E402
from translation_status import body_hash, split_front_matter, stored_hash  # noqa: E402

GITHUB = "https://github.com/mtuann/competitive-programming-cpp/blob/main/"


def fm_list(fm: str, key: str) -> list[str]:
    m = re.search(rf"(?m)^{key}:\s*\n((?:\s+-\s.*\n?)+)", fm)
    if m:
        return [x.strip().strip("\"'") for x in re.findall(r"(?m)^\s+-\s+(.*)$", m.group(1))]
    m = re.search(rf"(?m)^{key}:\s*\[(.*)\]\s*$", fm)
    return [x.strip().strip("\"'") for x in m.group(1).split(",") if x.strip()] if m else []


def fm_value(fm: str, key: str) -> str | None:
    m = re.search(rf"(?m)^{key}:\s*(.*)$", fm)
    return m.group(1).strip().strip("\"'") if m else None


def resolve_route(arg: str) -> str | None:
    """Any of graphs/two-sat, topics/graphs/two-sat, a file path -> topics/<...> route of an existing page."""
    a = arg.strip().rstrip("/")
    a = re.sub(r"\.mdx$", "", a)
    a = re.sub(r"^.*?web/src/content/docs/", "", a)
    a = re.sub(r"^vi/", "", a)
    if not a.startswith("topics/"):
        a = "topics/" + a
    if (DOCS / f"{a}.mdx").exists() or (DOCS / a / "index.mdx").exists():
        return a
    # area/leaf short form for a topic inside a group folder (foundations/prefix-sums)
    parts = a.split("/")
    if len(parts) == 3:
        hits = sorted((DOCS / "topics" / parts[1]).rglob(f"{parts[2]}.mdx"))
        if len(hits) == 1:
            return hits[0].relative_to(DOCS).with_suffix("").as_posix()
    return None


def page(route: str, lang: str) -> Path | None:
    base = DOCS / ("vi" if lang == "vi" else "")
    for c in (base / f"{route}.mdx", base / route / "index.mdx"):
        if c.exists():
            return c
    return None


def links_to(src: str, src_path: Path, target: Path) -> bool:
    """Does src (an MDX page at src_path) link the page `target` (relative, site-absolute or route form)?"""
    from posixpath import join, normpath
    rel = src_path.relative_to(DOCS).with_suffix("").as_posix()
    here = "/" + (rel[: -len("/index")] if rel.endswith("/index") else rel) + "/"
    t = target.relative_to(DOCS).with_suffix("").as_posix()
    t = t[: -len("/index")] if t.endswith("/index") else t
    for h in re.findall(r"\]\(([^)\s#]+)(?:#[^)]*)?\)", src):
        if h.startswith("http"):
            continue
        u = h.replace("/competitive-programming-cpp/", "/", 1) if h.startswith("/competitive-programming-cpp/") else h
        url = u if u.startswith("/") else normpath(join(here, u))
        if url.strip("/") == t:
            return True
    return False


class Report:
    def __init__(self):
        self.rows: list[dict] = []

    def add(self, step: str, what: str, status: str, detail: str = ""):
        self.rows.append({"step": step, "what": what, "status": status, "detail": detail})


def check(route: str) -> Report:
    r = Report()
    parts = route.split("/")
    area_folder, leaf = parts[1], parts[-1]
    short = f"{area_folder}/{leaf}"  # slug of ladders, notes, data files (topic path without group folders)
    full = "/".join(parts[1:])
    en, vi = page(route, "en"), page(route, "vi")

    # 1 topic page EN + VI
    r.add("1", "topic page EN + VI", "ok" if en and vi else "MISSING", "" if en and vi else f"vi/{route}.mdx missing" if en else "EN page missing")
    fm = split_front_matter(en.read_text(encoding="utf-8"))[0] if en else ""
    if en and vi:
        vsrc = vi.read_text(encoding="utf-8")
        vfm = split_front_matter(vsrc)[0]
        cur = body_hash(en.read_text(encoding="utf-8"))
        st = stored_hash(vfm)
        r.add("1", "VI sourceHash current (translation_status --hash)", "ok" if st == cur else "MISSING",
              "" if st == cur else f"stored {st}, EN body {cur}")
        diffs = [k for k in ("estimatedMinutes", "fullMinutes", "level", "pageType") if fm_value(fm, k) != fm_value(vfm, k)]
        if fm_list(fm, "templates") != fm_list(vfm, "templates"):
            diffs.append("templates")
        r.add("1", "VI front matter equals EN (minutes, level, pageType, templates)", "ok" if not diffs else "MISSING", ", ".join(diffs))
        m = re.search(r"(?m)^review:\s*\n(?:[ \t]+.*\n)*?[ \t]+status:\s*(\S+)", fm + "\n")
        status = m.group(1).strip("\"'") if m else ""
        r.add("1", "review.status reviewed (lint_topics checks structure then)", "ok" if "reviewed" in status else "todo", status)

    # 2 templates + tests
    tpls = fm_list(fm, "templates")
    if not tpls:
        r.add("2", "templates/<area>/<name>.cpp listed in front matter `templates`", "todo", "none listed (a topic without a template keeps its motivating solution in Code Core)")
    for t in tpls:
        p = ROOT / t
        r.add("2", f"template {t}", "ok" if p.exists() else "MISSING")
        tp = p.with_suffix(".test.cpp")
        r.add("2", f"template test {tp.relative_to(ROOT)}", "ok" if tp.exists() else "MISSING")
        if p.exists():
            r.add("2", f"`// Assumes:` header in {p.name}", "ok" if "Assumes:" in p.read_text(errors="replace")[:3000] else "MISSING")

    # 3 + 5 notes and solutions
    lad_dir = DOCS / "practice/ladders" / area_folder / leaf
    notes = sorted(lad_dir.glob("*.mdx")) if lad_dir.is_dir() else []
    vi_dir = DOCS / "vi/practice/ladders" / area_folder / leaf
    vnotes = {p.name for p in vi_dir.glob("*.mdx")} if vi_dir.is_dir() else set()
    r.add("5", f"solved notes practice/ladders/{short}/<note>.mdx (EN + VI)", "ok" if notes else "MISSING",
          f"{len(notes)} notes" + (f"; VI missing: {', '.join(sorted({p.name for p in notes} - vnotes))}" if {p.name for p in notes} - vnotes else ""))
    sol_dir = ROOT / "solutions" / area_folder / leaf
    missing_sol = [p.stem for p in notes if not (sol_dir / f"{p.stem}.cpp").exists()]
    r.add("3", f"solutions/{short}/<note>.cpp for every note", "ok" if notes and not missing_sol else ("n/a" if not notes else "MISSING"),
          ", ".join(missing_sol))
    kits = [p.stem for p in notes if (sol_dir / f"{p.stem}.brute.cpp").exists() and (sol_dir / f"{p.stem}.gen.cpp").exists()]
    r.add("3", "test kit (.brute/.gen/.check.cpp) for the motivating problem", "ok" if kits else "todo", ", ".join(kits))

    # 4 ladder page
    lad = [page(f"practice/ladders/{short}", lang) for lang in ("en", "vi")]
    r.add("4", f"ladder page practice/ladders/{short} EN + VI (generated: scripts/consistency/build_ladders.py)",
          "ok" if all(lad) else "MISSING")

    # 6 hot sheet
    hs = fm_value(fm, "hotSheet")
    hs_slug = (hs.strip("/").split("/")[-1] if hs else f"{leaf}-hot-sheet")
    hot = [DOCS / ("vi/" if lang == "vi" else "") / "notebook" / f"{hs_slug}.mdx" for lang in ("en", "vi")]
    r.add("6", f"hot sheet notebook/{hs_slug} EN + VI", "ok" if all(h.exists() for h in hot) else "MISSING")
    if hot[0].exists():
        hsrc = hot[0].read_text(encoding="utf-8")
        m = re.search(r"<TopicCore\b[^>]*\btopic\s*=\s*[\"']([^\"']+)[\"']", hsrc)
        ok = bool(m) and m.group(1).strip("/").removeprefix("topics/") == full
        r.add("6", "hot sheet Code Core renders <TopicCore topic=…> of this topic", "ok" if ok else "MISSING", m.group(1) if m else "no <TopicCore>")

    # 7 cheatsheet row + 11 area placement
    pl, _errs = area_list.placements()
    p = pl.get(route)
    if p is None:
        r.add("11", "placed in a Learn area (levels.json sidebarGroups / areas)", "MISSING", "no area places this route: list it in a sidebarGroups group")
    else:
        r.add("11", "placed in a Learn area (levels.json sidebarGroups / areas)", "ok", f"{p.area}{'/' + p.part if p.part else ''}, group {p.group}" + (f" / {p.subgroup}" if p.subgroup else ""))
        cs = DOCS / "notebook" / f"{p.cheatsheet}.mdx"
        if not cs.exists():
            r.add("7", f"row in the area cheatsheet {p.cheatsheet}", "n/a", "that cheatsheet does not exist yet")
        else:
            ok = all(links_to(c.read_text(encoding="utf-8"), c, page(route, lang) or DOCS / f"{route}.mdx")
                     for lang, c in (("en", cs), ("vi", DOCS / "vi/notebook" / f"{p.cheatsheet}.mdx")) if c.exists())
            r.add("7", f"row in the area cheatsheet {p.cheatsheet} (EN + VI)", "ok" if ok else "MISSING")
    lo = area_list.levels().get("learningOrder", [])
    r.add("11", "learningOrder entry (only when prerequisites leave a tie)", "ok" if route in lo else "manual")

    # 8, 9, 10 data
    res = json.loads((ROOT / "data/topic-resources.json").read_text(encoding="utf-8"))
    key = next((k for k in (full, short) if k in res), None)
    r.add("8", f"data/topic-resources.json entry ({short})", "ok" if key else "MISSING")
    pools = json.loads((ROOT / "data/external-problem-pools.json").read_text(encoding="utf-8"))
    r.add("9", "data/external-problem-pools.json entry (optional)", "ok" if (full in pools or short in pools) else "todo")
    cat = json.loads((ROOT / "data/topic-catalog.json").read_text(encoding="utf-8"))
    incat = any(k in cat for k in (full, short)) if isinstance(cat, dict) else any(short in json.dumps(x) for x in cat)
    r.add("10", "regenerated catalogs (python3 scripts/generate_problem_catalog.py)", "ok" if incat else "MISSING",
          "" if incat else "topic not in data/topic-catalog.json")

    # 12 sidebar + VI labels + notes index
    sb = (ROOT / "web/src/sidebar.json").read_text(encoding="utf-8")
    r.add("12", "web/src/sidebar.json lists it (python3 scripts/build_sidebar.py)", "ok" if f'"{route}"' in sb else "MISSING")
    if p is not None:
        cfg = (ROOT / "web/astro.config.mjs").read_text(encoding="utf-8")
        labels = [x for x in (p.subgroup,) if x]
        miss = [x for x in labels if not re.search(rf"^\s*'?{re.escape(x)}'?\s*:", cfg, re.M)]
        r.add("12", "sub-group label in SIDEBAR_VI (web/astro.config.mjs)", "ok" if not miss else "MISSING", ", ".join(miss))
        area = area_list.area_by_slug()[p.area]
        notes_idx = (DOCS / "practice/notes.mdx").read_text(encoding="utf-8")
        r.add("12", f'<NotesIndex area="{area["en"]}"> in practice/notes', "ok" if f'area="{area["en"]}"' in notes_idx else "MISSING")

    # 13 visualizer
    viz = ROOT / "web/src/components/viz" / leaf
    has_fig = (viz / "figures.ts").exists()
    r.add("13", f"figures web/src/components/viz/{leaf}/figures.ts + figures.test.ts", "ok" if has_fig and (viz / "figures.test.ts").exists() else "todo",
          "" if has_fig else "no figures folder under the topic leaf name (may use another folder name)")

    # 14 glossary
    r.add("14", "key terms in web/src/i18n/glossary.yml", "manual", "compare the topic's Key terms line with glossary.yml")

    # 15, 16, 17 hand lists (most are generated now)
    r.add("15", f"area overview topics/{area_folder} (topic list is <AreaTopics>; hand text 'How This Area Splits')", "manual")
    r.add("16", "area ladder index practice/ladders/<area> (generated)", "n/a")
    r.add("17", "Template Library (generated catalog)", "n/a")

    # 18 roadmap
    rm = DOCS / "docs/roadmap.mdx"
    r.add("18", "docs/roadmap: plan row marked shipped", "ok" if rm.exists() and route.split("/", 1)[1] in rm.read_text(encoding="utf-8") else "todo")

    # 19 neighbours
    inbound = []
    if en:
        for f in (DOCS / "topics").rglob("*.mdx"):
            if f != en and (f"topics/{full}" in f.read_text(encoding="utf-8").split("\n---", 1)[0] or links_to(f.read_text(encoding="utf-8"), f, en)):
                inbound.append(f.relative_to(DOCS / "topics").with_suffix("").as_posix())
    r.add("19", "linked from other topic pages (Connections, related, prerequisites)", "ok" if inbound else "MISSING",
          f"{len(inbound)} pages" if inbound else "no other topic links or lists it")
    bad = [q for q in fm_list(fm, "prerequisites") + fm_list(fm, "related") if not page(q, "en")]
    r.add("19", "prerequisites / related routes exist", "ok" if not bad else "MISSING", ", ".join(bad))

    # 20 indexes
    hits = [n for n in ("cses-tasks.json", "usaco-index.json") if f'"{short}"' in (ROOT / "data" / n).read_text(encoding="utf-8") or f'"{full}"' in (ROOT / "data" / n).read_text(encoding="utf-8")]
    r.add("20", "CSES / USACO / contest tags point here where they should", "manual", f"found in {', '.join(hits)}" if hits else "not referenced yet")

    # 21 decision tree, summaries, statements
    trees = (ROOT / "web/src/components/visual/decision-tree/trees.ts").read_text(encoding="utf-8")
    r.add("21", "decision-tree leaf (web/src/components/visual/decision-tree/trees.ts)", "ok" if f"'{full}'" in trees or f"'{short}'" in trees else "todo")
    if en:
        urls = re.findall(r"\burl:\s*'(https?://[^']+)'", en.read_text(encoding="utf-8"))
        sums = json.loads((ROOT / "data/problem-summaries.json").read_text(encoding="utf-8")).get("summaries", {})
        canon = {re.sub(r"/$", "", u) for u in urls}
        noted = {re.sub(r"/$", "", m) for n in notes for m in re.findall(r"Original URL:\s*\[?(https?://[^\]\s)]+)", n.read_text(encoding="utf-8"))}
        need = canon - noted
        missing = [u for u in sorted(need) if u not in sums]
        r.add("21", "problem summaries for ladder problems without a note (merge_summaries.py)", "ok" if not missing else "todo",
              f"{len(need) - len(missing)} of {len(need)}")
        idx = ROOT / "statements/index.json"
        if idx.exists():
            src = {re.sub(r"/$", "", e.get("source", "")) for e in json.loads(idx.read_text(encoding="utf-8"))}
            miss = [u for u in sorted(canon) if u not in src]
            r.add("21", "statements saved (statements/, prefetch_round.py)", "ok" if not miss else "todo", f"{len(canon) - len(miss)} of {len(canon)}")
    return r


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    ap.add_argument("--check", required=True, metavar="TOPIC", help="graphs/two-sat, topics/graphs/two-sat or the .mdx path")
    ap.add_argument("--json", action="store_true", help="print JSON instead of a table")
    ap.add_argument("--only-missing", action="store_true", help="hide ok / n/a rows")
    a = ap.parse_args()
    route = resolve_route(a.check)
    if route is None:
        print(f"no topic page for {a.check!r} (step 1: create web/src/content/docs/topics/<area>/<slug>.mdx and its vi/ twin)", file=sys.stderr)
        return 1
    rep = check(route)
    rows = [x for x in rep.rows if not a.only_missing or x["status"] not in ("ok", "n/a")]
    if a.json:
        print(json.dumps({"route": route, "steps": rows}, ensure_ascii=False, indent=1))
    else:
        print(f"{route}  (checklist: docs/contributing #adding-a-topic)")
        for x in rows:
            print(f"  {x['step']:>3}  {x['status']:8} {x['what']}" + (f"  [{x['detail']}]" if x["detail"] else ""))
        n = sum(x["status"] == "MISSING" for x in rep.rows)
        t = sum(x["status"] == "todo" for x in rep.rows)
        print(f"{n} missing, {t} recommended, {sum(x['status'] == 'manual' for x in rep.rows)} to check by hand")
    return 1 if any(x["status"] == "MISSING" for x in rep.rows) else 0


if __name__ == "__main__":
    sys.exit(main())
