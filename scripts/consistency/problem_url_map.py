#!/usr/bin/env python3
"""Build a problem name/code -> canonical URL map from the site's own data.

Sources (all local, no network):
  data/problem-catalog.json, data/external-problem-catalog.json, data/external-problem-pools.json,
  data/cses-tasks.json, data/cses-index.json, data/usaco-index.json, data/vnoj-index.json, data/contests/*.json,
  statements/index.json (titles only), every `problems={[...]}` entry of a <ProblemList> in the MDX pages
  (judge, name, url), and every markdown link in the MDX pages whose URL is a problem page (link text = name).

A problem is identified by (judge, id) parsed from its URL (problem_id()), so the two Codeforces URL forms
(contest/741/problem/B and problemset/problem/741/B) are one problem. The canonical URL of a problem is the URL
form the site uses most for it (ties: shortest, then alphabetical).

Keys:
  ("code", judge, CODE)  e.g. ("code","CF","741B"), ("code","AtCoder","ABC258G"), ("code","Luogu","P3391"),
                         ("code","SPOJ","KQUERY"), ("code","CSES","1736"), ("code","LC","POINT_ADD_RANGE_SUM")
  ("name", judge, norm)  e.g. ("name","CSES","polynomial queries")   (norm = normalize_name())
One key can point to several problems: that is recorded as ambiguity.

Usage:
  python3 -I scripts/consistency/problem_url_map.py            # summary
  python3 -I scripts/consistency/problem_url_map.py --out map.json   # also dump the map
  python3 -I scripts/consistency/problem_url_map.py --lookup CF 741B
"""
from __future__ import annotations

import argparse
import collections
import glob
import json
import os
import re
import sys
import unicodedata

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
DOCS = os.path.join(ROOT, "web", "src", "content", "docs")

# ---------------------------------------------------------------- URL -> (judge, id)

