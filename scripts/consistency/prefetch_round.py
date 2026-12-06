"""Statements to fetch before a step-1 round (main session, script only).

For the pages of the given topics (topic page, ladder, notes, hot sheet; EN + VI, same as build_sheets.py) it lists:
1. problem links without a saved statement, split into
   - direct judges: the fetch command (scripts/statement_cache/fetch_judges.py / fetch_more.py); --fetch runs them;
   - Cloudflare judges (Codeforces, VNOJ, SPOJ, VN SPOJ, QOJ): the list for Claude in Chrome (README "How it is filled");
   - judges without a fetcher: fetch by hand or describe in the report;
2. problem names the link script could not resolve (findings/links.jsonl unmatched / ambiguous) that are not yet in
   findings/links-resolved.csv: identify them (judge + id) before the round, or leave them to the agent.
After fetching, normalize every statement (README "Normalize every statement you save") and run build_index.py.

Usage: python3 -I scripts/consistency/prefetch_round.py [--fetch] TOPIC_SLUG[:HOT_SHEET_SLUG] ...
  e.g. prefetch_round.py dp/interval-dp graphs/two-sat strings/aho-corasick:aho-corasick-hot-sheet
"""
import csv
import json
import subprocess
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from build_sheets import FIND, topic_pages  # noqa: E402
from problem_refs import CHROME, DIRECT, ROOT, problem_links, statement_map  # noqa: E402


def main():
    args = sys.argv[1:]
    if not args or args[0] in ("-h", "--help"):
        print(__doc__)
        return
    fetch = "--fetch" in args
    topics = [a for a in args if a != "--fetch"]
    pages = []
    for t in topics:
        slug, _, hot = t.partition(":")
        pages += topic_pages(slug, hot)[0]
    smap = statement_map()
    missing = {}
    for page, line, url, k in problem_links(pages):
        if k not in smap:
            missing.setdefault(k, (url, f"{page.replace('web/src/content/docs/', '')}:{line}"))
    direct, chrome, other = {}, [], []
    for k, (url, at) in sorted(missing.items()):
        if k[0] in CHROME:
            chrome.append(f"- {k[0]} {k[1]}: {url} ({at})")
        elif k[0] in DIRECT:
            cmd = DIRECT[k[0]]
            pid = k[1].removeprefix("PDF").lower() if k[0] in ("UVa", "LC", "Kattis", "AtCoder", "LeetCode", "HackerRank") else k[1]
            direct.setdefault(cmd, []).append(pid)
        else:
            other.append(f"- {k[0]} {k[1]}: {url} ({at})")
    print(f"# Pre-fetch for {len(topics)} topics, {len(pages)} pages: {len(missing)} problems without a statement\n")
    print(f"## Direct fetch ({sum(len(v) for v in direct.values())})")
    cmds = []
    for cmd, ids in direct.items():
        script, _, judge = cmd.partition(" ")
        argv = ([judge] + ids) if not judge.endswith(":") else [judge + i for i in ids]
        cmds.append(["python3", "-I", f"scripts/statement_cache/{script}"] + argv)
        print("  " + " ".join(cmds[-1]))
    print(f"\n## Claude in Chrome ({len(chrome)})", *chrome, sep="\n")
    print(f"\n## No fetcher ({len(other)})", *other, sep="\n")
    rel = {str(p.relative_to(ROOT)) for p in pages}
    resolved = set()
    rp = FIND / "links-resolved.csv"
    if rp.exists():
        resolved = {r["mention"].lower() for r in csv.DictReader(rp.open())}
    names = []
    lp = FIND / "links.jsonl"
    if lp.exists():
        for l in lp.read_text().splitlines():
            x = json.loads(l)
            if x["file"] in rel and ("unmatched" in x["check"] or "ambiguous" in x["check"]):
                mention = x["message"].split("'")[1] if "'" in x["message"] else x["message"]
                if not any(mention.lower() in r for r in resolved):
                    names.append(f"- {x['file'].replace('web/src/content/docs/', '')}:{x['line']} {x['message'][:160]}")
    print(f"\n## Unresolved problem names ({len(names)})", *names, sep="\n")
    if fetch:
        for c in cmds:
            print("\n$ " + " ".join(c), flush=True)
            subprocess.run(c, cwd=ROOT, check=False)
        print("\nNow normalize each new statement (README) and run python3 -I scripts/statement_cache/build_index.py")


if __name__ == "__main__":
    main()
