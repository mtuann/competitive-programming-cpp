#!/usr/bin/env python3
"""Hub contract (topic-review-standard, "Site Frame", teacher 2026-12-13): hubs only route.

Hubs: Start Here (docs/start-here), Learning Areas (topics), the area overviews (topics/<area>), Practice (practice),
Notebook (notebook), Contests (contests/index), the paths index (practice/paths) and the paths (practice/paths/*),
EN + VI. Rules (`hubs/<rule>`):

  router-table    more than one router table on a hub (a table whose body rows mostly link to site pages). Paths own
                  their stage tables, so paths are exempt.
  practice-loop   the practice loop outside Start Here: the `start-here-practice-loop` diagram, or a heading such as
                  "The Practice Loop" / "Practice And Testing Workflow" / "Learn, Practice, Look Up" / "Vòng luyện tập".
                  Checked on every page of the site, not only hubs.
  contest-list    a hand-written list of contests: one line that names 3 or more different contests of the archive
                  (IOI, APIO, BOI, ..., by name or by a contests/<contest>/ link). Such lists go stale when an archive is
                  added; use the ContestArchive component or link the Contests hub. Every page except the contests
                  section, topics, ladders and notes (where a contest name is a problem source), the authoring docs and the
                  roadmap (a plan with history).
  hand-list       on a hub (not a path): a bullet list or table with links to 6 or more topic pages or 4 or more
                  problem notes; lists of a collection come from components.
  count           on a hub: a hand-written collection count ("400 tasks", "515 problems", "about 1,100 entries").
  no-component    a hub other than Start Here and the paths without any component (its child list must be generated).

Usage:
    python3 scripts/consistency/check_hubs.py              # -> findings/hubs.jsonl, counts per rule
    python3 scripts/consistency/check_hubs.py --stdout
    python3 scripts/consistency/check_hubs.py --out FILE
Exit status 1 when there is a finding (CI runs it with --stdout).
"""
from __future__ import annotations

import argparse
import json
import re
import sys
from collections import Counter
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from common import DOCS, FINDINGS, ROOT, strip_code, strip_front_matter, strip_imports_exports  # noqa: E402

DEFAULT_OUT = FINDINGS / "hubs.jsonl"
LINK = re.compile(r"(?<!!)\[(?:[^\[\]\n]|\[[^\[\]\n]*\])+\]\(([^)\s]+)\)")
LOOP_HEAD = re.compile(r"(?i)^#{2,4}\s+(the practice loop|practice and testing workflow|learn,? practice,? (and )?look up|"
                       r"learn -> practice -> retrieve|vòng luyện tập|quy trình luyện tập và kiểm thử|học,? luyện,? tra cứu)\s*$")
LOOP_DIAGRAM = re.compile(r"<Diagram\s+name=[\"']start-here-practice-loop[\"']")
COUNT = re.compile(r"(?i)\b(?:about |khoảng )?\d[\d,  ]{2,}\s+(tasks|problems|pages|entries|notes|bài|trang|ghi chú)\b")
CONTEST_NAME = re.compile(r"\b(IOI|APIO|BOI|CEOI|EGOI|EJOI|JOI|VOI(?: TST)?|VNOI Cup|(?:ICPC )?World Finals|"
                          r"ICPC Asia Pacific(?: Championship)?|ICPC APC|ICPC Vietnam)\b")
CONTEST_LINK = re.compile(r"\]\([^)\s]*\bcontests/([a-z][a-z-]*)/?(?:[#)][^)]*)?\)")
COMPONENT = re.compile(r"(?m)^\s*<[A-Z][A-Za-z]+[\s/>]")


def contest_key(name: str) -> str:
    """One name per contest, from a written name ('ICPC Asia Pacific Championship') or an archive slug ('icpc-apc')."""
    k = name.lower().replace("icpc ", "").replace("icpc-", "").replace("-", " ").strip()
    k = {"asia pacific championship": "apc", "asia pacific": "apc"}.get(k, k)
    return k.upper() if k not in ("world finals", "vietnam", "vnoi cup") else k.title()


def finding(rel, line, rule, msg, sev="review", sugg=""):
    return {"file": rel, "line": line, "check": f"hubs/{rule}", "severity": sev, "message": msg, "suggestion": sugg}


def hub_kind(base: str) -> str | None:
    """base = path relative to DOCS without vi/ and .mdx."""
    if base == "docs/start-here":
        return "start-here"
    if base in ("topics", "practice", "notebook", "contests/index", "practice/paths"):
        return "hub"
    if re.fullmatch(r"topics/[^/]+", base):
        return "hub"  # area overview
    if base.startswith("practice/paths/"):
        return "path"
    return None


def target_kind(href: str) -> str | None:
    if re.match(r"^[a-z]+:", href) or href.startswith("#"):
        return None
    p = href.split("#")[0].rstrip("/")
    parts = [x for x in p.split("/") if x not in ("", ".", "..", "vi", "competitive-programming-cpp")]
    if not parts:
        return None
    if "contests" in parts:
        i = parts.index("contests")
        if len(parts) > i + 1:
            return "contest"
    if "ladders" in parts:
        i = parts.index("ladders")
        if len(parts) - i - 1 >= 3:
            return "note"
    if "topics" in parts:
        i = parts.index("topics")
        if len(parts) - i - 1 >= 2:
            return "topic"
    return "page"