_URL_RULES = [
    ("CF", re.compile(r"codeforces\.com/(?:contest|problemset/problem)/(\d+)/(?:problem/)?([A-Z]\d?)\b", re.I),
     lambda m: m.group(1) + m.group(2).upper()),
    ("CF", re.compile(r"codeforces\.com/gym/(\d+)/problem/([A-Z]\d?)\b", re.I),
     lambda m: "GYM" + m.group(1) + m.group(2).upper()),
    ("CF", re.compile(r"codeforces\.com/problemsets/acmsguru/problem/\d+/(\d+)", re.I),
     lambda m: "SGU" + m.group(1)),
    ("AtCoder", re.compile(r"atcoder\.jp/contests/([\w-]+)/tasks/([\w-]+)", re.I),
     lambda m: m.group(2).lower()),
    ("Luogu", re.compile(r"luogu\.com\.cn/problem/([A-Za-z]*\d+[A-Za-z0-9_]*)", re.I),
     lambda m: m.group(1).upper()),
    ("VNSPOJ", re.compile(r"vn\.spoj\.com/problems/(\w+)", re.I), lambda m: m.group(1).upper()),
    ("SPOJ", re.compile(r"(?<!vn\.)spoj\.com/problems/(\w+)", re.I), lambda m: m.group(1).upper()),
    ("CSES", re.compile(r"cses\.fi/problemset/task/(\d+)"), lambda m: m.group(1)),
    ("LC", re.compile(r"judge\.yosupo\.jp/problem/(\w+)"), lambda m: m.group(1).upper()),
    ("Kattis", re.compile(r"kattis\.com/(?:contests/\w+/)?problems/([\w.]+)", re.I), lambda m: m.group(1).upper()),
    ("USACO", re.compile(r"usaco\.org/index\.php\?page=viewproblem2?&(?:amp;)?cpid=(\d+)", re.I),
     lambda m: m.group(1)),
    ("VNOJ", re.compile(r"oj\.vnoi\.info/problem/(\w+)", re.I), lambda m: m.group(1).upper()),
    ("oj.uz", re.compile(r"oj\.uz/problem/view/(\w+)", re.I), lambda m: m.group(1).upper()),
    ("LOJ", re.compile(r"loj\.ac/(?:p|problem)/(\d+)", re.I), lambda m: m.group(1)),
    ("UOJ", re.compile(r"uoj\.ac/problem/(\d+)", re.I), lambda m: m.group(1)),
    ("QOJ", re.compile(r"qoj\.ac/problem/(\d+)", re.I), lambda m: m.group(1)),
    ("HDU", re.compile(r"acm\.hdu\.edu\.cn/showproblem\.php\?pid=(\d+)", re.I), lambda m: m.group(1)),
    ("POJ", re.compile(r"poj\.org/problem\?id=(\d+)", re.I), lambda m: m.group(1)),
    ("Timus", re.compile(r"acm\.timus\.ru/problem\.aspx\?(?:space=1&(?:amp;)?)?num=(\d+)", re.I),
     lambda m: m.group(1)),
    ("UVa", re.compile(r"onlinejudge\.org/.*?problem=(\d+)", re.I), lambda m: "ID" + m.group(1)),
    ("AOJ", re.compile(r"(?:onlinejudge|judge)\.u-aizu\.ac\.jp/(?:problems/|onlinejudge/description\.jsp\?id=)(\w+)",
                       re.I), lambda m: m.group(1).upper()),
    ("CodeChef", re.compile(r"codechef\.com/(?:\w+/)?problems/(\w+)", re.I), lambda m: m.group(1).upper()),
    ("LeetCode", re.compile(r"leetcode\.com/problems/([\w-]+)", re.I), lambda m: m.group(1).upper()),
    ("HackerRank", re.compile(r"hackerrank\.com/(?:contests/[\w-]+/)?challenges/([\w-]+)", re.I),
     lambda m: m.group(1).upper()),
    ("DMOJ", re.compile(r"dmoj\.ca/problem/(\w+)", re.I), lambda m: m.group(1).upper()),
    ("eolymp", re.compile(r"eolymp\.com/\w+/problems/(\d+)", re.I), lambda m: m.group(1)),
    ("LightOJ", re.compile(r"lightoj\.com/problem/([\w-]+)", re.I), lambda m: m.group(1).upper()),
    ("LQDOJ", re.compile(r"lqdoj\.edu\.vn/problem/(\w+)", re.I), lambda m: m.group(1).upper()),
]


def problem_id(url: str):
    """(judge, id) for a problem-page URL, else None."""
    for judge, rx, fn in _URL_RULES:
        m = rx.search(url)
        if m:
            return judge, fn(m)
    return None


def code_keys(judge: str, pid: str) -> list[str]:
    """Code spellings a page may use for the problem (upper case, no spaces)."""
    keys = [pid.upper()]
    if judge == "AtCoder":
        m = re.fullmatch(r"(abc|arc|agc|ahc)(\d+)_([a-z]\d?)", pid, re.I)
        if m:
            keys.append((m.group(1) + m.group(2) + m.group(3)).upper())
        m = re.fullmatch(r"dp_([a-z])", pid, re.I)
        if m:
            keys.append("DP" + m.group(1).upper())
        m = re.fullmatch(r"tdpc_(\w+)", pid, re.I)
        if m:
            keys.append("TDPC" + m.group(1).upper())
        m = re.fullmatch(r"practice2_([a-z])", pid, re.I)
        if m:
            keys.append("PRACTICE2" + m.group(1).upper())
    return keys


def atcoder_contest_code(url: str):
    """ABC258G from https://atcoder.jp/contests/abc258/tasks/abc258_g (contest + task letter)."""
    m = re.search(r"atcoder\.jp/contests/((?:abc|arc|agc|ahc)\d+)/tasks/(\w+?)_([a-z]\d?)\b", url, re.I)
    if m and m.group(1).lower() == m.group(2).lower():
        return (m.group(1) + m.group(3)).upper()
    if m and m.group(1).lower().startswith("abc") and m.group(2).lower().startswith("arc") and len(m.group(3)) == 1:
        return (m.group(1) + chr(ord(m.group(3)) + 2)).upper()  # abc087/tasks/arc090_b is ABC087 D (shared round)
    return None


