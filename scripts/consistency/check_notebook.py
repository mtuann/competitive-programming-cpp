#!/usr/bin/env python3
"""Notebook standard check (topic-review-standard, "Notebook Pages", teacher 2026-12-13).

Checks hot sheets, area cheatsheets and workflows. One JSON line per finding
{file, line, check: "notebook/<id>", severity, message, suggestion}, like the other consistency scripts.

- The area list (which topics a cheatsheet must list) comes from web/src/lib/levels.json `areas` through
  scripts/consistency/areas.py; an area whose cheatsheet does not exist yet is skipped.
- A hot sheet's Code Core renders the topic's core block and limits line with `<TopicCore topic="<area>/<leaf>" />`
  (no hand copies). The hot sheet's topic is that prop; without it, the first Go Deeper link.
- Ladder pages are generated (frame 2026-12-13), so there is no ladder -> hot sheet check here.

Usage:
    python3 scripts/consistency/check_notebook.py                 # all pages -> findings/notebook.jsonl, counts per check
    python3 scripts/consistency/check_notebook.py --only SLUG...  # only notebook slugs (e.g. two-sat-hot-sheet), EN + VI
    python3 scripts/consistency/check_notebook.py --stdout        # print findings instead of writing the file
    python3 scripts/consistency/check_notebook.py --out FILE
"""
from __future__ import annotations

import argparse
import json
import re
import sys
from collections import Counter, defaultdict
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import areas as area_list  # noqa: E402
from common import FINDINGS  # noqa: E402

ROOT = Path(__file__).resolve().parents[2]
DOCS = ROOT / "web/src/content/docs"
DEFAULT_OUT = FINDINGS / "notebook.jsonl"

HOT_H2 = {
    "en": ["Choose By Signal", "Do Not Use When", "Core Invariants", "Code Core", "Main Traps", "Go Deeper"],
    "vi": ["Chọn theo dấu hiệu", "Khi nào không dùng", "Bất biến cốt lõi", "Lõi code", "Lỗi thường gặp", "Đọc thêm"],
}
CHEAT_H2 = {
    "en": ["Do Not Use When", "Choose By Signal", "Questions To Ask", "Core Invariants", "Main Traps", "Go Deeper"],
    "vi": ["Khi nào không dùng", "Chọn theo dấu hiệu", "Câu hỏi cần tự hỏi", "Bất biến cốt lõi", "Lỗi thường gặp", "Đọc thêm"],
}
WORK_H2 = {
    "en": ["Use This Workflow When", "What You Need", "The Loop", "In A Contest", "Main Traps", "Done When", "Go Deeper"],
    "vi": ["Dùng quy trình này khi", "Cần chuẩn bị", "Vòng lặp", "Trong phòng thi", "Lỗi thường gặp", "Xong khi", "Đọc thêm"],
}
CHEAT_TABLE = {"en": "| Signal | Topic | Hot sheet | Template |", "vi": "| Dấu hiệu | Chủ đề | Hot sheet | Template |"}
LEAD = {"en": "Use this page when", "vi": "Dùng trang này khi"}
CORE_LABEL = {"en": "**Core to know by heart:**", "vi": "**Đoạn code cần thuộc:**"}
LIMIT_LABEL = {"en": "**Limits ↔ complexity:**", "vi": "**Giới hạn ↔ độ phức tạp:**"}
JARGON = re.compile(r"\b(flagship|in-lane|lane|starters?|compare point|reopen\w*|rep)\b", re.I)
# area cheatsheet slug -> topic routes it must list (levels.json `areas`)
AREAS = area_list.cheatsheet_topics()
TOPIC_CORE = re.compile(r"<TopicCore\b([^>]*?)/?>")
TOPIC_PROP = re.compile(r"""\btopic\s*=\s*(?:"([^"]*)"|'([^']*)'|\{\s*["']([^"']*)["']\s*\})""")
REFERENCE_PAGES = {"cpp-stl-cheatsheet"}
LINK = re.compile(r"\]\(([^)\s]+)\)")


def finding(rel, line, cid, msg, sev="review", sugg=""):
    return {"file": rel, "line": line, "check": f"notebook/{cid}", "severity": sev, "message": msg, "suggestion": sugg}


def split(src: str):
    """front matter dict-ish (raw), body lines with absolute line numbers."""
    fm, body_start = "", 0
    if src.startswith("---\n"):
        end = src.index("\n---", 4)
        fm = src[4:end]
        body_start = src[: end + 4].count("\n") + 1
    return fm, body_start


