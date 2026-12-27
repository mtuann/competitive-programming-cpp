#!/usr/bin/env python3
"""Check the curriculum front matter of topic pages (levels, prerequisites, related).

Rules (see web/src/lib/levels.json for the level definitions):

- every topic page under topics/<area>/... has a `level` that levels.json defines;
- `prerequisites` and `related` point to existing pages (routes like "topics/graphs/bfs-dfs");
- a prerequisite never has a higher level than the page that lists it;
- prerequisites form no cycle (the homepage map orders chips by prerequisite depth);
- a page does not list itself, and a route is not both a prerequisite and related;
- a translated twin (vi/topics/...) has the same level, prerequisites, related and pageType as its English page.
- every topic page linked in the bullets of "Before You Start" is a prerequisite of the page (direct or through other
  prerequisites), unless the bullet says it is optional ("optional", "only for", "needed only", "not needed");
- every topic page and area overview sits exactly once in the sidebar "Learn" group: the levels.json `sidebarGroups`
  table names no missing page and no page twice, a regrouped area lists all its pages, and inside one group every
  prerequisite comes before the page that needs it (scripts/build_sidebar.py).

Page structure (web/src/lib/page-structure.json, docs/authoring/topic-review-standard), for pages whose English
front matter has `review.status: reviewed` and a `pageType` (English page and its Vietnamese twin):

- front matter: level, difficulty, estimatedMinutes and fullMinutes (fullMinutes >= estimatedMinutes), templates
  (may be empty), a quoted review.date; the Vietnamese twin has `translation`;
- every H2 is a canonical heading of the page's language (exact, or "<heading>: <name>" where allowed); only the
  Going Deeper layer may add its own H2s;
- the H2s required by the pageType are present, nothing outside required + optional appears, and the order is the
  canonical order (core, then the Going Deeper divider, then deeper sections, then the tail);
- At A Glance has the bullet labels in the fixed order;
- the At A Glance Complexity line states memory as well as time (EN "memory", VI "bộ nhớ"): a warning, an error under
  `--strict` (except for the pages listed in MEMORY_PENDING, which stay warnings while they are being revised);
- the minutes of the reading-route line equal `estimatedMinutes` and `fullMinutes`;
- no empty heading: an H2 or H3 with nothing under it except a TeacherNote (hidden from students).

Reviewed pages without `pageType` were reviewed against the previous standard: they are listed as warnings until
they are converted (`--strict` turns the warnings into errors).

Usage:
    python3 scripts/lint_topics.py          # exit 1 and list problems if any rule fails
    python3 scripts/lint_topics.py --strict # also fail on legacy reviewed pages
"""

from __future__ import annotations

import json
import posixpath
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DOCS = ROOT / "web" / "src" / "content" / "docs"
LEVELS_JSON = ROOT / "web" / "src" / "lib" / "levels.json"
STRUCTURE_JSON = ROOT / "web" / "src" / "lib" / "page-structure.json"
LOCALES = ["vi"]

# The At A Glance Complexity line must mention memory (topic-review-standard, At A Glance). Word to look for per language.
MEMORY_WORD = {"en": "memory", "vi": "bộ nhớ"}
# Reviewed pages (English route) whose memory analysis is still being written: listed as warnings even under --strict.
MEMORY_PENDING: set[str] = set()

# "Before You Start" bullets with one of these words name a page that helps but is not a prerequisite.
OPTIONAL_START = re.compile(r"\boptional\b|\bonly for\b|\bneeded only\b|\bnot needed\b", re.I)
# (page, linked page) pairs that cannot be a prerequisite yet, with the reason.
START_PENDING = {
    # Big Integers sits in the last Math sub-group ("More"), after Transforms; a prerequisite must come first in the sidebar.
    ("topics/math/karatsuba-and-fast-multiplication", "topics/math/big-integer"),
}