# ---------------------------------------------------------------- names

_QUOTES = str.maketrans({"’": "'", "‘": "'", "“": '"', "”": '"', "`": "'", "–": "-",
                         "—": "-", "−": "-"})


def normalize_name(s: str) -> str:
    """Case-, quote- and punctuation-insensitive form of a name ("Arpa's weak amphitheater" -> "arpas weak amphitheater")."""
    s = unicodedata.normalize("NFKC", s).translate(_QUOTES).lower()
    s = s.replace("'", "")
    s = re.sub(r"[^\w\s]", " ", s)
    s = s.replace("_", " ")
    return re.sub(r"\s+", " ", s).strip()


_LEAD_JUDGE = re.compile(
    r"^(?:Codeforces(?:\s+Gym)?|CF|AtCoder|Luogu|SPOJ|VN\s?SPOJ|CSES|Library\s+Checker|Kattis|USACO|VNOJ|oj\.uz|LOJ|"
    r"LibreOJ|UOJ|QOJ|HDU|POJ|Timus|UVa|AOJ|CodeChef|LeetCode|HackerRank|DMOJ|E-olymp|eolymp)\b\s*[-:–]?\s*",
    re.I)


NOT_NAMES = {"chinese", "english", "easy", "hard", "medium", "easy version", "hard version", "codeforces", "atcoder",
             "translation", "statement"}


def name_variants(judge: str, pid: str, raw: str, tiers: bool = False) -> list:
    """Plain names hidden in a label such as '242E - XOR on Segment', 'P3391 文艺平衡树 (Literary Balanced Tree)'.
    Tier 1: the label without judge word and leading code; tier 2: parts of it (paren stripped, gloss, ' / ' split).
    Returns names, or (name, tier) pairs with tiers=True."""
    out = {}
    s = unicodedata.normalize("NFKC", raw).strip()
    if not s or s.startswith("http"):
        return []
    s = _LEAD_JUDGE.sub("", s).strip()
    cands = [(s, 1)]
    # strip a leading code: '242E - ', 'P3391 ', 'ABC258 G - ', 'KQUERY - '
    m = re.match(r"^(?:[A-Z]\d?(?=\s*[-.:]\s)|[A-Z]{2,4}\s?\d{2,4}\s?[A-Ha-h]\d?|\d{1,4}\s?[A-Z]\d?|P\d{4,5}|[A-Z][A-Z0-9_]{2,}|#?\d+)"
                 r"\s*(?:[-:–.]\s*|\s+)(.+)$", s)
    if m:
        cands.append((m.group(1), 1))
    for c, _ in list(cands):
        m = re.match(r"^(.*?)\s*\(([^()]+)\)\s*$", c)
        if m:
            cands.append((m.group(1), 2))  # 'Name (easy version)' -> 'Name' (often shared by E1/E2)
            # '文艺平衡树 (Literary Balanced Tree)': the English gloss is a name too
            if re.search(r"[\u3040-\u9fff]", m.group(1)) and re.search(r"[A-Za-z]", m.group(2)):
                cands.append((m.group(2), 2))
        if " / " in c:
            cands.extend((x, 2) for x in c.split(" / "))
    for c, t in cands:
        n = normalize_name(c)
        if n and (n not in out or out[n] > t):
            out[n] = t
    items = sorted(out.items(), key=lambda kv: kv[1])
    return items if tiers else [n for n, _ in items]


# ---------------------------------------------------------------- collection

