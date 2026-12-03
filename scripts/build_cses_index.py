#!/usr/bin/env python3
"""Build data/cses-index.json: every task of the CSES Problem Set with its repo topic, level and coverage.

Input (edited by hand):
- data/cses-tasks.json: CSES task id -> {name, section, topic[, gap]}, in the order of https://cses.fi/problemset/
  `topic` is the closest topic page (`<area>/<subtopic>`, i.e. web/src/content/docs/topics/<topic>.mdx), chosen
  from the statement on cses.fi. `gap` (optional) names the technique the task really needs when no page covers
  it yet; `topic` is then the nearest existing page.

Read from the repo (never edited here):
- topic pages: `level:` and `title:` front matter, and CSES links inside their `<ProblemList>` entries
- problem notes under web/src/content/docs/practice/ladders/: `- Original URL:` and `- Solution file:`
- data/external-problem-pools.json (the Problem Finder pools)

Status of a task, best first:
- solved      a problem note links to it (with a solution and its test kit under solutions/)
- listed      a topic page lists it in a ProblemList, or a Problem Finder pool has it
- mapped      only this index assigns it a topic
- unclassified  no topic in data/cses-tasks.json (should stay 0)

Output: data/cses-index.json, read by web/src/components/cses/CsesCoverage.astro (practice/cses page).

Usage:
    python3 scripts/build_cses_index.py           # validate and write data/cses-index.json
    python3 scripts/build_cses_index.py --check   # validate; fail if data/cses-index.json is out of date
"""

from __future__ import annotations

import argparse
import json
import re
import sys
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "data"
TASKS = DATA / "cses-tasks.json"
POOLS = DATA / "external-problem-pools.json"
OUT = DATA / "cses-index.json"
DOCS = ROOT / "web" / "src" / "content" / "docs"
TOPICS = DOCS / "topics"
NOTES = DOCS / "practice" / "ladders"
GITHUB_BLOB = "https://github.com/mtuann/competitive-programming-cpp/blob/main/"

SECTIONS = [
    "Introductory Problems",
    "Sorting and Searching",
    "Dynamic Programming",
    "Graph Algorithms",
    "Range Queries",
    "Tree Algorithms",
    "Mathematics",
    "String Algorithms",
    "Geometry",
    "Advanced Techniques",
    "Sliding Window Problems",
    "Interactive Problems",
    "Bitwise Operations",
    "Construction Problems",
    "Advanced Graph Problems",
    "Counting Problems",
    "Additional Problems I",
    "Additional Problems II",
]
STATUSES = ["solved", "listed", "mapped", "unclassified"]
TASK_URL_RE = re.compile(r"https?://cses\.fi/problemset/task/(\d+)/?")
PROBLEMLIST_URL_RE = re.compile(r"url:\s*['\"]https?://cses\.fi/problemset/task/(\d+)/?['\"]")


def front_matter(path: Path) -> dict[str, str]:
    text = path.read_text(encoding="utf-8")
    m = re.match(r"---\n(.*?)\n---\n", text, re.S)
    out: dict[str, str] = {}
    for line in (m.group(1) if m else "").splitlines():
        mm = re.match(r"^(title|level):\s*(.+)$", line)
        if mm:
            out[mm.group(1)] = mm.group(2).strip().strip("\"'")
    return out


def topic_pages() -> dict[str, dict]:
    """topic slug (`graphs/lca`) -> {title, level, cses ids listed in its ProblemLists}."""
    pages: dict[str, dict] = {}
    for path in sorted(TOPICS.rglob("*.mdx")):
        slug = path.relative_to(TOPICS).with_suffix("").as_posix()
        fm = front_matter(path)
        if "level" not in fm:
            continue  # area overview pages (topics/graphs.mdx) have no level
        listed = set(PROBLEMLIST_URL_RE.findall(path.read_text(encoding="utf-8")))
        pages[slug] = {"title": fm.get("title", slug), "level": int(fm["level"]), "listed": listed}
    return pages


def solved_notes() -> dict[str, dict]:
    """cses id -> {note route, solution path} from the problem notes' metadata."""
    out: dict[str, dict] = {}
    for path in sorted(NOTES.glob("*/*/*.mdx")):
        text = path.read_text(encoding="utf-8")
        head = text.split("\n## ", 1)[0]
        m = re.search(r"^- Original URL:.*?" + TASK_URL_RE.pattern, head, re.M)
        if not m:
            continue
        sol = re.search(r"^- Solution file:.*?\((\S+?)\)", head, re.M)
        solution = sol.group(1) if sol else ""
        if solution.startswith(GITHUB_BLOB):
            solution = solution[len(GITHUB_BLOB):]
        out[m.group(1)] = {
            "note": path.relative_to(DOCS).with_suffix("").as_posix(),
            "solution": solution if (ROOT / solution).is_file() else "",
        }
    return out


