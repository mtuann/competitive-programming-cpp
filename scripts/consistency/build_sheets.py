"""Build one work sheet per topic for the merged pass (step 0d).

A sheet lists, for the topic page, its ladder page, its notes and its hot sheet (EN + VI):
- every problem the pages link, with its saved statement folder (or NO STATEMENT: fetch it first);
- problem names already identified by hand (findings/links-resolved.csv) that the pages still need to link;
- the open findings of every check in level4-reports/merged/findings/*.jsonl (C1-C10 are decided: their remaining
  review hits are work too; line numbers of older findings may have moved a little);
- statement formula findings of those statements;
- ProblemList problems without a note and without a summary in data/problem-summaries.json;
- references cited on the pages, when data/references.json exists (reference store, task 7).

Usage: python3 -I scripts/consistency/build_sheets.py TOPIC_SLUG [HOT_SHEET_SLUG] ...
  e.g. build_sheets.py dp/knapsack-family strings/aho-corasick:aho-corasick-hot-sheet
"""
import csv
import json
import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from problem_refs import problem_links, statement_map  # noqa: E402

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


def canonical(url):
    m = re.match(r"https?://([^/]+)(.*)", url.strip())
    if not m:
        return url.strip()
    return "https://" + m.group(1).lower() + (m.group(2).rstrip("/") or "/")


def main():
    if len(sys.argv) < 2 or sys.argv[1] in ("-h", "--help"):
        print(__doc__)
        return
    findings = []
    for f in sorted(FIND.glob("*.jsonl")):
        findings += [json.loads(l) for l in f.read_text().splitlines() if l.strip()]
    resolved = []
    rp = FIND / "links-resolved.csv"
    if rp.exists():
        resolved = list(csv.DictReader(rp.open()))
    store = json.loads((ROOT / "data/problem-summaries.json").read_text())["summaries"]
    refs_path = ROOT / "data/references.json"
    refs = json.loads(refs_path.read_text()) if refs_path.exists() else None
    smap = statement_map()
    cat = json.loads((ROOT / "data/problem-catalog.json").read_text())
    noted = {canonical(e["judge_url"]) for e in cat}
    OUT.mkdir(parents=True, exist_ok=True)
    for arg in sys.argv[1:]:
        slug, _, hot = arg.partition(":")
        pages, tp = topic_pages(slug, hot)
        rel = {str(p.relative_to(ROOT)) for p in pages}
        docrel = {str(p.relative_to(DOCS)) for p in pages}
        lines = [f"# Sheet: topics/{slug}", "", "## Pages (EN + VI)"] + [f"- {r}" for r in sorted(rel)]

        # referenced problems -> statements
        probs = {}
        for page, line, url, k in problem_links(pages):
            probs.setdefault(k, {"url": url, "at": []})["at"].append(f"{page.replace('web/src/content/docs/', '')}:{line}")
        missing = [k for k in probs if k not in smap]
        lines += ["", f"## Referenced problems ({len(probs)}; {len(missing)} without a saved statement)",
                  "Read each statement once; check every sentence that uses the problem against it."]
        for k in sorted(probs, key=lambda k: (k not in missing, k)):
            v = probs[k]
            where = ", ".join(v["at"][:3]) + (f" (+{len(v['at']) - 3})" if len(v["at"]) > 3 else "")
            lines.append(f"- {k[0]} {k[1]}: {smap.get(k, '**NO STATEMENT**')} | {v['url']} | {where}")

        # names identified by hand, still to link
        res = [r for r in resolved if r.get("page") and any(r["page"].strip("/") in d for d in docrel)]
        lines += ["", f"## Problem names identified, still to link ({len(res)}) (findings/links-resolved.csv)"]
        lines += [f"- {r['mention']} ({r['page']}): {r['url']} | statement {r['statement']} | {r['action_for_step1']}" for r in res]

        work = [x for x in findings if x["file"] in rel]
        stm_paths = {smap[k] for k in probs if k in smap}
        sf = [x for x in findings if x["check"].startswith("statement") and any(x["file"].startswith(p) for p in stm_paths)]
        lines += ["", f"## Open findings to settle ({len(work)})"]
        for x in sorted(work, key=lambda x: (x["file"], x["line"])):
            s_ = f" -> `{x['suggestion'][:160]}`" if x.get("suggestion") else ""
            lines.append(f"- {x['file'].replace('web/src/content/docs/', '')}:{x['line']} [{x['check']}, {x['severity']}] {x['message'][:220]}{s_}")
        lines += ["", f"## Statement formula findings ({len(sf)}) (write texfix.json)"]
        lines += [f"- {x['file']}: `{x['message'][:160]}` -> `{x.get('suggestion', '')[:120]}`" for x in sf]

        # ProblemList problems without a note -> need a summary in the store
        need = []
        for page in [p for p in pages if "/vi/" not in str(p)]:
            text = page.read_text()
            for m in re.finditer(r"\{[^{}]*?\burl:[^{}]*\}", text):
                obj = m.group(0)
                um = re.search(r"url:\s*(['\"])((?:\\.|(?!\1).)*)\1", obj)
                nm = re.search(r"name:\s*(['\"])((?:\\.|(?!\1).)*)\1", obj)
                if not um:
                    continue
                u = canonical(um.group(2))
                if u in noted:
                    continue
                st = store.get(u, {})
                if st.get("en") and st.get("vi"):
                    continue
                miss = "EN + VI" if not st else ("EN" if not st.get("en") else "VI")
                need.append(f"- {nm.group(2) if nm else '?'}: {um.group(2)} (missing {miss}; {page.relative_to(DOCS)})")
        need = sorted(set(need))
        lines += ["", f"## ProblemList problems without a note and without a stored summary ({len(need)})",
                  "Write the summary into data/problem-summaries.json (key: the URL), not into the page."] + need

        if refs is not None:
            items = refs.get("references", refs) if isinstance(refs, dict) else refs
            cited = [r for r in items if any(pg in docrel for pg in r.get("pages", []))]
            lines += ["", f"## References cited ({len(cited)}) (data/references.json)"]
            lines += [f"- {r.get('key', '?')}: {r.get('status', 'unverified')} | {r.get('source', '')}" for r in cited]
        else:
            lines += ["", "## References cited", "The reference store is not built yet: check each cited paper, book, theorem "
                      "attribution, web article and contest source the pages name, as the brief says."]
        lines += ["", "## Rules", "web/src/content/docs/docs/authoring/topic-review-standard.mdx, section Consistency Rules "
                  "(VI: Quy tắc nhất quán). Index/range conventions settled."]
        out = OUT / (slug.replace("/", "-") + ".md")
        out.write_text("\n".join(lines) + "\n")
        print(out, f"{len(work)} findings, {len(need)} summaries, {len(probs)} problems ({len(missing)} missing), {len(res)} to link")


if __name__ == "__main__":
    main()
