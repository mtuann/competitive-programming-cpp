#!/usr/bin/env python3
"""Every solution file a problem note links must also be shown on the page, collapsed (<SolutionCode>).

A note (web/src/content/docs[/vi]/practice/ladders/<area>/<topic>/<slug>.mdx) links its solution files
(`solutions/...cpp`: the main file, variants, the same problem solved in another topic). This script
finds the linked files that are not embedded yet (by <SolutionCode path=...> or <CodeFromFile path=...>)
and, with --write, appends one <SolutionCode> per file at the end of the note's Solutions section
("## Solutions" / "## Solution" / "## Lời giải"), adding the import when needed.

  python3 scripts/note_solution_blocks.py           # check: list notes with a linked file not shown (exit 1)
  python3 scripts/note_solution_blocks.py --write   # insert the missing blocks (EN and VI)

Testing helpers (.gen/.brute/.check/.test/.interactor.cpp) are not solutions and are skipped.
A file in another topic's folder gets that topic's page title as label; a file under variants/ gets
"variant" / "biến thể", so two files with the same name stay distinguishable.
"""
from __future__ import annotations

import argparse
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DOCS = ROOT / "web/src/content/docs"
IMPORT = "import SolutionCode from '~/components/teaching/SolutionCode.astro';"
HELPER = re.compile(r"\.(gen|brute|check|test|interactor)\.cpp$")
LINK = re.compile(r"solutions/[A-Za-z0-9_./+-]+?\.cpp")
EMBED = re.compile(r"<(?:SolutionCode|CodeFromFile)\b[^>]*\bpath=\"(solutions/[^\"]+)\"")
HEADINGS = {"en": ("## Solutions", "## Solution"), "vi": ("## Lời giải",)}
NEW_HEADING = {"en": "## Solutions", "vi": "## Lời giải"}
VARIANT = {"en": "variant", "vi": "biến thể"}


def notes(lang: str) -> list[Path]:
    base = DOCS / ("vi/practice/ladders" if lang == "vi" else "practice/ladders")
    return sorted(p for p in base.glob("*/*/*.mdx") if p.name != "index.mdx")


_titles: dict[tuple[str, str], str] = {}


def topic_title(topic: str, lang: str) -> str:
    """Front-matter title of topics/<area>/<topic> (VI page when lang is vi), else the folder name."""
    key = (topic, lang)
    if key not in _titles:
        title = topic.split("/")[-1].replace("-", " ")
        for rel in ([f"vi/topics/{topic}"] if lang == "vi" else []) + [f"topics/{topic}"]:
            for cand in (DOCS / f"{rel}.mdx", DOCS / rel / "index.mdx"):
                if cand.exists():
                    m = re.search(r'^title:\s*"?(.*?)"?\s*$', cand.read_text(), re.M)
                    if m:
                        title = m.group(1)
                        break
            else:
                continue
            break
        _titles[key] = title
    return _titles[key]


def solution_files(text: str) -> list[str]:
    seen: list[str] = []
    for m in LINK.finditer(text):
        path = m.group(0)
        if HELPER.search(path) or path in seen or not (ROOT / path).is_file():
            continue
        seen.append(path)
    return seen


def label_for(path: str, note_topic: str, lang: str) -> str:
    parts = path.split("/")  # solutions/<area>/<topic>/[variants/]<file>
    topic = "/".join(parts[1:3])
    bits = []
    if topic != note_topic:
        bits.append(topic_title(topic, lang))
    if "variants" in parts:
        bits.append(VARIANT[lang])
    return " · ".join(bits)


def block(path: str, label: str) -> str:
    return f'<SolutionCode path="{path}" label="{label}" />' if label else f'<SolutionCode path="{path}" />'


def add_import(text: str) -> str:
    if IMPORT in text:
        return text
    m = re.match(r"---\n.*?\n---\n", text, re.S)
    end = m.end() if m else 0
    rest = text[end:]
    imports = re.match(r"(\n*(?:import [^\n]+\n)+)", rest)
    if imports:
        cut = end + imports.end()
        return text[:cut] + IMPORT + "\n" + text[cut:]
    return text[:end] + "\n" + IMPORT + "\n" + text[end:]


def insert_blocks(text: str, blocks: list[str], lang: str) -> str:
    lines = text.split("\n")
    heads = [i for i, l in enumerate(lines) if l.strip() in HEADINGS[lang]]
    chunk = "\n".join(blocks)
    if not heads:
        body = text.rstrip("\n") + f"\n\n{NEW_HEADING[lang]}\n\n{chunk}\n"
        return add_import(body)
    start = heads[-1]
    end = next((i for i in range(start + 1, len(lines)) if lines[i].startswith("## ")), len(lines))
    section = "\n".join(lines[start:end]).rstrip("\n")
    new = section + "\n\n" + chunk + "\n"
    tail = "\n".join(lines[end:])
    out = "\n".join(lines[:start]) + ("\n" if start else "") + new + ("\n" + tail if tail else "")
    return add_import(out)


def process(path: Path, lang: str, write: bool) -> list[str]:
    text = path.read_text()
    rel = path.relative_to(DOCS / ("vi/practice/ladders" if lang == "vi" else "practice/ladders"))
    note_topic = "/".join(rel.parts[:2])
    shown = set(EMBED.findall(text))
    missing = [p for p in solution_files(text) if p not in shown]
    if missing and write:
        path.write_text(insert_blocks(text, [block(p, label_for(p, note_topic, lang)) for p in missing], lang))
    return missing


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--write", action="store_true", help="insert the missing <SolutionCode> blocks")
    args = ap.parse_args()
    bad = 0
    for lang in ("en", "vi"):
        for p in notes(lang):
            missing = process(p, lang, args.write)
            if missing and not args.write:
                bad += 1
                print(f"{p.relative_to(ROOT)}: not shown: {', '.join(missing)}")
            elif missing:
                bad += 1
    verb = "updated" if args.write else "with a linked solution file not shown"
    print(f"note_solution_blocks: {bad} notes {verb}")
    return 0 if args.write or bad == 0 else 1


if __name__ == "__main__":
    sys.exit(main())