def front_matter(text: str) -> str:
    m = re.match(r"^---\r?\n(.*?)\r?\n---", text, re.S)
    return m.group(1) if m else ""


def fm_list(fm: str, key: str) -> list[str]:
    """A YAML list of strings, block style (`key:\\n  - a`) or flow style (`key: [a, b]`)."""
    m = re.search(rf"^{key}:[ \t]*\[(.*?)\][ \t]*$", fm, re.M)
    if m:
        return [x.strip().strip("'\"") for x in m.group(1).split(",") if x.strip()]
    m = re.search(rf"^{key}:[ \t]*\r?\n((?:[ \t]+-.*(?:\r?\n|$))*)", fm, re.M)
    if not m:
        return []
    return [line.strip()[1:].strip().strip("'\"") for line in m.group(1).splitlines() if line.strip()]


def fm_level(fm: str) -> int | None:
    m = re.search(r"^level:\s*(\d+)\s*$", fm, re.M)
    return int(m.group(1)) if m else None


def fm_scalar(fm: str, key: str, indent: str = "") -> str | None:
    m = re.search(rf"^{indent}{key}:[ \t]*(.*?)[ \t]*$", fm, re.M)
    return m.group(1) if m else None


def review_status(fm: str) -> str | None:
    m = re.search(r"^review:[ \t]*\r?\n((?:[ \t]+.*(?:\r?\n|$))*)", fm, re.M)
    if not m:
        return None
    s = re.search(r"^[ \t]+status:[ \t]*(\S+)", m.group(1), re.M)
    return s.group(1).strip("'\"") if s else None


def body_of(text: str) -> str:
    m = re.match(r"^---\r?\n.*?\r?\n---\r?\n?", text, re.S)
    return text[m.end() :] if m else text


def strip_code(body: str) -> str:
    """Blank out fenced code blocks (keeps line count), so '## ' inside code is not a heading."""
    out, fence = [], None
    for line in body.split("\n"):
        m = re.match(r"^\s*(```+|~~~+)", line)
        if fence:
            out.append("")
            if m and m.group(1)[0] == fence[0] and len(m.group(1)) >= len(fence):
                fence = None
            continue
        if m:
            fence = m.group(1)
            out.append("")
            continue
        out.append(line)
    return "\n".join(out)


def headings(body: str) -> list[tuple[int, str, int]]:
    """(level, text, line index) of every ATX H2/H3 outside code."""
    res = []
    for i, line in enumerate(body.split("\n")):
        m = re.match(r"^(##|###)\s+(.+?)\s*#*\s*$", line)
        if m:
            res.append((len(m.group(1)), m.group(2).strip(), i))
    return res


