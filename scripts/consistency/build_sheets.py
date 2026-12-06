"""Build one work sheet per topic for the merged pass (step 0d).

A sheet lists, for the topic page, its ladder page, its notes and its hot sheet (EN + VI): the open findings of every
check in level4-reports/merged/findings/*.jsonl, the saved statements of the problems these pages link, the
statement formula findings of those statements, and the practice-ladder problems that still need a summary.
Rules marked "choice" in rules.json are listed as pending (the teacher has not decided), not as work.

Usage: python3 -I scripts/consistency/build_sheets.py TOPIC_SLUG [HOT_SHEET_SLUG] ...
  e.g. build_sheets.py dp/knapsack-family strings/aho-corasick:aho-corasick-hot-sheet
"""
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
DOCS = ROOT / "web/src/content/docs"
MERGED = ROOT.parent / "level4-reports/merged"
FIND = MERGED / "findings"
OUT = MERGED / "sheets"


def topic_pages(slug, hot):
    area, name = slug.split("/", 1)[0], slug.rsplit("/", 1)[-1]
    tp = [p for p in DOCS.glob(f"topics/{slug}.mdx")] + [p for p in DOCS.glob(f"topics/{slug}/index.mdx")]
    cat = json.loads((ROOT / "data/problem-catalog.json").read_text())
    ladder = {e["ladder_path"] for e in cat if e["tutorial_path"] == f"topics/{slug}"}
    if not ladder:
        ladder = {f"practice/ladders/{area}/{name}"}
    pages = list(tp)
    for lp in ladder:
        pages += [DOCS / f"{lp}.mdx"] + sorted((DOCS / lp).glob("*.mdx"))
    if hot:
        pages.append(DOCS / f"notebook/{hot}.mdx")
    pages = [p for p in pages if p.exists()]
    pages += [DOCS / "vi" / p.relative_to(DOCS) for p in pages if (DOCS / "vi" / p.relative_to(DOCS)).exists()]
    return pages, tp[0] if tp else None


def main():
    rules = json.loads((ROOT / "scripts/consistency/rules.json").read_text())
    rules = rules["rules"] if isinstance(rules, dict) else rules
    choice = {r["id"] for r in rules if r.get("choice")}
    findings = []
    for f in sorted(FIND.glob("*.jsonl")):
        findings += [json.loads(l) for l in f.read_text().splitlines() if l.strip()]
    index = json.loads((ROOT / "statements/index.json").read_text())
    OUT.mkdir(parents=True, exist_ok=True)
    for arg in sys.argv[1:]:
        slug, _, hot = arg.partition(":")
        pages, tp = topic_pages(slug, hot)
        rel = {str(p.relative_to(ROOT)) for p in pages}
        docrel = {str(p.relative_to(DOCS)) for p in pages}
        stm = [e for e in index if any(pg in docrel or "vi/" + pg in docrel for pg in e.get("pages", []))]
        stm_paths = {e["path"] for e in stm}
        lines = [f"# Sheet: topics/{slug}", "", "## Pages (EN + VI)"] + [f"- {r}" for r in sorted(rel)]
        lines += ["", f"## Saved statements of linked problems ({len(stm)})"]
        lines += [f"- {e['path']} ({e.get('source','')})" for e in sorted(stm, key=lambda e: e["path"])]
        work = [x for x in findings if x["file"] in rel and x["check"].split("/")[-1] not in choice]
        pend = [x for x in findings if x["file"] in rel and x["check"].split("/")[-1] in choice]
        sf = [x for x in findings if x["check"].startswith("statements") and any(x["file"].startswith(p) for p in stm_paths)]
        lines += ["", f"## Open findings to settle ({len(work)})"]
        for x in sorted(work, key=lambda x: (x["file"], x["line"])):
            s = f" -> `{x['suggestion'][:160]}`" if x.get("suggestion") else ""
            lines.append(f"- {x['file'].replace('web/src/content/docs/','')}:{x['line']} [{x['check']}, {x['severity']}] {x['message'][:220]}{s}")
        lines += ["", f"## Statement formula findings ({len(sf)}) (write texfix.json)"]
        lines += [f"- {x['file']}: `{x['message'][:160]}` -> `{x.get('suggestion','')[:120]}`" for x in sf]
        lines += ["", f"## Pending teacher choices ({len(pend)} hits on these pages; do NOT apply)",
                  "Rules: " + ", ".join(sorted({x['check'].split('/')[-1] for x in pend}))]
        # ladder problems without a note -> need a summary
        need = []
        if tp:
            cat = json.loads((ROOT / "data/problem-catalog.json").read_text())
            noted = {e["judge_url"].rstrip("/") for e in cat}
            text = tp.read_text()
            for m in re.finditer(r"\{[^{}]*?\burl:[^{}]*\}", text):
                obj = m.group(0)
                um = re.search(r"url:\s*(['\"])((?:\\.|(?!\1).)*)\1", obj)
                nm = re.search(r"name:\s*(['\"])((?:\\.|(?!\1).)*)\1", obj)
                if um and um.group(2).rstrip("/") not in noted:
                    has = "summary:" in obj
                    need.append(f"- {nm.group(2) if nm else '?'}: {um.group(2)}" + (" (has a summary)" if has else ""))
        lines += ["", f"## ProblemList problems without a note: need a `summary` (EN + VI) ({len(need)})"] + need
        lines += ["", "## Rules", "Consistency rules (draft, majority forms): "
                  "level4-reports/merged/step-s-survey.md sections 4 (EN) and 5 (VI). Index/range conventions settled."]
        out = OUT / (slug.replace("/", "-") + ".md")
        out.write_text("\n".join(lines) + "\n")
        print(out, len(work), "findings,", len(need), "summaries,", len(stm), "statements")


if __name__ == "__main__":
    main()