def fm_value(fm: str, key: str) -> str | None:
    m = re.search(rf"(?m)^{key}:\s*(.*)$", fm)
    if not m:
        return None
    v = m.group(1).strip()
    if len(v) >= 2 and v[0] == v[-1] and v[0] in "\"'":
        v = v[1:-1]
    return v.replace('\\"', '"')


def h2s(lines):
    out, fence = [], False
    for i, ln in enumerate(lines):
        if ln.startswith("```"):
            fence = not fence
        if not fence and ln.startswith("## "):
            out.append((i, ln[3:].strip()))
    return out


def section(lines, heads, name):
    for k, (i, t) in enumerate(heads):
        if t == name:
            j = heads[k + 1][0] if k + 1 < len(heads) else len(lines)
            return i, lines[i + 1:j]
    return None, []


def resolve(page: Path, href: str) -> Path | None:
    if href.startswith(("http", "#", "mailto")):
        return None
    href = href.split("#")[0]
    base = page.parent if page.name == "index.mdx" else page.with_suffix("")
    tgt = (base / href).resolve()
    for cand in (tgt.with_suffix(".mdx"), tgt / "index.mdx"):
        if cand.exists():
            return cand
    return None


def topic_from_prop(value: str, lang: str) -> Path | None:
    """`<TopicCore topic=...>` value -> topic page. Accepts 'graphs/two-sat', 'topics/graphs/two-sat', '/topics/...'."""
    v = value.strip().strip("/")
    v = re.sub(r"^(?:competitive-programming-cpp/)?(?:vi/)?", "", v)
    v = re.sub(r"^topics/", "", v)
    if not v:
        return None
    root = DOCS / ("vi" if lang == "vi" else "") / "topics"
    for cand in (root / f"{v}.mdx", root / v / "index.mdx"):
        if cand.exists():
            return cand
    return None


def link_key(page: Path, href: str) -> str | None:
    """One key per link target for the 'max 8 / no target twice' rules: the resolved page plus its anchor.
    In-page anchors (#...) are not link targets."""
    if href.startswith("#"):
        return None
    path, _, anchor = href.partition("#")
    t = resolve(page, path) if not path.startswith(("http", "mailto")) else None
    base = str(t) if t else path.rstrip("/")
    return base + ("#" + anchor if anchor else "")