def check_structure(rel: str, text: str, lang: str, page_type: str, structure: dict) -> list[str]:
    """Problems with the canonical H2 structure of one reviewed page (one language)."""
    errors: list[str] = []
    sections = structure["sections"]
    types = structure["pageTypes"]
    if page_type not in types:
        return [f"{rel}: unknown pageType `{page_type}` (one of {', '.join(types)})"]
    spec = types[page_type]
    allowed = set(spec["required"]) | set(spec.get("optional", []))
    order = {s["id"]: k for k, s in enumerate(sections)}
    by_id = {s["id"]: s for s in sections}

    def section_of(title: str) -> str | None:
        for sec in sections:
            name = sec[lang]
            if title == name or (sec.get("match") == "prefix" and title.startswith(name + ": ")):
                return sec["id"]
        return None

    raw = body_of(text)
    body = strip_code(raw)
    hs = headings(body)
    seen: list[str] = []
    layer = "core"
    for level, title, _ in hs:
        if level != 2:
            continue
        sid = section_of(title)
        if sid is None:
            if layer != "deeper":
                errors.append(f"{rel}: H2 \"{title}\" is not a canonical {lang.upper()} heading (own H2s are allowed only inside Going Deeper)")
            continue
        sec_layer = by_id[sid]["layer"]
        if sec_layer == "divider":
            layer = "deeper"
        elif sec_layer == "tail":
            layer = "tail"
        if sid not in allowed:
            errors.append(f"{rel}: H2 \"{title}\" does not belong to pageType `{page_type}`")
        if sid in seen:
            errors.append(f"{rel}: H2 \"{title}\" appears twice")
        elif seen and order[sid] < order[seen[-1]]:
            errors.append(f"{rel}: H2 \"{title}\" is out of order (it must come before \"{by_id[seen[-1]][lang]}\")")
        seen.append(sid)
    for sid in spec["required"]:
        if sid not in seen:
            errors.append(f"{rel}: missing required H2 \"{by_id[sid][lang]}\" (pageType `{page_type}`)")

    # Empty headings: nothing under an H2/H3 but a (hidden) TeacherNote. Code blocks count as content.
    lines = raw.split("\n")
    for k, (level, title, i) in enumerate(hs):
        end = len(lines)
        for level2, _, j in hs[k + 1 :]:
            if level2 <= level:
                end = j
                break
        chunk = "\n".join(lines[i + 1 : end])
        chunk = re.sub(r"<TeacherNote>.*?</TeacherNote>", "", chunk, flags=re.S)
        if not chunk.strip():
            errors.append(f"{rel}: heading \"{title}\" has no visible content (a TeacherNote alone is hidden from students)")

    # At A Glance bullets in the fixed order.
    glance = by_id["glance"][lang]
    start = next((i for lv, t, i in hs if lv == 2 and t == glance), None)
    if start is not None:
        end = next((i for lv, _, i in hs if lv == 2 and i > start), len(lines))
        labels = re.findall(r"^- \*\*(.+?):\*\*", "\n".join(lines[start:end]), re.M)
        want = structure["glanceBullets"][lang]
        if labels != want:
            errors.append(f"{rel}: At A Glance bullets must be exactly {want} in this order, found {labels}")
    return errors


def check_route_minutes(rel: str, text: str) -> str | None:
    """A problem message when the reading-route line and the time chip (front matter minutes) disagree, else None."""
    fm = front_matter(text)
    want = (fm_scalar(fm, "estimatedMinutes"), fm_scalar(fm, "fullMinutes"))
    m = re.search(r"^\*(?:Core route|Lộ trình cốt lõi) \((\d+)[^)]*\):\*.*?\*(?:Full route|Lộ trình đầy đủ) \((\d+)[^)]*\):\*", body_of(text), re.M | re.S)
    if m and m.groups() != want:
        return f"{rel}: the reading-route line says {m[1]} / {m[2]} minutes, the front matter {want[0]} / {want[1]}"
    return None


def check_glance_memory(rel: str, text: str, lang: str, structure: dict) -> str | None:
    """A problem message when the At A Glance Complexity bullet does not mention memory, else None."""
    sections = {s["id"]: s for s in structure["sections"]}
    glance = sections["glance"][lang]
    label = structure["glanceBullets"][lang][structure["glanceBullets"]["en"].index("Complexity")]
    lines = strip_code(body_of(text)).split("\n")
    start = next((i for i, line in enumerate(lines) if re.match(rf"^##\s+{re.escape(glance)}\s*$", line)), None)
    if start is None:
        return None
    end = next((i for i in range(start + 1, len(lines)) if lines[i].startswith("## ")), len(lines))
    for i in range(start + 1, end):
        if lines[i].startswith(f"- **{label}:**"):
            bullet = [lines[i]]
            for line in lines[i + 1 : end]:  # continuation lines of the same bullet
                if not line.strip() or line.startswith("- "):
                    break
                bullet.append(line)
            if MEMORY_WORD[lang] in " ".join(bullet).lower():
                return None
            return f"{rel}: At A Glance \"{label}\" must state memory as well as time (no \"{MEMORY_WORD[lang]}\")"
    return None