def blocks(lines: list[str]):
    """(first line index, kind, lines) of bullet lists and tables (consecutive lines)."""
    i, n = 0, len(lines)
    while i < n:
        ln = lines[i]
        if ln.lstrip().startswith("|"):
            j = i
            while j < n and lines[j].lstrip().startswith("|"):
                j += 1
            yield i, "table", lines[i:j]
            i = j
        elif re.match(r"^\s*([-*+]|\d+\.)\s", ln):
            j = i
            while j < n and (re.match(r"^\s*([-*+]|\d+\.)\s", lines[j]) or (lines[j].startswith("  ") and lines[j].strip())):
                j += 1
            yield i, "list", lines[i:j]
            i = j
        else:
            i += 1


def table_body(rows: list[str]) -> list[str]:
    return [r for k, r in enumerate(rows) if k >= 2 and not re.match(r"^\s*\|[\s:|-]+\|?\s*$", r)]


def check(path: Path):
    rel_docs = path.relative_to(DOCS).as_posix()
    base = rel_docs[3:] if rel_docs.startswith("vi/") else rel_docs
    base = base[:-4]
    kind = hub_kind(base)
    rel = path.relative_to(ROOT).as_posix()
    raw = path.read_text(encoding="utf-8")
    view = strip_imports_exports(strip_code(strip_front_matter(raw)))
    lines = view.split("\n")
    out = []
    no_contest_rule = base.startswith(("contests/", "docs/authoring/", "topics/", "practice/ladders/")) or base == "docs/roadmap"
    # practice loop: whole site, except Start Here
    if kind != "start-here" and not base.startswith("docs/authoring/"):
        for i, ln in enumerate(lines):
            if LOOP_DIAGRAM.search(ln):
                out.append(finding(rel, i + 1, "practice-loop", "the practice-loop diagram lives only on Start Here; link to it instead"))
            elif LOOP_HEAD.match(ln):
                out.append(finding(rel, i + 1, "practice-loop", f"practice-loop section {ln.strip()!r} outside Start Here; link to Start Here instead"))
    if not no_contest_rule:
        for i, ln in enumerate(lines):
            names = {contest_key(m.group(1)) for m in CONTEST_NAME.finditer(ln)}
            names |= {contest_key(m.group(1)) for m in CONTEST_LINK.finditer(ln)}
            if len(names) >= 3:
                out.append(finding(rel, i + 1, "contest-list", f"hand-written list of contests ({', '.join(sorted(names))}); "
                                   "render it with a component or link the Contests hub"))
    routers = []
    for i, bk, rows in blocks(lines):
        kinds = [target_kind(h) for r in rows for h in LINK.findall(r)]
        kinds = [k for k in kinds if k]
        if kind == "hub":
            nt, nn = sum(k == "topic" for k in kinds), sum(k == "note" for k in kinds)
            if nt >= 6 or nn >= 4:
                what = f"{nt} topic links" if nt >= 6 else f"{nn} note links"
                out.append(finding(rel, i + 1, "hand-list", f"hand-written {bk} with {what}; generate it with a component"))
        if bk == "table" and kind in ("hub", "start-here"):
            body = table_body(rows)
            linked = [r for r in body if any(target_kind(h) for h in LINK.findall(r))]
            if len(body) >= 2 and len(linked) * 10 >= len(body) * 6:
                routers.append(i)
    if len(routers) > 1:
        out.append(finding(rel, routers[1] + 1, "router-table", f"{len(routers)} router tables (at most 1; lines {', '.join(str(r + 1) for r in routers)})"))
    if kind in ("hub", "start-here"):
        for i, ln in enumerate(lines):
            m = COUNT.search(ln)
            if m and not ln.lstrip().startswith(("<", "import")):
                out.append(finding(rel, i + 1, "count", f"hand-written count {m.group(0)!r}; compute it in a component or drop it"))
    if kind == "hub" and not COMPONENT.search(view):
        out.append(finding(rel, 1, "no-component", "hub without a component: its child list must be generated"))
    return out


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    ap.add_argument("--stdout", action="store_true", help="print findings instead of writing --out")
    ap.add_argument("--out", default=str(DEFAULT_OUT))
    a = ap.parse_args()
    findings = []
    for f in sorted(DOCS.rglob("*.mdx")):
        findings += check(f)
    findings.sort(key=lambda x: (x["file"], x["line"], x["check"]))
    if a.stdout:
        for x in findings:
            print(json.dumps(x, ensure_ascii=False))
    else:
        Path(a.out).parent.mkdir(parents=True, exist_ok=True)
        Path(a.out).write_text("".join(json.dumps(x, ensure_ascii=False) + "\n" for x in findings))
    c = Counter(x["check"] for x in findings)
    for k, v in sorted(c.items()):
        print(f"  {k}: {v}", file=sys.stderr)
    print(f"{len(findings)} findings in {len({x['file'] for x in findings})} files", file=sys.stderr)
    return 1 if findings else 0


if __name__ == "__main__":
    sys.exit(main())