def check_hot(page: Path, lang: str):
    rel = str(page.relative_to(ROOT))
    src = page.read_text()
    fm, b0 = split(src)
    lines = src.split("\n")
    body = lines[b0:]
    out = []
    want = HOT_H2[lang]
    heads = [(i + b0, t) for i, t in h2s(body)]
    got = [t for _, t in heads]
    if got != want:
        out.append(finding(rel, heads[0][0] + 1 if heads else 1, "hot-h2", f"H2 list {got} is not {want}"))
    desc = fm_value(fm, "description") or ""
    lead = next((ln.strip() for ln in body if ln.strip()), "")
    if not lead.startswith(LEAD[lang]) or lead != desc:
        out.append(finding(rel, b0 + 1, "hot-lead", f"lead sentence must start '{LEAD[lang]}' and equal description"))
    if "$" in desc or "`" in desc:
        out.append(finding(rel, 3, "hot-desc-plain", "description has math or code: it is shown as plain text (Notebook index, search, link cards)"))
    n = len([ln for ln in body if ln.strip()])
    if not 25 <= n <= 70:
        out.append(finding(rel, 1, "hot-length", f"{n} non-empty lines (25–70; the standard's 35–70 counts blank lines too)"))
    text = "\n".join(body)
    prose = re.sub(r"```.*?```", "", text, flags=re.S)
    if re.search(r"(?m)^### ", prose):
        out.append(finding(rel, 1, "hot-h3", "no H3 in a hot sheet"))
    if "$$" in prose:
        out.append(finding(rel, 1, "hot-display-math", "no display math in a hot sheet"))
    if " -> " in prose:
        out.append(finding(rel, 1, "hot-arrow", "use → instead of ->", sugg="→"))
    jj = sorted({m.group(0).lower() for m in JARGON.finditer(re.sub(r"\([^)]*\)", "", prose))})
    if jj:
        out.append(finding(rel, 1, "hot-jargon", f"in-house words: {', '.join(jj)}"))
    links = LINK.findall(prose)
    keys = [k for k in (link_key(page, h) for h in links) if k]
    pages = {k.split("#")[0] for k in keys}
    if len(pages) > 8:
        out.append(finding(rel, 1, "hot-links", f"{len(pages)} distinct link targets (max 8)"))
    dup = [t for t, c in Counter(keys).items() if c > 1]
    if dup:
        shown = [str(Path(d.split("#")[0]).relative_to(DOCS)) + ("#" + d.split("#", 1)[1] if "#" in d else "")
                 if d.startswith(str(DOCS)) else d for d in dup]
        out.append(finding(rel, 1, "hot-link-twice", f"linked more than once: {', '.join(shown)}"))
    for h in links:
        if re.search(r"(codeforces|atcoder|cses\.fi|oj\.vnoi|kattis|spoj|luogu|leetcode)", h):
            out.append(finding(rel, 1, "hot-judge-link", f"problem link on a hot sheet: {h}"))
    # Go Deeper: its first link is the topic page
    gi, gsec = section(lines, heads, want[5])
    gb = [ln for ln in gsec if ln.startswith("- ")]
    go_topic = None
    if gb:
        m = LINK.search(gb[0])
        go_topic = resolve(page, m.group(1)) if m else None
    if go_topic is not None and "/topics/" not in str(go_topic):
        go_topic = None
    if not 2 <= len(gb) <= 4:
        out.append(finding(rel, (gi or 0) + 1, "hot-go-deeper", f"{len(gb)} bullets in {want[5]} (2–4)"))
    if go_topic is None:
        out.append(finding(rel, (gi or 0) + 1, "hot-topic", "the first Go Deeper bullet must link the topic page"))
    # Code Core: <TopicCore topic="..." /> renders the core block and limits line (never copied by hand)
    ci, csec = section(lines, heads, want[3])
    ctext = "\n".join(csec)
    cline = (ci or 0) + 1
    tags = TOPIC_CORE.findall(ctext)
    prop_topic = None
    if not tags:
        sugg = ""
        if go_topic is not None:
            troot = DOCS / ("vi" if lang == "vi" else "") / "topics"
            tr = go_topic.relative_to(troot).with_suffix("")
            tr = tr.parent if tr.name == "index" else tr
            sugg = f'<TopicCore topic="{tr.as_posix()}" />'
        out.append(finding(rel, cline, "hot-topiccore", f"{want[3]} must render the topic's core with <TopicCore topic=\"…\" />", sugg=sugg))
    else:
        if len(tags) > 1:
            out.append(finding(rel, cline, "hot-topiccore", f"{len(tags)} <TopicCore> tags in {want[3]} (exactly 1)"))
        m = TOPIC_PROP.search(tags[0])
        value = next((g for g in m.groups() if g is not None), "") if m else ""
        prop_topic = topic_from_prop(value, lang) if value else None
        if prop_topic is None:
            out.append(finding(rel, cline, "hot-topiccore-target", f"<TopicCore> topic prop {value!r} is not a topic page"))
        elif go_topic is not None and prop_topic != go_topic:
            out.append(finding(rel, cline, "hot-topic-mismatch",
                               f"<TopicCore> names {prop_topic.relative_to(DOCS)} but Go Deeper starts with {go_topic.relative_to(DOCS)}"))
    if CORE_LABEL[lang] in ctext or re.search(rf"(?m)^{re.escape(LIMIT_LABEL[lang])}", ctext):
        out.append(finding(rel, cline, "hot-core-handcopy", f"{want[3]} copies the topic's core block or limits line by hand; <TopicCore> renders them", sev="fix"))
    return out, (prop_topic or go_topic)