def lint_structure(root: Path = DOCS, structure_json: Path = STRUCTURE_JSON) -> tuple[list[str], list[str], list[tuple[str, str]]]:
    """(errors, warnings, memory problems as (English route, message)) for reviewed topic pages and their translations."""
    structure = json.loads(structure_json.read_text(encoding="utf-8"))
    errors: list[str] = []
    warnings: list[str] = []
    memory: list[tuple[str, str]] = []
    for path in sorted((root / "topics").rglob("*.md*")):
        route = route_of(path, root)
        if not is_topic_page(route):
            continue
        text = path.read_text(encoding="utf-8")
        fm = front_matter(text)
        if review_status(fm) != "reviewed":
            continue
        rel = path.relative_to(root).as_posix()
        page_type = fm_scalar(fm, "pageType")
        if not page_type:
            warnings.append(f"{rel}: reviewed against the previous standard (no `pageType`); convert it to the two-layer standard")
            continue
        for key in ("level", "difficulty", "estimatedMinutes", "fullMinutes"):
            if fm_scalar(fm, key) is None:
                errors.append(f"{rel}: front matter needs `{key}`")
        est, full = fm_scalar(fm, "estimatedMinutes"), fm_scalar(fm, "fullMinutes")
        if est and full and est.isdigit() and full.isdigit() and int(full) < int(est):
            errors.append(f"{rel}: fullMinutes ({full}) is smaller than estimatedMinutes ({est})")
        if not re.search(r"^templates:", fm, re.M):
            errors.append(f"{rel}: front matter needs `templates` (use `templates: []` when the page teaches none)")
        date = fm_scalar(fm, "date", r"[ \t]+")
        if date is None or not re.fullmatch(r"([\"'])\d{4}-\d{2}-\d{2}\1", date):
            errors.append(f"{rel}: review.date must be a quoted ISO date, e.g. \"2026-12-01\"")
        errors += check_structure(rel, text, "en", page_type, structure)
        route_problem = check_route_minutes(rel, text)
        if route_problem:
            errors.append(route_problem)
        problem = check_glance_memory(rel, text, "en", structure)
        if problem:
            memory.append((route, problem))
        for locale in LOCALES:
            twin = root / locale / path.relative_to(root)
            if not twin.exists():
                continue
            ttext = twin.read_text(encoding="utf-8")
            tfm = front_matter(ttext)
            trel = twin.relative_to(root).as_posix()
            if fm_scalar(tfm, "pageType") != page_type:
                errors.append(f"{trel}: `pageType` differs from the English page ({fm_scalar(tfm, 'pageType')} vs {page_type})")
            if not re.search(r"^translation:", tfm, re.M):
                errors.append(f"{trel}: front matter needs `translation` (sourceHash, status)")
            errors += check_structure(trel, ttext, locale, page_type, structure)
            route_problem = check_route_minutes(trel, ttext)
            if route_problem:
                errors.append(route_problem)
            problem = check_glance_memory(trel, ttext, locale, structure)
            if problem:
                memory.append((route, problem))
    return errors, warnings, memory


def route_of(path: Path, root: Path = DOCS) -> str:
    rel = path.relative_to(root).with_suffix("").as_posix()
    return rel[: -len("/index")] if rel.endswith("/index") else rel


def is_topic_page(route: str) -> bool:
    """topics/<area>/<page>[/...]; area overviews (topics/<area>) carry no level."""
    parts = route.split("/")
    return parts[0] == "topics" and len(parts) >= 3


def load_topics(root: Path = DOCS) -> dict[str, dict]:
    """English topic pages: route -> {level, prerequisites, related, path}."""
    out = {}
    for path in sorted((root / "topics").rglob("*.md*")):
        route = route_of(path, root)
        if not is_topic_page(route):
            continue
        fm = front_matter(path.read_text(encoding="utf-8"))
        out[route] = {
            "level": fm_level(fm),
            "prerequisites": fm_list(fm, "prerequisites"),
            "related": fm_list(fm, "related"),
            "path": path,
        }
    return out


