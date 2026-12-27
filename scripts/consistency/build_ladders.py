#!/usr/bin/env python3
"""Write (or check) the generated ladder pages, EN and VI.

A ladder page (practice/ladders/<area>/<topic leaf>.mdx) is front matter plus `<LadderPage />`
(web/src/components/practice/LadderPage.astro renders the topic link, hot sheet, templates, cheatsheet, belt and the
solved notes at build time). The area indexes practice/ladders/<area>.mdx and practice/ladders.mdx are a short intro
plus `<LadderIndex />`. Nothing on these pages is written by hand: edit the topic page or this script instead.

Path rule (topic-review-standard "Site Frame"): topics/<area>/[<group>/]<leaf> -> practice/ladders/<area>/<leaf>.
Titles and descriptions come from src/lib/page-structure.json `ladderPage` and the topic titles (VI title from the VI
topic page when it exists). A ladder whose topic page does not exist (yet) keeps its current title and description.
VI pages get `translation.sourceHash` of the EN page (scripts/translation_status.py rule) and status `checked`.

Usage:
    python3 scripts/consistency/build_ladders.py            # write every ladder page and index (EN + VI)
    python3 scripts/consistency/build_ladders.py --check    # exit 1 and list the pages that differ or are missing
"""
from __future__ import annotations

import argparse
import hashlib
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
DOCS = ROOT / "web/src/content/docs"
STRUCTURE = ROOT / "web/src/lib/page-structure.json"
LEVELS = ROOT / "web/src/lib/levels.json"

FM = re.compile(r"^---\r?\n(.*?)\r?\n---\r?\n?", re.S)

# URL area folders of practice/ladders, with the index page intro names (EN, VI).
AREA_NAMES = {
    "foundations": ("Foundations", "Nền tảng"),
    "data-structures": ("Data Structures", "Cấu trúc dữ liệu"),
    "graphs": ("Graphs", "Đồ thị"),
    "dp": ("Dynamic Programming", "Quy hoạch động"),
    "greedy": ("Greedy", "Tham lam"),
    "math": ("Math", "Toán"),
    "combinatorics": ("Combinatorics", "Tổ hợp"),
    "strings": ("Strings", "Xâu"),
    "geometry": ("Geometry", "Hình học"),
    "advanced": ("Advanced", "Nâng cao"),
}


def body_hash(text: str) -> str:
    """Same as scripts/translation_status.py body_hash."""
    m = FM.match(text)
    body = text[m.end():] if m else text
    normalized = re.sub(r"[ \t]+$", "", body.replace("\r\n", "\n"), flags=re.M).strip()
    return hashlib.sha256(normalized.encode("utf-8")).hexdigest()[:12]


def front(text: str) -> dict[str, str]:
    """title / description of a page (simple YAML scalars, double-quoted or bare)."""
    m = FM.match(text)
    out: dict[str, str] = {}
    if not m:
        return out
    for key in ("title", "description"):
        km = re.search(rf"^{key}:\s*(.+)$", m.group(1), re.M)
        if km:
            v = km.group(1).strip()
            if v.startswith('"'):
                v = json.loads(v)
            elif v.startswith("'"):
                v = v[1:-1].replace("''", "'")
            out[key] = v
    return out


def q(s: str) -> str:
    return json.dumps(s, ensure_ascii=False)


def page(title: str, description: str, body: str, source_hash: str | None = None, searchable: bool = False) -> str:
    """Ladder pages repeat the title of their topic, so site search leaves them out (`pagefind: false`), except the index."""
    lines = ["---", f"title: {q(title)}", f"description: {q(description)}"]
    if not searchable:
        lines.append("pagefind: false")
    if source_hash is not None:
        lines += ["translation:", f'  sourceHash: "{source_hash}"', "  status: checked"]
    lines += ["---", "", body.rstrip("\n"), ""]
    return "\n".join(lines)


def topic_routes() -> list[str]:
    root = DOCS / "topics"
    return sorted(p.relative_to(DOCS).with_suffix("").as_posix() for p in root.rglob("*.mdx") if p.parent != root)


def ladder_of(topic: str) -> str:
    parts = topic.split("/")
    return f"practice/ladders/{parts[1]}/{parts[-1]}"


LADDER_BODY = "import LadderPage from '~/components/practice/LadderPage.astro';\n\n<LadderPage />\n"


