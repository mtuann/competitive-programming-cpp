#!/usr/bin/env python3
"""Cross-page consistency report (step 3, report only): the same problem must look the same on every page.

Rules (`cross/<rule>`), EN pages only (VI mirrors EN; check_en_vi compares the twins):
  problem-name   one problem (judge, id) appears in <ProblemList> entries under different names
                 (compared after normalize_name(); a leading judge code such as "1676H2 - " is ignored)
  problem-url    one problem is linked with different URL strings in <ProblemList> entries (e.g. the Codeforces
                 contest/ and problemset/ forms, http vs https, a trailing slash)
  problem-judge  one problem appears with different `judge:` labels
  note-title     a problem note's `Title:` metadata differs from the name its topic ladder gives the problem

Usage:
    python3 scripts/consistency/cross_page.py            # -> findings/cross.jsonl, counts per rule
    python3 scripts/consistency/cross_page.py --stdout
"""
from __future__ import annotations

import argparse
import json
import re
import sys
from collections import Counter, defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "scripts" / "consistency"))
from common import FINDINGS  # noqa: E402
from problem_url_map import normalize_name, problem_id  # noqa: E402

DOCS = ROOT / "web/src/content/docs"
DEFAULT_OUT = FINDINGS / "cross.jsonl"
_S = r"'(?:[^'\\]|\\.)*'|\"(?:[^\"\\]|\\.)*\""
ENTRY = re.compile(r"\{((?:[^{}'\"]|" + _S + r")*)\}")
FIELD = re.compile(r"(\w+):\s*(" + _S + r")")
BLOCK = re.compile(r"<ProblemList\b(.*?)/>", re.S)
LEAD_CODE = re.compile(r"^[A-Za-z]*\d+[A-Za-z]?\d?\s*[-–:]\s+")


def unq(s: str) -> str:
    return re.sub(r"\\(.)", r"\1", s[1:-1])


def entries():
    """(file, line, judge, name, url) of every ProblemList entry with an absolute URL, EN pages only."""
    for f in sorted(DOCS.rglob("*.mdx")):
        rel = f.relative_to(DOCS).as_posix()
        if rel.startswith("vi/"):
            continue
        src = f.read_text(encoding="utf-8")
        for b in BLOCK.finditer(src):
            body = b.group(1)
            at = body.find("problems={[")
            if at < 0:
                continue
            for e in ENTRY.finditer(body, at):
                d = {k: unq(v) for k, v in FIELD.findall(e.group(1))}
                url = d.get("url", "")
                if url.startswith("http"):
                    line = src.count("\n", 0, b.start(1) + e.start()) + 1
                    yield f, line, d.get("judge", ""), d.get("name", ""), url


def bare(name: str) -> str:
    return normalize_name(LEAD_CODE.sub("", name))


def finding(f, line, rule, msg):
    return {"file": str(f.relative_to(ROOT)), "line": line, "check": f"cross/{rule}", "severity": "review", "message": msg}


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--stdout", action="store_true")
    ap.add_argument("--out", default=str(DEFAULT_OUT))
    args = ap.parse_args()

    by: dict[tuple, list] = defaultdict(list)
    for f, line, judge, name, url in entries():
        pid = problem_id(url)
        if pid:
            by[pid].append((f, line, judge, name, url))

    out = []
    for pid, occ in sorted(by.items()):
        names = Counter(bare(o[3]) for o in occ)
        if len(names) > 1:
            major = names.most_common(1)[0][0]
            for f, line, _, name, _ in occ:
                if bare(name) != major:
                    shown = next(o[3] for o in occ if bare(o[3]) == major)
                    out.append(finding(f, line, "problem-name", f"{pid[0]} {pid[1]}: '{name}' here, '{shown}' on {names[major]} other entries"))
        urls = Counter(o[4] for o in occ)
        if len(urls) > 1:
            major = urls.most_common(1)[0][0]
            for f, line, _, _, url in occ:
                if url != major:
                    out.append(finding(f, line, "problem-url", f"{pid[0]} {pid[1]}: {url} here, {major} on {urls[major]} entries"))
        judges = Counter(o[2] for o in occ)
        if len(judges) > 1:
            major = judges.most_common(1)[0][0]
            for f, line, judge, _, _ in occ:
                if judge != major:
                    out.append(finding(f, line, "problem-judge", f"{pid[0]} {pid[1]}: judge '{judge}' here, '{major}' elsewhere"))

    # note Title vs the ladder name of the same problem
    ladder_name = {}
    for pid, occ in by.items():
        ladder_name[pid] = Counter(bare(o[3]) for o in occ if "/topics/" in str(o[0])).most_common(1)
    for f in sorted((DOCS / "practice/ladders").rglob("*.mdx")):
        src = f.read_text(encoding="utf-8")
        t = re.search(r"^- Title: `([^`]+)`", src, re.M)
        u = re.search(r"^- Original URL: \[[^\]]*\]\(([^)]+)\)", src, re.M)
        if not (t and u):
            continue
        pid = problem_id(u.group(1))
        ln = ladder_name.get(pid) if pid else None
        if ln and ln[0][0] and bare(t.group(1)) != ln[0][0] and ln[0][0] not in bare(t.group(1)) and bare(t.group(1)) not in ln[0][0]:
            line = src.count("\n", 0, t.start()) + 1
            out.append(finding(f, line, "note-title", f"note Title '{t.group(1)}' vs ladder name '{ln[0][0]}'"))

    text = "".join(json.dumps(o, ensure_ascii=False) + "\n" for o in out)
    if args.stdout:
        sys.stdout.write(text)
    else:
        Path(args.out).parent.mkdir(parents=True, exist_ok=True)
        Path(args.out).write_text(text, encoding="utf-8")
        for rule, n in sorted(Counter(o["check"] for o in out).items()):
            print(f"  {rule}: {n}")
        print(f"{len(out)} findings -> {args.out}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