def pool_slugs() -> dict[str, list[str]]:
    out: dict[str, list[str]] = {}
    pools = json.loads(POOLS.read_text(encoding="utf-8")) if POOLS.exists() else {}
    for slug, rows in pools.items():
        for row in rows:
            m = TASK_URL_RE.fullmatch(str(row.get("url", "")).strip())
            if m and slug not in out.setdefault(m.group(1), []):
                out[m.group(1)].append(slug)
    return out


def build() -> tuple[dict, list[str]]:
    issues: list[str] = []
    data = json.loads(TASKS.read_text(encoding="utf-8"))
    tasks: dict[str, dict] = data.get("tasks", {})
    pages = topic_pages()
    notes = solved_notes()
    pools = pool_slugs()

    rows: list[dict] = []
    section_seen: list[str] = []
    for task_id, entry in tasks.items():
        label = f"data/cses-tasks.json task {task_id}"
        name, section = entry.get("name", ""), entry.get("section", "")
        if not re.fullmatch(r"\d+", task_id) or not name:
            issues.append(f"{label}: needs a numeric id and a name.")
        if section not in SECTIONS:
            issues.append(f"{label}: section {section!r} is not a CSES section.")
        elif not section_seen or section_seen[-1] != section:
            if section in section_seen:
                issues.append(f"{label}: tasks of {section!r} are not contiguous (keep the order of cses.fi/problemset).")
            section_seen.append(section)
        topic = entry.get("topic", "")
        if topic and topic not in pages:
            issues.append(f"{label}: topic {topic!r} is not a topic page with a `level:` (web/src/content/docs/topics/<topic>.mdx).")
        listed_on = sorted(f"topics/{slug}" for slug, page in pages.items() if task_id in page["listed"])
        note = notes.get(task_id, {})
        if note:
            status = "solved"
        elif listed_on or task_id in pools:
            status = "listed"
        elif topic:
            status = "mapped"
        else:
            status = "unclassified"
        row = {
            "id": int(task_id) if task_id.isdigit() else task_id,
            "name": name,
            "section": section,
            "url": f"https://cses.fi/problemset/task/{task_id}",
            "topic": topic,
            "topic_title": pages[topic]["title"] if topic in pages else "",
            "level": pages[topic]["level"] if topic in pages else None,
            "status": status,
        }
        if entry.get("gap"):
            row["gap"] = entry["gap"]
        if listed_on:
            row["listed_on"] = listed_on
        if task_id in pools:
            row["pools"] = pools[task_id]
        if note:
            row["note"] = note["note"]
            if note["solution"]:
                row["solution"] = note["solution"]
        rows.append(row)

    for task_id in notes:
        if task_id not in tasks:
            issues.append(f"{notes[task_id]['note']}: CSES task {task_id} is not in data/cses-tasks.json.")

    sections = []
    for section in SECTIONS:
        sec_rows = [r for r in rows if r["section"] == section]
        counts = Counter(r["status"] for r in sec_rows)
        sections.append({"name": section, "total": len(sec_rows), "counts": {s: counts.get(s, 0) for s in STATUSES}})
    totals = Counter(r["status"] for r in rows)
    index = {
        "source": data.get("source", "https://cses.fi/problemset/"),
        "retrieved": data.get("retrieved", ""),
        "note": "Generated by scripts/build_cses_index.py from data/cses-tasks.json, the topic pages and the problem notes. Do not edit by hand.",
        "statuses": STATUSES,
        "total": len(rows),
        "counts": {s: totals.get(s, 0) for s in STATUSES},
        "gaps": sum(1 for r in rows if r.get("gap")),
        "sections": sections,
        "tasks": rows,
    }
    return index, issues


def render(index: dict) -> str:
    return json.dumps(index, indent=1, ensure_ascii=False) + "\n"


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__.split("\n", 1)[0])
    parser.add_argument("--check", action="store_true", help="fail if data/cses-index.json is out of date")
    args = parser.parse_args()
    index, issues = build()
    if issues:
        print("CSES index validation failed:\n- " + "\n- ".join(issues), file=sys.stderr)
        return 1
    text = render(index)
    c = index["counts"]
    summary = f"{index['total']} tasks: " + ", ".join(f"{c[s]} {s}" for s in STATUSES) + f"; {index['gaps']} with a topic gap"
    if args.check:
        if not OUT.exists() or OUT.read_text(encoding="utf-8") != text:
            print("data/cses-index.json is out of date: run `python3 scripts/build_cses_index.py`.", file=sys.stderr)
            return 1
        print(f"data/cses-index.json is up to date ({summary}).")
        return 0
    OUT.write_text(text, encoding="utf-8")
    print(f"wrote data/cses-index.json ({summary})")
    return 0


if __name__ == "__main__":
    sys.exit(main())