def index_body(lang: str, area: str | None) -> str:
    imp = "import LadderIndex from '~/components/practice/LadderIndex.astro';\n\n"
    if area:
        name = AREA_NAMES[area][0 if lang == "en" else 1]
        if lang == "en":
            intro = (f"One ladder per topic of the {name} area, in the order of the Learn sidebar. A ladder page links the topic's tiered "
                     "problem list and gathers its hot sheet, templates and solved notes.")
        else:
            intro = (f"Mỗi chủ đề thuộc lĩnh vực {name} có một thang bài, theo thứ tự của thanh bên Học. Trang thang bài dẫn tới danh sách bài "
                     "theo mức của chủ đề và gom hot sheet, template cùng các ghi chú lời giải.")
        return imp + intro + f'\n\n<LadderIndex area="{area}" />\n'
    if lang == "en":
        intro = ("A ladder page belongs to one topic: it links the topic's tiered problem list (its Practice Ladder section) "
                 "and gathers the topic's hot sheet, templates and solved notes. [All Solved Notes](../notes/) lists every "
                 "solved note on one page, and the [Problem Finder](../../docs/problem-finder/) searches every problem.")
    else:
        intro = ("Mỗi trang thang bài thuộc về một chủ đề: nó dẫn tới danh sách bài theo mức của chủ đề (mục Thang bài) và gom "
                 "hot sheet, template cùng các ghi chú lời giải của chủ đề đó. [Tất cả ghi chú lời giải](../notes/) liệt kê "
                 "mọi ghi chú trên một trang, còn [Tìm bài](../../docs/problem-finder/) tìm trong mọi bài.")
    return imp + intro + "\n\n<LadderIndex />\n"


def index_description(lang: str, area: str | None) -> str:
    if area:
        name = AREA_NAMES[area][0 if lang == "en" else 1]
        return (f"Every ladder of the {name} area, one per topic, in Learn sidebar order, with the number of solved notes."
                if lang == "en" else
                f"Mọi thang bài của lĩnh vực {name}, mỗi chủ đề một thang, theo thứ tự thanh bên Học, kèm số ghi chú lời giải.")
    return ("Index of the practice ladders: one ladder page per topic, grouped by area, with the number of ladders and "
            "solved notes." if lang == "en" else
            "Mục lục các thang bài: mỗi chủ đề một trang thang bài, xếp theo lĩnh vực, kèm số thang bài và số ghi chú lời giải.")


def planned() -> dict[Path, str]:
    """Every generated file -> its wanted content."""
    S = json.loads(STRUCTURE.read_text())["ladderPage"]
    out: dict[Path, str] = {}
    topics = {ladder_of(t): t for t in topic_routes()}
    ladders = set(topics)
    ladders |= {p.relative_to(DOCS).with_suffix("").as_posix() for p in (DOCS / "practice/ladders").glob("*/*.mdx")}
    for lad in sorted(ladders):
        en_path = DOCS / f"{lad}.mdx"
        vi_path = DOCS / "vi" / f"{lad}.mdx"
        t = topics.get(lad)
        if t:
            en_title = front((DOCS / f"{t}.mdx").read_text())["title"]
            vi_topic = DOCS / "vi" / f"{t}.mdx"
            vi_title = front(vi_topic.read_text()).get("title", en_title) if vi_topic.exists() else en_title
            en_fm = (S["title"]["en"].replace("{topic}", en_title), S["description"]["en"].replace("{topic}", en_title))
            vi_fm = (S["title"]["vi"].replace("{topic}", vi_title), S["description"]["vi"].replace("{topic}", vi_title))
        else:  # no topic page (yet): keep the current title and description
            cur_en = front(en_path.read_text()) if en_path.exists() else {}
            cur_vi = front(vi_path.read_text()) if vi_path.exists() else {}
            en_fm = (cur_en.get("title", lad), cur_en.get("description", ""))
            vi_fm = (cur_vi.get("title", en_fm[0]), cur_vi.get("description", en_fm[1]))
        en_text = page(*en_fm, LADDER_BODY)
        out[en_path] = en_text
        out[vi_path] = page(*vi_fm, LADDER_BODY, body_hash(en_text))
    for area in [None, *AREA_NAMES]:
        rel = "practice/ladders" + (f"/{area}" if area else "")
        en_path, vi_path = DOCS / f"{rel}.mdx", DOCS / "vi" / f"{rel}.mdx"
        if area and not (DOCS / "practice/ladders" / area).is_dir():
            continue
        en_title = front(en_path.read_text()).get("title") if en_path.exists() else None
        vi_title = front(vi_path.read_text()).get("title") if vi_path.exists() else None
        en_text = page(en_title or rel, index_description("en", area), index_body("en", area), searchable=not area)
        out[en_path] = en_text
        out[vi_path] = page(vi_title or en_title or rel, index_description("vi", area), index_body("vi", area), body_hash(en_text), searchable=not area)
    return out


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0], epilog=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--check", action="store_true", help="report pages that differ from the generated text; write nothing")
    a = ap.parse_args()
    plan = planned()
    bad = 0
    for path, text in sorted(plan.items()):
        cur = path.read_text() if path.exists() else None
        if cur == text:
            continue
        if a.check:
            bad += 1
            print(f"{path.relative_to(ROOT)}: {'missing' if cur is None else 'differs from the generated page'}")
        else:
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_text(text)
            bad += 1
    if a.check:
        print(f"{bad} of {len(plan)} generated ladder pages out of date" if bad else f"{len(plan)} ladder pages up to date",
              file=sys.stderr)
        return 1 if bad else 0
    print(f"wrote {bad} of {len(plan)} ladder pages", file=sys.stderr)
    return 0


if __name__ == "__main__":
    sys.exit(main())