def start_links(text: str, route: str) -> list[tuple[int, str]]:
    """(line, linked route) of every internal link in the bullets of "Before You Start" that are not marked optional."""
    lines = text.split("\n")
    start = next((i for i, line in enumerate(lines) if line.strip() == "## Before You Start"), None)
    if start is None:
        return []
    bullets: list[tuple[int, str]] = []
    for i in range(start + 1, len(lines)):
        line = lines[i]
        if line.startswith(("## ", "**")):  # next section, or "**Can you start?**" / "**Key terms**"
            break
        if line.startswith("- "):
            bullets.append((i + 1, line))
        elif line.startswith("  ") and bullets:
            bullets[-1] = (bullets[-1][0], bullets[-1][1] + " " + line.strip())
    out = []
    for number, bullet in bullets:
        if OPTIONAL_START.search(bullet):
            continue
        for url in re.findall(r"\]\(([^)#\s]+)", bullet):
            if "://" not in url:
                out.append((number, posixpath.normpath(posixpath.join(route, url))))
    return out


def before_start_errors(topics: dict[str, dict]) -> list[str]:
    """Pages that "Before You Start" tells the reader to know and that the prerequisite graph does not contain."""
    errors = []
    for r, t in topics.items():
        closure: set[str] = set()
        todo = [r]
        while todo:
            for q in topics.get(todo.pop(), {}).get("prerequisites", []):
                if q.strip("/") not in closure:
                    closure.add(q.strip("/"))
                    todo.append(q.strip("/"))
        for line, q in start_links(t["path"].read_text(encoding="utf-8"), r):
            if q in topics and q != r and q not in closure and (r, q) not in START_PENDING:
                errors.append(f"{r}:{line}: Before You Start needs {q}, which is not a prerequisite (add it, or mark the bullet optional)")
    return errors


def find_cycles(graph: dict[str, list[str]]) -> list[tuple[list[str], list[str]]]:
    """Per strongly connected component with a cycle (Tarjan): (one cycle as a closed path a -> ... -> a, all members)."""
    index: dict[str, int] = {}
    low: dict[str, int] = {}
    on_stack: set[str] = set()
    stack: list[str] = []
    sccs: list[list[str]] = []
    counter = 0

    def strongconnect(v: str) -> None:
        nonlocal counter
        index[v] = low[v] = counter
        counter += 1
        stack.append(v)
        on_stack.add(v)
        for w in graph.get(v, []):
            if w not in graph:
                continue
            if w not in index:
                strongconnect(w)
                low[v] = min(low[v], low[w])
            elif w in on_stack:
                low[v] = min(low[v], index[w])
        if low[v] == index[v]:
            comp = []
            while True:
                w = stack.pop()
                on_stack.discard(w)
                comp.append(w)
                if w == v:
                    break
            if len(comp) > 1 or v in graph.get(v, []):
                sccs.append(comp)

    sys.setrecursionlimit(max(10000, 4 * len(graph)))
    for v in sorted(graph):
        if v not in index:
            strongconnect(v)

    cycles = []
    for comp in sccs:
        members = set(comp)
        start = min(comp)
        # Walk inside the component until a node repeats: that closes a cycle.
        path, seen, v = [start], {start: 0}, start
        while True:
            v = next(w for w in sorted(graph[v]) if w in members)
            if v in seen:
                cycles.append((path[seen[v] :] + [v], sorted(comp)))
                break
            seen[v] = len(path)
            path.append(v)
    return cycles


