"""Move ProblemList `summary` props from pages into the shared store data/problem-summaries.json.

The store holds one summary per problem for the whole site (key: the problem URL), with an `en` and a `vi` text;
ProblemList shows it on every page that lists the problem. This script finds `summary: '...'` (or "...") inside the
ProblemList problem objects of the given EN pages and their VI twins, writes them into the store, and removes the prop
from the pages. A problem that already has a different text in the store is reported and left in the page.

Usage: python3 scripts/consistency/move_summaries.py [--dry-run] EN_PAGE...
"""
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
DOCS = ROOT / "web/src/content/docs"
STORE = ROOT / "data/problem-summaries.json"


def js_unescape(s):
    out, i = [], 0
    while i < len(s):
        c = s[i]
        if c == "\\" and i + 1 < len(s):
            n = s[i + 1]
            out.append({"n": "\n", "t": "\t", "\\": "\\", "'": "'", '"': '"', "`": "`"}.get(n, "\\" + n))
            i += 2
        else:
            out.append(c)
            i += 1
    return "".join(out)


def canonical(url):
    m = re.match(r"https?://([^/]+)(.*)", url.strip())
    if not m:
        return url.strip()
    return "https://" + m.group(1).lower() + (m.group(2).rstrip("/") or "/")


def read_js_string(text, i):
    """text[i] is a quote; return (decoded value, index after the closing quote)."""
    q, j, out = text[i], i + 1, []
    while text[j] != q:
        if text[j] == "\\":
            out.append(text[j:j + 2])
            j += 2
        else:
            out.append(text[j])
            j += 1
    return js_unescape("".join(out)), j + 1


def extract(path):
    """-> (new text, {url: summary}). The summary belongs to the nearest `url:` before it (same problem object)."""
    text = path.read_text()
    found, cuts = {}, []
    for m in re.finditer(r",?\s*\bsummary:\s*(?=['\"])", text):
        val, end = read_js_string(text, m.end())
        urls = list(re.finditer(r"\burl:\s*(['\"])((?:\\.|(?!\1).)*)\1", text[:m.start()]))
        if not urls:
            continue
        found[canonical(urls[-1].group(2))] = val
        cuts.append((m.start(), end))
    for st, en in reversed(cuts):
        text = text[:st] + text[en:]
    return text, found


def main():
    args = sys.argv[1:]
    dry = "--dry-run" in args
    pages = [Path(a) for a in args if a != "--dry-run"]
    store = json.loads(STORE.read_text())
    S = store["summaries"]
    for en in pages:
        en = en.resolve()
        vi = DOCS / "vi" / en.relative_to(DOCS)
        en_new, en_s = extract(en)
        vi_new, vi_s = extract(vi) if vi.exists() else ("", {})
        moved = 0
        for url in sorted(set(en_s) | set(vi_s)):
            item = S.get(url, {})
            new = {"en": en_s.get(url, item.get("en", "")), "vi": vi_s.get(url, item.get("vi", ""))}
            if item and (item.get("en") not in ("", new["en"]) or item.get("vi") not in ("", new["vi"])):
                print(f"CONFLICT {url}: store already has a different text; left in the page", file=sys.stderr)
                continue
            S[url] = {**item, **new, "updated": "2026-12-06"}
            moved += 1
        print(f"{en.relative_to(ROOT)}: {len(en_s)} EN, {len(vi_s)} VI summaries, {moved} stored")
        if not dry:
            en.write_text(en_new)
            if vi.exists():
                vi.write_text(vi_new)
    if not dry:
        store["summaries"] = dict(sorted(S.items()))
        STORE.write_text(json.dumps(store, ensure_ascii=False, indent=1) + "\n")


if __name__ == "__main__":
    main()
