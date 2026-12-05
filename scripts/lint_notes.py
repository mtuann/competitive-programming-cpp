#!/usr/bin/env python3
"""Check problem notes against the note contract (docs/authoring/problem-note-contract).

  python3 scripts/lint_notes.py            # report: problems per kind, first examples (exit 0)
  python3 scripts/lint_notes.py --strict   # exit 1 on any problem
  python3 scripts/lint_notes.py --list     # every problem, one line each
  python3 scripts/lint_notes.py PATH...    # only these notes (EN or VI paths)

Per note (EN under web/src/content/docs/practice/ladders/<area>/<topic>/<slug>.mdx, VI twin under vi/):
  - required metadata fields, Difficulty in easy / medium / hard
  - required sections present and in contract order (other sections may sit between them)
  - Hints: at least two <Hint n={k}>, and the Hint import
  - every linked solution file shown by <SolutionCode>/<CodeFromFile> (see note_solution_blocks.py)
  - a task found in a contest archive (data/contests/*.json, matched by URL) has Source contest and
    Testing Kit; an olympiad task (not ICPC) also has Subtasks
  - the VI twin has the same number of ## sections and the same <Hint>/<SolutionCode> counts
"""
from __future__ import annotations

import argparse
import json
import re
import sys
from collections import defaultdict
from pathlib import Path
from urllib.parse import urlsplit

sys.path.insert(0, str(Path(__file__).resolve().parent))
import note_solution_blocks as nsb  # noqa: E402

ROOT = nsb.ROOT
DOCS = nsb.DOCS

FIELDS = {
    "en": ["Title", "Judge / source", "Original URL", "Secondary topics", "Difficulty", "Subtype", "Status", "Solution file", "Statement check"],
    "vi": ["Tên bài", "Judge / nguồn", "Link gốc", "Chủ đề phụ", "Độ khó", "Dạng bài", "Trạng thái", "File lời giải", "Kiểm tra đề"],
}
SOURCE_CONTEST = {"en": "Source contest", "vi": "Kỳ thi gốc"}
# (key, EN heading, VI heading, required)
SECTIONS = [
    ("summary", "Statement Summary", "Tóm tắt đề", True),
    ("subtasks", "Subtasks", "Subtask", False),
    ("why", "Why Practice This", "Vì sao nên luyện bài này", True),
    ("cue", "Recognition Cue", "Dấu hiệu nhận biết", True),
    ("hints", "Hints", "Gợi ý", True),
    ("transform", "Problem-Specific Transformation", "Biến đổi riêng cho bài này", True),
    ("idea", "Core Idea", "Ý tưởng chính", True),
    ("complexity", "Complexity", "Độ phức tạp", True),
    ("pitfalls", "Pitfalls / Judge Notes", "Bẫy và lưu ý về judge", True),
    ("kit", "Testing Kit", "Bộ kiểm thử", False),
    ("pattern", "Reusable Pattern", "Mẫu dùng lại được", True),
    ("solutions", "Solutions", "Lời giải", True),
]
# Notes whose solution lives on the topic page use this section instead of Core Idea / Complexity.
TOPIC_PAGE = {"en": "Solved On The Topic Page", "vi": "Đã giải trên trang chủ đề"}
ICPC = {"icpc-vn", "icpc-wf", "apc"}
HINT_IMPORT = "import Hint from '~/components/teaching/Hint.astro';"


def canon(url: str) -> str:
    s = urlsplit(url.strip())
    path = s.path.rstrip("/") or "/"
    return f"https://{s.netloc.lower()}{path}" + (f"?{s.query}" if s.query else "")


def contest_index() -> dict[str, tuple[str, dict]]:
    index: dict[str, tuple[str, dict]] = {}
    for f in sorted((ROOT / "data/contests").glob("*.json")):
        data = json.loads(f.read_text())
        for p in data.get("problems", []):
            links = p.get("links", {})
            urls = [links.get(k) for k in ("judge", "statement", "vnoj")] + [m.get("url") for m in p.get("mirrors", [])]
            for u in urls:
                if u:
                    index.setdefault(canon(u), (data.get("series", f.stem), p))
    return index


def meta_fields(text: str) -> dict[str, str]:
    body = re.sub(r"^---\n.*?\n---\n", "", text, count=1, flags=re.S)
    out: dict[str, str] = {}
    for line in body.split("\n"):
        if line.startswith("## "):
            break
        m = re.match(r"- ([^:]+):\s*(.*)", line)
        if m:
            out.setdefault(m.group(1).strip(), m.group(2).strip())
    return out


def headings(text: str) -> list[str]:
    return [l[3:].strip() for l in text.split("\n") if l.startswith("## ")]