def prerequisite_depths(topics: dict[str, dict]) -> dict[str, int]:
    """Longest prerequisite chain per page (0 = none). Assumes no cycles (lint first)."""
    depth: dict[str, int] = {}

    def visit(r: str, guard: frozenset = frozenset()) -> int:
        if r in depth:
            return depth[r]
        if r in guard:
            return 0
        d = max((visit(p, guard | {r}) + 1 for p in topics[r]["prerequisites"] if p in topics), default=0)
        depth[r] = d
        return d

    for r in topics:
        visit(r)
    return depth


def lint(root: Path = DOCS, levels_json: Path = LEVELS_JSON) -> list[str]:
    known_levels = {entry["level"] for entry in json.loads(levels_json.read_text(encoding="utf-8"))["levels"]}
    topics = load_topics(root)
    routes = {route_of(p, root) for p in root.rglob("*.md*")}
    errors: list[str] = []

    for r, t in topics.items():
        lv = t["level"]
        if lv is None:
            errors.append(f"{r}: missing `level`")
        elif lv not in known_levels:
            errors.append(f"{r}: level {lv} is not defined in web/src/lib/levels.json")
        for key in ("prerequisites", "related"):
            for q in t[key]:
                if q.strip("/") == r:
                    errors.append(f"{r}: lists itself in `{key}`")
                elif q.strip("/") not in routes:
                    errors.append(f"{r}: `{key}` points to a missing page: {q}")
        both = set(t["prerequisites"]) & set(t["related"])
        if both:
            errors.append(f"{r}: in both `prerequisites` and `related`: {', '.join(sorted(both))}")
        for q in t["prerequisites"]:
            ql = topics.get(q.strip("/"), {}).get("level")
            if lv is not None and ql is not None and ql > lv:
                errors.append(f"{r} (level {lv}): prerequisite {q} has a higher level ({ql}); move it to `related`")

    graph = {r: [q.strip("/") for q in t["prerequisites"]] for r, t in topics.items()}
    for cycle, members in find_cycles(graph):
        msg = "prerequisite cycle: " + " -> ".join(cycle)
        if len(members) > len(cycle) - 1:
            msg += f" (one of the cycles among these {len(members)} pages: {', '.join(members)})"
        errors.append(msg)

    errors += before_start_errors(topics)

    for locale in LOCALES:
        base = root / locale / "topics"
        if not base.exists():
            continue
        for path in sorted(base.rglob("*.md*")):
            route = route_of(path, root)[len(locale) + 1 :]
            if route not in topics:
                continue
            fm = front_matter(path.read_text(encoding="utf-8"))
            en = topics[route]
            for key, have in (("level", fm_level(fm)), ("prerequisites", fm_list(fm, "prerequisites")), ("related", fm_list(fm, "related"))):
                if have != en[key]:
                    errors.append(f"{locale}/{route}: `{key}` differs from the English page ({have} vs {en[key]})")
    return errors


def main() -> int:
    strict = "--strict" in sys.argv[1:]
    errors = lint()
    from build_sidebar import sidebar_errors  # noqa: PLC0415 (build_sidebar imports this module)

    errors += [f"sidebar: {e}" for e in sidebar_errors()]  # every topic page in exactly one Learn group (levels.json sidebarGroups)
    structure_errors, warnings, memory = lint_structure()
    errors += structure_errors
    if strict:
        errors += warnings
        warnings = []
        errors += [msg for route, msg in memory if route not in MEMORY_PENDING]
        warnings += [msg + " (pending, MEMORY_PENDING)" for route, msg in memory if route in MEMORY_PENDING]
    else:
        warnings += [msg for _, msg in memory]
    topics = load_topics()
    for w in warnings:
        print(f"  warning: {w}")
    if errors:
        print(f"lint_topics: {len(errors)} problem(s) in {len(topics)} topic pages")
        for e in errors:
            print(f"  {e}")
        return 1
    edges = sum(len(t["prerequisites"]) for t in topics.values())
    print(f"lint_topics: OK ({len(topics)} topic pages, {edges} prerequisite edges, acyclic, level-monotone)")
    return 0


if __name__ == "__main__":
    sys.exit(main())