class ProblemMap:
    def __init__(self):
        self.url_votes = collections.defaultdict(collections.Counter)  # (judge,id) -> url -> count
        self.names = collections.defaultdict(set)  # (judge,id) -> display names
        self.keys = collections.defaultdict(set)  # key -> {(judge,id)}
        self.key_sources = collections.defaultdict(set)  # key -> {source tag}

    def add(self, url: str, name: str | None, source: str, judge_hint: str | None = None):
        url = (url or "").strip()
        pid = problem_id(url) if url else None
        if not pid:
            return
        judge, ident = pid
        self.url_votes[pid][url] += 1
        for c in code_keys(judge, ident):
            self._key(("code", judge, c), pid, source)
        if judge == "AtCoder":
            c = atcoder_contest_code(url)
            if c:
                self._key(("code", judge, c), pid, source)
        if judge == "LC":
            self._key(("name", judge, normalize_name(ident)), pid, source)
        if name:
            self.names[pid].add(name.strip())
            for n, tier in name_variants(judge, ident, name, tiers=True):
                if len(n) < 2 or n in NOT_NAMES:
                    continue
                self._key(("name" if tier == 1 else "name2", judge, n), pid, source)
                # a bare code used as a name ('KQUERY', 'ITLAZY') also works as a (weaker) code key
                if re.fullmatch(r"[a-z0-9 ]+", n) and " " not in n and re.search(r"\d|^[a-z]{4,}$", n) and \
                        judge in ("SPOJ", "VNSPOJ", "VNOJ", "oj.uz", "Kattis") and name.strip().upper() == name.strip():
                    self._key(("code2", judge, n.upper()), pid, source)

    def _key(self, key, pid, source):
        self.keys[key].add(pid)
        self.key_sources[key].add(source)

    def canonical_url(self, pid) -> str:
        votes = self.url_votes[pid]
        return sorted(votes.items(), key=lambda kv: (-kv[1], len(kv[0]), kv[0]))[0][0]

    def lookup(self, key):
        """List of (judge,id) for a key. ("code", j, c) and ("name", j, n) fall back to the weaker tier
        ("code2" / "name2": codes and names read from labels or parts of labels) only when the strong tier is empty."""
        hit = self.keys.get(key)
        if not hit and key[0] in ("code", "name"):
            hit = self.keys.get((key[0] + "2",) + tuple(key[1:]))
        return sorted(hit or ())

    def ambiguous(self):
        return {k: v for k, v in self.keys.items() if len(v) > 1}

    def max_name_tokens(self):
        return max((len(k[2].split()) for k in self.keys if k[0] == "name"), default=1)


def _load(path):
    with open(path, encoding="utf-8") as f:
        return json.load(f)


PL_ENTRY = re.compile(r"\{[^{}]*?\burl:\s*(['\"])(?P<url>.*?)\1[^{}]*?\}", re.S)
PL_FIELD = lambda f: re.compile(r"\b" + f + r":\s*(['\"])((?:\\.|(?!\1).)*)\1", re.S)
PL_NAME = PL_FIELD("name")
MD_LINK = re.compile(r"(?<!!)\[([^\]\n]+)\]\((https?://[^)\s]+)\)")