def section_text(text: str, heading: str) -> str:
    m = re.search(rf"^## {re.escape(heading)}\s*$(.*?)(?=^## |\Z)", text, re.M | re.S)
    return m.group(1) if m else ""


def urls_of(meta: dict[str, str]) -> list[str]:
    found = []
    for k, v in meta.items():
        if k in ("Original URL", "Link gốc") or "Mirror" in k or "bản sao" in k.lower() or "Bản sao" in k:
            found += re.findall(r"https?://[^\s)\]]+", v)
    return found


def check(path: Path, lang: str, contests: dict) -> list[tuple[str, str]]:
    text = path.read_text()
    meta = meta_fields(text)
    probs: list[tuple[str, str]] = []
    for f in FIELDS[lang]:
        if f not in meta:
            probs.append(("missing-field", f))
    diff = meta.get("Difficulty" if lang == "en" else "Độ khó", "").strip("` ")
    if diff and diff not in ("easy", "medium", "hard"):
        probs.append(("bad-difficulty", diff))

    heads = headings(text)
    topic_page = TOPIC_PAGE[lang] in heads
    pos = []
    for key, en, vi, required in SECTIONS:
        h = en if lang == "en" else vi
        if h in heads:
            pos.append((heads.index(h), key))
        elif required and not (topic_page and key in ("idea", "complexity", "transform")):
            probs.append(("missing-section", h))
    order = [k for _, k in sorted(pos)]
    expected = [k for k, *_ in SECTIONS if k in order]
    if order != expected:
        probs.append(("section-order", " > ".join(order)))

    hints = len(re.findall(r"<Hint\s+n=\{\d+\}", section_text(text, "Hints" if lang == "en" else "Gợi ý")))
    if hints < 2:
        probs.append(("hints", f"{hints} numbered hints"))
    if "<Hint" in text and HINT_IMPORT not in text:
        probs.append(("hint-import", "Hint used without import"))

    rel = path.relative_to(DOCS / ("vi/practice/ladders" if lang == "vi" else "practice/ladders"))
    shown = set(nsb.EMBED.findall(text))
    missing = [p for p in nsb.solution_files(text) if p not in shown]
    if missing:
        probs.append(("solution-not-shown", ", ".join(missing)))

    hit = next((contests[canon(u)] for u in urls_of(meta) if canon(u) in contests), None)
    if hit:
        series, _ = hit
        if SOURCE_CONTEST[lang] not in meta:
            probs.append(("contest-source", f"{series}: no {SOURCE_CONTEST[lang]}"))
        if ("Testing Kit" if lang == "en" else "Bộ kiểm thử") not in heads:
            probs.append(("contest-kit", f"{series}: no Testing Kit"))
        if series not in ICPC and ("Subtasks" if lang == "en" else "Subtask") not in heads:
            probs.append(("contest-subtasks", f"{series}: no Subtasks"))

    if lang == "vi":
        en = DOCS / "practice/ladders" / rel
        if en.exists():
            et = en.read_text()
            if len(headings(et)) != len(heads):
                probs.append(("vi-parity", f"## sections EN {len(headings(et))} vs VI {len(heads)}"))
            for tag in ("<Hint", "<SolutionCode", "<CodeFromFile"):
                if et.count(tag) != text.count(tag):
                    probs.append(("vi-parity", f"{tag} EN {et.count(tag)} vs VI {text.count(tag)}"))
    return probs


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("paths", nargs="*")
    ap.add_argument("--strict", action="store_true")
    ap.add_argument("--list", action="store_true")
    args = ap.parse_args()
    contests = contest_index()
    targets: list[tuple[Path, str]] = []
    if args.paths:
        for p in args.paths:
            path = (ROOT / p).resolve() if not Path(p).is_absolute() else Path(p)
            targets.append((path, "vi" if "/docs/vi/" in str(path) else "en"))
    else:
        targets = [(p, lang) for lang in ("en", "vi") for p in nsb.notes(lang)]
    by_kind: dict[str, list[str]] = defaultdict(list)
    bad_notes = 0
    for path, lang in targets:
        probs = check(path, lang, contests)
        if probs:
            bad_notes += 1
        for kind, detail in probs:
            line = f"{path.relative_to(ROOT)}: {kind}: {detail}"
            by_kind[kind].append(line)
            if args.list:
                print(line)
    if not args.list:
        for kind, lines in sorted(by_kind.items(), key=lambda kv: -len(kv[1])):
            print(f"{kind}: {len(lines)}")
            for line in lines[:3]:
                print(f"  {line}")
    print(f"lint_notes: {len(targets)} notes, {bad_notes} with problems")
    return 1 if args.strict and bad_notes else 0


if __name__ == "__main__":
    sys.exit(main())