def check_cheat(page: Path, lang: str, hot_of_topic: dict, cheat_rows: dict):
    rel = str(page.relative_to(ROOT))
    slug = page.stem
    src = page.read_text()
    fm, b0 = split(src)
    lines = src.split("\n")
    out = []
    if not fm_value(fm, "description"):
        out.append(finding(rel, 1, "description", "notebook page without description"))
    heads = [(i + b0, t) for i, t in h2s(lines[b0:])]
    got = [t for _, t in heads]
    if slug in REFERENCE_PAGES:
        if not got or got[-1] != CHEAT_H2[lang][-1]:
            out.append(finding(rel, 1, "cheat-h2", f"reference page must end with {CHEAT_H2[lang][-1]}"))
        return out
    if got != CHEAT_H2[lang]:
        out.append(finding(rel, 1, "cheat-h2", f"H2 list {got} is not {CHEAT_H2[lang]}"))
    si, ssec = section(lines, heads, CHEAT_H2[lang][1])
    if not any(ln.strip() == CHEAT_TABLE[lang] for ln in ssec):
        out.append(finding(rel, (si or 0) + 1, "cheat-table", f"Choose By Signal table header must be {CHEAT_TABLE[lang]}"))
    linked = set()
    for ln in ssec:
        for h in LINK.findall(ln):
            t = resolve(page, h)
            if t:
                linked.add(t)
    for t in linked:
        if t.name.endswith("-hot-sheet.mdx"):
            cheat_rows[(lang, t)].append(rel)
    if slug not in AREAS:
        out.append(finding(rel, 1, "cheat-area", "cheatsheet is not named by any area in web/src/lib/levels.json `areas`"))
    base = DOCS / ("vi" if lang == "vi" else "")
    for route in AREAS.get(slug, []):
        tp = next((c for c in (base / f"{route}.mdx", base / route / "index.mdx") if c.exists()), None)
        if tp is not None and tp not in linked:
            out.append(finding(rel, (si or 0) + 1, "cheat-coverage", f"topic not in the table: {tp.relative_to(DOCS)}"))
    for h in re.findall(r"\]\(([^)]*practice/ladders/[^/)#]+/[^/)#]+/[^/)#]+/?(?:#[^)]*)?)\)", src):  # notes only; ladders are fine
        out.append(finding(rel, 1, "cheat-note-link", f"cheatsheets do not link problems or notes: {h}"))
    return out


def check_workflow(page: Path, lang: str):
    rel = str(page.relative_to(ROOT))
    src = page.read_text()
    fm, b0 = split(src)
    out = []
    if not fm_value(fm, "description"):
        out.append(finding(rel, 1, "description", "notebook page without description"))
    got = [t for _, t in h2s(src.split("\n")[b0:])]
    if got != WORK_H2[lang]:
        out.append(finding(rel, 1, "workflow-h2", f"H2 list {got} is not {WORK_H2[lang]}"))
    return out


def is_workflow(slug: str) -> bool:
    return slug.endswith("-workflow") or slug == "contest-checklist"


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    ap.add_argument("--only", nargs="*", default=None)
    ap.add_argument("--stdout", action="store_true")
    ap.add_argument("--out", default=str(DEFAULT_OUT))
    a = ap.parse_args()
    findings = []
    hot_of_topic = {}
    cheat_rows = defaultdict(list)
    for lang, nb in (("en", DOCS / "notebook"), ("vi", DOCS / "vi/notebook")):
        for page in sorted(nb.glob("*.mdx")):
            slug = page.stem
            if a.only is not None and slug not in a.only:
                continue
            if slug.endswith("-hot-sheet"):
                f, topic = check_hot(page, lang)
                findings += f
                if topic:
                    hot_of_topic[(lang, topic)] = page
            elif is_workflow(slug):
                findings += check_workflow(page, lang)
        for page in sorted(nb.glob("*-cheatsheet.mdx")):
            if a.only is not None and page.stem not in a.only:
                continue
            findings += check_cheat(page, lang, hot_of_topic, cheat_rows)
    if a.only is None:
        for lang, nb in (("en", DOCS / "notebook"), ("vi", DOCS / "vi/notebook")):
            for page in sorted(nb.glob("*-hot-sheet.mdx")):
                n = len(cheat_rows.get((lang, page), []))
                if n != 1:
                    findings.append(finding(str(page.relative_to(ROOT)), 1, "hot-in-one-cheatsheet",
                                            f"listed in {n} cheatsheet tables (exactly 1)"))
    findings.sort(key=lambda f: (f["file"], f["line"], f["check"]))
    if a.stdout:
        for f in findings:
            print(json.dumps(f, ensure_ascii=False))
    else:
        Path(a.out).parent.mkdir(parents=True, exist_ok=True)
        Path(a.out).write_text("".join(json.dumps(f, ensure_ascii=False) + "\n" for f in findings))
    c = Counter(f["check"] for f in findings)
    for k, v in sorted(c.items()):
        print(f"  {k}: {v}", file=sys.stderr)
    print(f"{len(findings)} findings", file=sys.stderr)
    return 0


if __name__ == "__main__":
    sys.exit(main())
