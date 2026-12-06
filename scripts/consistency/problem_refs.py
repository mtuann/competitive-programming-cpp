"""Problem links on site pages and their saved statements.

Shared by build_sheets.py (the "Referenced problems" part of a sheet) and prefetch_round.py (statements to fetch
before a step-1 round). A problem is identified by (judge, id) through problem_url_map.problem_id, so different URL
forms of one problem (contest/1326/problem/D1, problemset/problem/1326/D1) match the same saved statement.

Usage (stand-alone): python3 -I scripts/consistency/problem_refs.py PAGE.mdx ...   # one line per problem link
"""
import json
import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from problem_url_map import problem_id  # noqa: E402

ROOT = Path(__file__).resolve().parents[2]
DOCS = ROOT / "web/src/content/docs"
URL = re.compile(r"https?://[^\s)\]'\"`<>|]+")
EXTRA = [  # URL forms problem_url_map does not cover
    ("UVa", re.compile(r"onlinejudge\.org/external/\d+/(\d+)\.pdf", re.I), lambda m: "PDF" + m.group(1)),
    ("QOJ", re.compile(r"qoj\.ac/contest/\d+/problem/(\d+)", re.I), lambda m: m.group(1)),
]
# judges whose pages are behind Cloudflare: fetched by the main session in Chrome
CHROME = {"CF", "VNOJ", "SPOJ", "VNSPOJ", "QOJ"}
# fetch command for the others (scripts/statement_cache)
DIRECT = {"CSES": "fetch_judges.py cses", "AtCoder": "fetch_judges.py atcoder", "Kattis": "fetch_judges.py kattis",
          "Luogu": "fetch_judges.py luogu", "LC": "fetch_judges.py librarychecker", "USACO": "fetch_more.py usaco:",
          "HDU": "fetch_more.py hdu:", "POJ": "fetch_more.py poj:", "Timus": "fetch_more.py timus:",
          "UOJ": "fetch_more.py uoj:", "LOJ": "fetch_more.py loj:", "AOJ": "fetch_more.py aoj:",
          "LeetCode": "fetch_more.py leetcode:", "HackerRank": "fetch_more.py hackerrank:",
          "CodeChef": "fetch_more.py codechef:", "UVa": "fetch_more.py uva:"}


def pid(url):
    for judge, rx, fn in EXTRA:
        m = rx.search(url)
        if m:
            return judge, fn(m)
    return problem_id(url)


def statement_map():
    """(judge, id) -> statement folder (repo-relative) for every saved statement."""
    out = {}
    for e in json.loads((ROOT / "statements/index.json").read_text()):
        k = pid(e.get("source", ""))
        if k:
            out.setdefault(k, e["path"])
    return out


UVA_NUM = re.compile(r"(?:UVa\s*\[?|name:\s*['\"])(\d{3,5})\b")
_uva_ids = None


def uva_numbers():
    """UVa internal problem= id -> problem number, read from link texts / names on every page (the URL has only the id)."""
    global _uva_ids
    if _uva_ids is None:
        _uva_ids = {}
        for p in DOCS.rglob("*.mdx"):
            for line in p.read_text().splitlines():
                if "problem=" not in line:
                    continue
                for m in re.finditer(r"onlinejudge\.org/[^\s)'\"]*?problem=(\d+)", line):
                    nums = UVA_NUM.findall(line[:m.start()])
                    if nums:
                        _uva_ids.setdefault("ID" + m.group(1), nums[-1])
    return _uva_ids


def problem_links(pages):
    """[(page repo-relative, line, url, (judge, id))] for every problem-page URL on the pages, in order.
    UVa links by internal id are mapped to ("UVa", "PDF<number>") when a page names the number."""
    res = []
    for p in pages:
        p = Path(p)
        for n, line in enumerate(p.read_text().splitlines(), 1):
            for u in URL.findall(line):
                k = pid(u)
                if k and k[0] == "UVa" and k[1].startswith("ID") and k[1] in uva_numbers():
                    k = ("UVa", "PDF" + uva_numbers()[k[1]])
                if k:
                    res.append((str(p.resolve().relative_to(ROOT)), n, u, k))
    return res


def main():
    if len(sys.argv) < 2 or sys.argv[1] in ("-h", "--help"):
        print(__doc__)
        return
    smap = statement_map()
    for page, line, url, k in problem_links(sys.argv[1:]):
        print(f"{page}:{line}\t{k[0]} {k[1]}\t{smap.get(k, 'NO STATEMENT')}\t{url}")


if __name__ == "__main__":
    main()
