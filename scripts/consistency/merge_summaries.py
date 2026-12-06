"""Merge the problem summaries step-1 agents wrote into the shared store data/problem-summaries.json.

Each agent writes data/summaries-incoming/<area>-<topic>.json (git-ignored) as
{"<problem URL>": {"en": "...", "vi": "..."}}. This script canonicalizes the URLs (https, lower-case host, no trailing
slash), checks that both texts are present and that every $...$ formula renders with KaTeX (node + web/node_modules/
katex), and adds the summaries to the store. A URL the store already has with a different text is reported as a
conflict and left unchanged. Merged files move to data/summaries-incoming/merged/.

Usage: python3 scripts/consistency/merge_summaries.py [--dry-run] [--date YYYY-MM-DD]
"""
import argparse
import datetime
import json
import re
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
STORE = ROOT / "data/problem-summaries.json"
INBOX = ROOT / "data/summaries-incoming"
KATEX = """
const katex = require(process.argv[1] + '/web/node_modules/katex');
const items = JSON.parse(require('fs').readFileSync(0, 'utf8'));
const bad = [];
for (const [k, t] of items) {
  for (const m of t.matchAll(/\\$\\$([^$]+)\\$\\$|\\$([^$\\n]+)\\$/g)) {
    try { katex.renderToString(m[1] || m[2], {throwOnError: true, strict: 'ignore', displayMode: !!m[1]}); }
    catch (e) { bad.push(k + ': ' + (m[1] || m[2]) + ' -> ' + e.message.split('\\n')[0]); }
  }
}
console.log(JSON.stringify(bad));
"""


def canonical(url):
    m = re.match(r"https?://([^/]+)(.*)", url.strip())
    if not m:
        return url.strip()
    return "https://" + m.group(1).lower() + (m.group(2).rstrip("/") or "/")


def main():
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    ap.add_argument("--dry-run", action="store_true")
    ap.add_argument("--date", default=datetime.date.today().isoformat())
    a = ap.parse_args()
    store = json.loads(STORE.read_text())
    S = store["summaries"]
    files = sorted(INBOX.glob("*.json"))
    new, problems = {}, []
    for f in files:
        try:
            data = json.loads(f.read_text())
        except json.JSONDecodeError as e:
            problems.append(f"{f.name}: not valid JSON ({e})")
            continue
        for url, v in data.items():
            u = canonical(url)
            if not (isinstance(v, dict) and v.get("en", "").strip() and v.get("vi", "").strip()):
                problems.append(f"{f.name}: {u}: needs both en and vi")
                continue
            old = S.get(u)
            if old and (old.get("en"), old.get("vi")) != (v["en"], v["vi"]):
                problems.append(f"{f.name}: {u}: CONFLICT, the store already has a different text (left unchanged)")
                continue
            new[u] = {"en": v["en"].strip(), "vi": v["vi"].strip(), "updated": a.date}
    items = [[f"{u} [{lang}]", v[lang]] for u, v in new.items() for lang in ("en", "vi")]
    r = subprocess.run(["node", "-e", KATEX, str(ROOT)], input=json.dumps(items), capture_output=True, text=True)
    bad = json.loads(r.stdout or "[]") if r.returncode == 0 else [f"katex check failed: {r.stderr[:200]}"]
    problems += [f"KaTeX: {b}" for b in bad]
    bad_urls = {b.split(" [")[0].removeprefix("KaTeX: ") for b in problems if b.startswith("KaTeX: ")}
    ok = {u: v for u, v in new.items() if u not in bad_urls}
    print(f"{len(files)} files, {len(new)} summaries read, {len(ok)} to merge, {len(problems)} problems")
    for p in problems:
        print("  " + p)
    if a.dry_run:
        return
    S.update(ok)
    store["summaries"] = dict(sorted(S.items()))
    STORE.write_text(json.dumps(store, ensure_ascii=False, indent=1) + "\n")
    done = INBOX / "merged"
    done.mkdir(exist_ok=True)
    if not bad_urls:
        for f in files:
            f.rename(done / f.name)
    else:
        print("files with KaTeX problems were kept in the inbox; fix them and run again")


if __name__ == "__main__":
    sys.exit(main())