def build(root: str = ROOT, include_pages: bool = True) -> ProblemMap:
    pm = ProblemMap()
    d = os.path.join(root, "data")
    for x in _load(os.path.join(d, "problem-catalog.json")):
        pm.add(x.get("judge_url", ""), x.get("title"), "problem-catalog")
        if x.get("full_title") and x.get("full_title") != x.get("title"):
            pm.add(x.get("judge_url", ""), x.get("full_title"), "problem-catalog")
    for x in _load(os.path.join(d, "external-problem-catalog.json")):
        pm.add(x.get("url", ""), x.get("title"), "external-problem-catalog")
    for lst in _load(os.path.join(d, "external-problem-pools.json")).values():
        for x in lst:
            pm.add(x.get("url", ""), x.get("title"), "external-problem-pools")
    for tid, x in _load(os.path.join(d, "cses-tasks.json"))["tasks"].items():
        pm.add(f"https://cses.fi/problemset/task/{tid}", x.get("name"), "cses-tasks")
    for x in _load(os.path.join(d, "cses-index.json"))["tasks"]:
        pm.add(x.get("url") or f"https://cses.fi/problemset/task/{x['id']}", x.get("name"), "cses-index")
    u = _load(os.path.join(d, "usaco-index.json"))
    for x in u["contests"]["problems"]:
        pm.add(f"https://usaco.org/index.php?page=viewproblem2&cpid={x['cpid']}", x.get("name"), "usaco-index")
    for x in _load(os.path.join(d, "vnoj-index.json"))["problems"]:
        for n in x.get("names", []):
            pm.add(x["url"], n, "vnoj-index")
        pm.add(x["url"], None, "vnoj-index")
    for f in sorted(glob.glob(os.path.join(d, "contests", "*.json"))):
        tag = "contests/" + os.path.basename(f)
        for x in _load(f).get("problems", []):
            links = x.get("links", {})
            urls = [links.get("judge")] if links.get("judge") else []
            for mi in x.get("mirrors", []) or []:
                if mi.get("url"):
                    urls.append(mi["url"])
            for url in urls:
                pm.add(url, x.get("name"), tag)
                if x.get("gloss"):
                    pm.add(url, x["gloss"], tag)
    sidx = os.path.join(root, "statements", "index.json")
    if os.path.exists(sidx):
        for x in _load(sidx):
            pm.add(x.get("source", ""), x.get("title") or None, "statements-index")
    if include_pages:
        for f in sorted(glob.glob(os.path.join(DOCS, "**", "*.mdx"), recursive=True)):
            with open(f, encoding="utf-8") as fh:
                t = fh.read()
            rel = os.path.relpath(f, root)
            for m in re.finditer(r"problems=\{\[(.*?)\]\}", t, re.S):
                for e in PL_ENTRY.finditer(m.group(1)):
                    nm = PL_NAME.search(e.group(0))
                    name = nm.group(2).replace("\\'", "'").replace('\\"', '"') if nm else None
                    pm.add(e.group("url"), name, "ProblemList")
            for m in MD_LINK.finditer(t):
                txt, url = m.groups()
                if problem_id(url):
                    txt = re.sub(r"[*_`]", "", txt)
                    pm.add(url, None if txt.startswith("http") else txt, "md-link")
    return pm


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__.split("\n\n")[0],
                                 formatter_class=argparse.RawDescriptionHelpFormatter, epilog=__doc__)
    ap.add_argument("--out", help="write the map (keys -> canonical URLs, ambiguity) as JSON")
    ap.add_argument("--lookup", nargs=2, metavar=("JUDGE", "CODE_OR_NAME"), help="look one key up")
    a = ap.parse_args()
    pm = build()
    if a.lookup:
        j, v = a.lookup
        for kind, val in (("code", v.upper().replace(" ", "")), ("name", normalize_name(v))):
            for pid in pm.lookup((kind, j, val)):
                print(kind, pid, pm.canonical_url(pid), sorted(pm.names[pid])[:3])
        return 0
    amb = pm.ambiguous()
    by_judge = collections.Counter(p[0] for p in pm.url_votes)
    print(f"problems: {len(pm.url_votes)}  keys: {len(pm.keys)}  ambiguous keys: {len(amb)}")
    print("problems per judge:", dict(sorted(by_judge.items(), key=lambda kv: -kv[1])))
    if a.out:
        out = {
            "problems": {f"{j}:{i}": {"url": pm.canonical_url((j, i)), "names": sorted(pm.names[(j, i)])}
                         for (j, i) in sorted(pm.url_votes)},
            "keys": {f"{k[0]}|{k[1]}|{k[2]}": [f"{j}:{i}" for j, i in sorted(v)] for k, v in sorted(pm.keys.items())},
            "ambiguous": {f"{k[0]}|{k[1]}|{k[2]}": [pm.canonical_url(p) for p in sorted(v)]
                          for k, v in sorted(amb.items())},
        }
        with open(a.out, "w", encoding="utf-8") as f:
            json.dump(out, f, ensure_ascii=False, indent=1, sort_keys=True)
            f.write("\n")
        print("wrote", a.out)
    return 0


if __name__ == "__main__":
    sys.exit(main())
