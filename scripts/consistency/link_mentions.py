#!/usr/bin/env python3
"""Find problem names that the MDX prose mentions without a link, and propose the link.

A mention is a judge word followed by a problem code or name ("CSES Polynomial Queries", "CF 1608B",
"Codeforces 741B Arpa's weak amphitheater", "AtCoder ABC 258 G", "Luogu P3391", "SPOJ KQUERY",
"Library Checker point_add_range_sum", "USACO 2019 December Gold Name", ...), or a self-identifying code
without a judge word (ABC258 G, ARC117 C, P3391 when the site knows it). Matches are looked up in the map of
problem_url_map.py (the site's own data); nothing is fetched.

Scanned: EN and VI pages under web/src/content/docs. Skipped: front matter, headings, fenced and inline code,
math, existing links (text and URL), bare URLs, JSX/HTML tags and their props, MDX expressions, comments,
import/export lines. Markdown tables are scanned.

Only the FIRST mention of a problem per section (H2/H3) is linked, only when no link to the same problem is
already in that section, and never the note page's own problem. Style (measured on the site, prose links to
problem pages: judge word outside the link 692, inside 249, no judge word 596): the judge word stays outside,
the code and/or name is the link text:  CSES [Polynomial Queries](url), CF [1608B Build the Permutation](url),
AtCoder [ABC258 G](url), Luogu [P3391](url), USACO 2019 December Gold [Name](url).

Findings (COMMON.md format) -> level4-reports/merged/findings/links.jsonl
  fix     exact unique match; suggestion = the full new line (all fixes of that line applied)
  review  unmatched (no URL in the site's data) or ambiguous (candidates in the message)
Unmatched summary -> level4-reports/merged/findings/links-unmatched.csv (one row per problem, pages count).

Usage:
  python3 -I scripts/consistency/link_mentions.py                 # dry run over all pages, write findings
  python3 -I scripts/consistency/link_mentions.py --stats         # also print counts per area and EN/VI
  python3 -I scripts/consistency/link_mentions.py --only PATH...  # dry run on some pages (no findings written)
  python3 -I scripts/consistency/link_mentions.py --write FILE... # apply the fix suggestions to these files
"""
from __future__ import annotations

import argparse
import collections
import csv
import glob
import io
import json
import os
import re
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import problem_url_map as pmap  # noqa: E402

ROOT = pmap.ROOT
DOCS = pmap.DOCS
FINDINGS = os.path.abspath(os.path.join(ROOT, "..", "level4-reports", "merged", "findings"))
CHECK = "links"

# ---------------------------------------------------------------- masking


def _blank(s: str) -> str:
    return re.sub(r"[^\n]", " ", s)


def mask_text(src: str) -> str:
    """Return src with every non-prose character replaced by a space (same length, same line breaks)."""
    out = list(src)
    n = len(src)

    def kill(a, b):
        for i in range(a, b):
            if out[i] != "\n":
                out[i] = " "

    m = re.match(r"\A---\n.*?\n---\n", src, re.S)
    if m:
        kill(0, m.end())
    for m in re.finditer(r"^([ \t]*)(```+|~~~+).*?^[ \t]*\2[^\n]*$", src, re.S | re.M):
        kill(m.start(), m.end())
    for m in re.finditer(r"<!--.*?-->|\{/\*.*?\*/\}", src, re.S):
        kill(m.start(), m.end())
    for m in re.finditer(r"^(?:import|export)\b[^\n]*$", src, re.M):
        kill(m.start(), m.end())
    for m in re.finditer(r"^[ \t]*#{1,6}[ \t][^\n]*$", src, re.M):
        kill(m.start(), m.end())
    cur = "".join(out)
    for m in re.finditer(r"(`+)(?!`).+?(?<!`)\1(?!`)", cur, re.S):
        if "\n\n" not in m.group(0):
            kill(m.start(), m.end())
    cur = "".join(out)
    # math
    i = 0
    while i < n:
        c = cur[i]
        if c == "\\":
            i += 2
            continue
        if c == "$":
            if cur.startswith("$$", i):
                j = cur.find("$$", i + 2)
                if j == -1:
                    break
                kill(i, j + 2)
                i = j + 2
                continue
            j = i + 1
            while j < n and cur[j] != "$" and not cur.startswith("\n\n", j):
                j += 2 if cur[j] == "\\" else 1
            if j < n and cur[j] == "$":
                kill(i, j + 1)
                i = j + 1
                continue
        i += 1
    cur = "".join(out)
    # JSX / HTML tags (with props, which may span lines and contain braces and strings) and MDX expressions
    i = 0
    while i < n:
        c = cur[i]
        if c == "<" and i + 1 < n and (cur[i + 1].isalpha() or cur[i + 1] in "/!"):
            j, depth, q = i + 1, 0, None
            while j < n:
                ch = cur[j]
                if q:
                    if ch == "\\":
                        j += 1
                    elif ch == q:
                        q = None
                elif ch in "'\"`" and (depth > 0 or cur[j - 1] == "="):
                    q = ch
                elif ch == "{":
                    depth += 1
                elif ch == "}":
                    depth -= 1
                elif ch == ">" and depth <= 0:
                    break
                j += 1
            kill(i, min(j + 1, n))
            i = j + 1
            continue
        if c == "{":
            j, depth = i, 0
            while j < n:
                if cur[j] == "{":
                    depth += 1
                elif cur[j] == "}":
                    depth -= 1
                    if depth == 0:
                        break
                j += 1
            kill(i, min(j + 1, n))
            i = j + 1
            continue
        i += 1
    cur = "".join(out)
    # links and images: [text](url), [text][ref], reference definitions, bare URLs
    for m in re.finditer(r"!?\[(?:[^\[\]\n]|\[[^\[\]\n]*\])*\]\([^()\s]*(?:\([^()\s]*\)[^()\s]*)*(?:\s+\"[^\"]*\")?\)", cur):
        kill(m.start(), m.end())
    cur = "".join(out)
    for m in re.finditer(r"\[[^\[\]\n]+\]\[[^\]\n]*\]|^\s*\[[^\]\n]+\]:\s*\S+.*$|https?://\S+", cur, re.M):
        kill(m.start(), m.end())
    return "".join(out)


# ---------------------------------------------------------------- mention grammar

JUDGE_WORDS = [  # (judge in the map, regex); order matters (longer first)
    ("CF", r"Codeforces\s+Gym|Codeforces|CF"),
    ("AtCoder", r"AtCoder"),
    ("Luogu", r"Luogu"),
    ("VNSPOJ", r"VN\s?SPOJ"),
    ("SPOJ", r"SPOJ"),
    ("CSES", r"CSES"),
    ("LC", r"Library\s+Checker|Yosupo(?:\s+Judge)?"),
    ("Kattis", r"(?:Open\s+)?Kattis"),
    ("USACO", r"USACO"),
    ("VNOJ", r"VNOJ"),
    ("oj.uz", r"oj\.uz"),
    ("LOJ", r"LibreOJ|LOJ"),
    ("UOJ", r"UOJ"), ("QOJ", r"QOJ"), ("HDU", r"HDU"), ("POJ", r"POJ"), ("Timus", r"Timus"),
    ("UVa", r"UVa|UVA"), ("AOJ", r"AOJ"), ("CodeChef", r"CodeChef"), ("LeetCode", r"LeetCode"),
    ("HackerRank", r"HackerRank"), ("DMOJ", r"DMOJ"), ("eolymp", r"E-olymp|eolymp"),
]
JUDGE_RX = re.compile(r"(?<![\w./-])(?P<jw>" + "|".join(f"(?P<j{i}>{rx})" for i, (_, rx) in enumerate(JUDGE_WORDS))
                      + r")(?![\w-])")

USACO_PREFIX = re.compile(
    r"(?:\s+(?P<year>\d{4})(?:[-/]\d{2,4})?)?"
    r"(?:\s+(?P<month>US\s+Open|Open|December|January|February|March|Dec\.?|Jan\.?|Feb\.?|Mar\.?))?"
    r"(?:\s+(?P<div>Bronze|Silver|Gold|Platinum))?")
SEP = re.compile(r"\s*(?:[-:–][ \t]*)?(?:(?:problem|task|Problem|Task|bài|Bài)[ \t]+(?=[#\d]))?#?(?:\*{1,2}|_)?")

CODE_RX = {
    "CF": re.compile(r"(?:(?P<gym>Gym)\s*)?(?P<num>\d{1,6})\s?-?\s?(?P<let>[A-Ha-h][1-3]?)(?![\w])"),
    "Luogu": re.compile(r"(?P<c>[PB]\d{4,5}|CF\d+[A-Z]\d?|AT_\w+|SP\d+|UVA\d+)(?![\w])"),
    "SPOJ": re.compile(r"(?P<c>[A-Z][A-Z0-9_]{1,15})(?![\w])"),
    "VNSPOJ": re.compile(r"(?P<c>[A-Z][A-Z0-9_]{1,15})(?![\w])"),
    "VNOJ": re.compile(r"(?P<c>[A-Za-z][A-Za-z0-9]*(?:_[A-Za-z0-9]+)*)(?![\w])"),
    "CSES": re.compile(r"(?P<c>\d{4})(?![\w])"),
    "LC": re.compile(r"(?P<c>[a-z0-9]+(?:_[a-z0-9]+)+)(?![\w])"),
    "LOJ": re.compile(r"(?P<c>\d{1,5})(?![\w])"),
    "UOJ": re.compile(r"(?P<c>\d{1,4})(?![\w])"),
    "QOJ": re.compile(r"(?P<c>\d{1,5})(?![\w])"),
    "HDU": re.compile(r"(?P<c>\d{4})(?![\w])"),
    "POJ": re.compile(r"(?P<c>\d{4})(?![\w])"),
    "Timus": re.compile(r"(?P<c>\d{4})(?![\w])"),
    "oj.uz": re.compile(r"(?P<c>[A-Z]+\d{2}_\w+)(?![\w])"),
    "AOJ": re.compile(r"(?P<c>[A-Z]+_\d+_[A-Z]|\d{4})(?![\w])"),
    "Kattis": re.compile(r"(?P<c>[a-z][a-z0-9]+)(?![\w])"),
    "CodeChef": re.compile(r"(?P<c>[A-Z][A-Z0-9]{2,})(?![\w])"),
}
ATC_RX = re.compile(r"(?<![\w-])(?P<kind>ABC|ARC|AGC|AHC)[ \t]?-?(?P<num>\d{3})(?:[ \t]?[-_ ]?[ \t]?)(?P<let>[A-Ha-h]|Ex)(?![\w])")
ATC_DP_RX = re.compile(r"(?<![\w-])(?:(?:AtCoder[ \t]+)?(?:Educational[ \t]+)?DP[ \t]+Contest|EDPC|(?P<tdpc>TDPC)|"
                       r"(?:AtCoder[ \t]+)?(?:Library[ \t]+Practice(?:[ \t]+Contest)?|Practice2)(?P<prac>))"
                       r"[ \t]*(?:[-:][ \t]*)?(?:Problem[ \t]+|Task[ \t]+)?(?P<let>[A-Z])(?![\w])")
LUOGU_BARE = re.compile(r"(?<![\w/-])(?P<c>P\d{4,5})(?![\w])")

# words that make "Judge Word" not a problem: "Codeforces Round", "CF API", "the AtCoder library", "USACO Guide"
NOT_PROBLEM = {
    "round", "rounds", "api", "library", "guide", "problemset", "problem", "problems", "set", "blog", "blogs",
    "editorial", "editorials", "contest", "contests", "educational", "global", "div", "beginner", "regular",
    "grand", "heuristic", "training", "gateway", "archive", "wiki", "help", "edu", "catalog", "rating", "ratings",
    "style", "tag", "tags", "profile", "judge", "judges", "ladder", "ladders", "section", "sections", "chapter",
    "task", "tasks", "gym", "mashup", "sheet", "list", "lists", "page", "pages", "user", "users", "account",
    "virtual", "standings", "practice", "camp", "season", "seasons", "bronze", "silver", "gold", "platinum",
    "open", "december", "january", "february", "march", "dec", "jan", "feb", "mar", "us", "and", "or", "the", "a",
    "an", "on", "in", "of", "for", "to", "with", "is", "are", "was", "has", "uses", "also", "via", "only",
    "statement", "statements", "data", "test", "tests", "checker", "checkers", "solution", "solutions", "notes",
    "note", "id", "ids", "index", "mirror", "mirrors", "version", "copy", "link", "links", "search", "and/or",
    "classic", "classics", "plus", "level", "levels", "division", "divisions", "online", "offline", "codes",
    "code", "format", "formats", "limit", "limits", "time", "memory", "i", "ii", "iii", "iv", "v", "vi", "dp",
    "abc", "arc", "agc", "ahc", "upsolve", "upsolving", "hard", "easy", "medium", "core", "stretch", "starter",
    "difficulty", "rated", "unrated", "mirror", "workshop", "lecture", "lectures", "course", "courses", "hub",
    "trainer", "infinity", "starters", "long", "cook", "cookoff", "lunchtime", "weekly", "biweekly", "daily",
    "official", "tutorial", "tutorials", "pdf", "results", "result", "cup", "final", "finals", "qualification",
    "olympiad", "ioi", "boi", "ceoi", "joi", "apio", "egoi", "ejoi", "noi", "voi", "icpc", "vnoi", "cses", "usaco",
    "cf", "codeforces", "atcoder", "kattis", "spoj", "luogu", "vnoj", "loj", "uoj", "qoj", "hdu", "poj", "timus",
    "uva", "aoj", "leetcode", "hackerrank", "dmoj", "codechef", "chinese", "english", "vietnamese", "beta",
    "edpc", "tdpc", "computational", "bapc", "ncpc", "nwerc", "swerc", "cerc", "nerc", "kth", "popup", "first",
    "noi/noi+/cts", "benjamin", "champ", "cp-algorithms", "ai", "ac", "wa", "tle", "faq", "q#", "statements",
}
# a Title Case run that ends in one of these is a contest or a series, not a problem
NOT_PROBLEM_LAST = {"contest", "contests", "round", "rounds", "cup", "series", "set", "library", "guide", "camp",
                    "olympiad", "finals", "final", "archive", "techniques", "tricks", "tutorial", "trees"}
SMALL = {"of", "on", "the", "and", "a", "an", "in", "to", "for", "with", "vs", "vs.", "by", "at", "from", "is", "or",
         "de", "la", "le", "and/or", "i", "ii", "iii", "iv", "&"}

TOKEN = re.compile(r"[^\s]+")
TRAIL = ".,;:)]*_\"'”’!?"
LEAD = "*_\"'“‘(["


def is_continuation(cur: str, nxt: str) -> bool:
    """True when nxt continues the paragraph (or list item) of cur, so a problem name may run across them."""
    if not cur.strip() or not nxt.strip() or cur.lstrip().startswith("|"):
        return False
    return not re.match(r"\s*(?:[-*+]\s|\d+[.)]\s|#|\||>|<|```|~~~|:::|import\s|export\s|\$\$|\{)", nxt)


class Mention:
    __slots__ = ("file", "line", "col", "start", "end", "judge_start", "judge", "text", "kind", "pids", "key",
                 "label", "derived", "section")

    def __init__(self, **kw):
        for k in self.__slots__:
            setattr(self, k, kw.get(k))


def _tok_spans(line: str, pos: int, limit: int):
    out = []
    for m in TOKEN.finditer(line, pos):
        out.append((m.start(), m.end()))
        if len(out) >= limit:
            break
    return out


def _trim(line: str, a: int, b: int, keep_end: str = ""):
    """Shrink [a,b) so it does not start/end with quotes, emphasis, spaces or sentence punctuation, and keep
    '*' emphasis balanced inside the span ('547E *Mike and Friends*' keeps both stars)."""
    while a < b and (line[a] in LEAD or line[a].isspace()):
        a += 1
    while b > a and (line[b - 1] in TRAIL + "|(-–—/" or line[b - 1].isspace()) and line[b - 1] not in keep_end:
        if line[b - 1] == ")" and line.count("(", a, b) >= line.count(")", a, b):
            break
        b -= 1
    if line[a:b].endswith(("'s", "’s")) and b - a > 2:
        b -= 2
    if line.count("*", a, b) % 2:
        while b < len(line) and line[b] == "*":
            b += 1
    return a, b


class Scanner:
    def __init__(self, pm: pmap.ProblemMap):
        self.pm = pm
        self.maxtok = min(pm.max_name_tokens() + 2, 16)
        self.usaco = {}
        u = json.load(open(os.path.join(ROOT, "data", "usaco-index.json"), encoding="utf-8"))
        for x in u["contests"]["problems"]:
            self.usaco[str(x["cpid"])] = x

    # ----- lookups
    def code(self, judge, code):
        return self.pm.lookup(("code", judge, code.upper().replace(" ", "")))

    def name_at(self, judge, line, pos, mline):
        """Longest known name of `judge` starting at pos -> (a, b, pids) or None."""
        best = None
        toks = _tok_spans(mline, pos, self.maxtok)
        if not toks or toks[0][0] != pos:
            return None
        a0 = pos
        while a0 < len(line) and line[a0] in LEAD:
            a0 += 1
        if a0 >= len(line) or not (line[a0].isupper() or line[a0].isdigit() or "぀" <= line[a0] <= "鿿"):
            return None
        for k in range(len(toks)):
            if k and mline[toks[k - 1][1]:toks[k][0]].strip():
                break  # masked text in between
            b = toks[k][1]
            seg = line[pos:b].rstrip(TRAIL)
            n = pmap.normalize_name(seg)
            if not n:
                continue
            pids = self.pm.lookup(("name", judge, n))
            if not pids and seg.endswith(("'s", "’s")):
                n = pmap.normalize_name(seg[:-2])
                pids = self.pm.lookup(("name", judge, n))  # "Kattis Tautology's"
            if not re.search(r"\w", line[toks[k][0]:toks[k][1]]):
                continue  # a lone '|', '-' or '(' token
            if pids:
                if n in NOT_PROBLEM or len(n) < 3:
                    continue
                best = (pos, b, pids, n)
        return best

    def name_after_code(self, pids, line, pos, mline):
        """Extend a code mention with the problem's name if it follows ('741B Arpa's weak ...', 'KQUERY - K-query')."""
        if len(pids) != 1:
            return None
        names = set()
        for nm in self.pm.names[pids[0]]:
            names.update(pmap.name_variants(pids[0][0], pids[0][1], nm))
        m = re.compile(r"[ \t]*(?:[-:–][ \t]*)?").match(line, pos)
        p = m.end()
        if p >= len(line) or not (line[p].isalnum() or line[p] in LEAD):
            return None
        best = None
        for k, (a, b) in enumerate(_tok_spans(mline, p, self.maxtok)):
            if a != p and k == 0:
                return None
            if "[" in line[p:b] or "]" in line[p:b]:
                break  # 'P5896 [IOI 2016] aliens': keep the link text free of brackets
            n = pmap.normalize_name(line[p:b])
            if n in names:
                best = b
        return best

    # ----- scanning
    def scan(self, rel, src):
        masked = mask_text(src)
        lines = src.split("\n")
        mlines = masked.split("\n")
        found = []
        section = 0
        carry = []
        ext_lines, ext_mlines = {}, {}
        for ln, (line0, mline0) in enumerate(zip(lines, mlines), 1):
            n0 = len(line0)
            # a name may continue on the next line of the same paragraph: match on both lines joined by "\n"
            if ln < len(lines) and is_continuation(line0, lines[ln]):
                line, mline = line0 + "\n" + lines[ln], mline0 + "\n" + mlines[ln]
            else:
                line, mline = line0, mline0
            ext_lines[ln] = line
            ext_mlines[ln] = mline
            self._line = line
            if re.match(r"^#{2,3}\s", line0):
                section += 1
            taken, carry = carry, []

            def free(a, b):
                return all(b <= x or a >= y for x, y in taken)

            for m in JUDGE_RX.finditer(mline):
                if m.start() >= n0:
                    break
                gi = next(i for i in range(len(JUDGE_WORDS)) if m.group(f"j{i}"))
                judge = JUDGE_WORDS[gi][0]
                if not free(m.start(), m.end()):
                    continue
                mt = self._before_judge(judge, line, mline, m.start(), rel, ln, free)
                if mt is None:
                    mt = self._after_judge(judge, line, mline, m.start(), m.end(), rel, ln)
                if mt:
                    mt.section = section
                    taken.append((mt.judge_start, mt.end))
                    found.append(mt)
                    if mt.end > n0:
                        carry.append((0, mt.end - n0 - 1))
            for m in ATC_DP_RX.finditer(mline):
                if m.start() >= n0:
                    break
                if not free(m.start(), m.end()):
                    continue
                let = m.group("let")
                code = ("TDPC" if m.group("tdpc") else "PRACTICE2" if m.group("prac") is not None else "DP") + let
                pids = self.code("AtCoder", code)
                a, b = m.start(), m.end()
                if mline[a:b].startswith("AtCoder"):
                    a += len("AtCoder")
                    while line[a] in " \t":
                        a += 1
                ext = self.name_after_code(pids, line, b, mline) if pids else None
                derived = ""
                if not pids:
                    derived = {"DP": "https://atcoder.jp/contests/dp/tasks/dp_%s",
                               "TDPC": "https://atcoder.jp/contests/tdpc/tasks/tdpc_%s",
                               "PRACTICE2": "https://atcoder.jp/contests/practice2/tasks/practice2_%s"}[code[:-1]] % let.lower()
                found.append(Mention(file=rel, line=ln, judge_start=m.start(), start=a, end=ext or b, judge="AtCoder",
                                     kind="code", pids=pids, key=f"AtCoder {code}", derived=derived, section=section))
                taken.append((m.start(), ext or b))
            for m in ATC_RX.finditer(mline):
                if m.start() >= n0:
                    break
                if not free(m.start(), m.end()):
                    continue
                let = m.group("let").upper()
                let = "H" if let == "EX" else let
                code = m.group("kind") + m.group("num") + let
                pids = self.code("AtCoder", code)
                ext = self.name_after_code(pids, line, m.end(), mline) if pids else None
                c = m.group("kind").lower() + m.group("num")
                found.append(Mention(file=rel, line=ln, judge_start=m.start(), start=m.start(), end=ext or m.end(),
                                     judge="AtCoder", kind="code", pids=pids, key=f"AtCoder {code}",
                                     derived=f"https://atcoder.jp/contests/{c}/tasks/{c}_{let.lower()}",
                                     section=section))
                taken.append((m.start(), ext or m.end()))
            for m in LUOGU_BARE.finditer(mline):
                if m.start() >= n0:
                    break
                if not free(m.start(), m.end()):
                    continue
                pids = self.code("Luogu", m.group("c"))
                if not pids:
                    continue  # a bare P-number the site does not know is not reported
                ext = self.name_after_code(pids, line, m.end(), mline)
                found.append(Mention(file=rel, line=ln, judge_start=m.start(), start=m.start(), end=ext or m.end(),
                                     judge="Luogu", kind="code", pids=pids, key=f"Luogu {m.group('c')}", derived="",
                                     section=section))
                taken.append((m.start(), ext or m.end()))
        kept = []
        for mt in found:
            ln_txt = ext_lines[mt.line]
            keep = "".join(ch for ch in "?!" if any(n.endswith(ch) for p in mt.pids for n in self.pm.names[p]))
            mt.start, mt.end = _trim(ln_txt, mt.start, mt.end, keep)
            mt.text = ln_txt[mt.start:mt.end]
            if mt.end <= mt.start or ext_mlines[mt.line][mt.start:mt.end] != mt.text:
                continue  # the span would swallow code, math, a link or markup: never touch it
            kept.append(mt)
        found = kept
        found.sort(key=lambda x: (x.line, x.start))
        return found

    POSTFIX = re.compile(r"(?:^|\s)(?:của|trên|on|from|in)[ \t]+$")

    def _before_judge(self, judge, line, mline, js, rel, ln, free):
        """'Partition Function của Library Checker', '*Finding Periods* on CSES': a known name right before
        a connector and the judge word. Only exact known names count (nothing is reported otherwise)."""
        pm_ = self.POSTFIX.search(mline[:js])
        if not pm_:
            return None
        end = pm_.start() + (1 if mline[pm_.start()].isspace() else 0)
        b = end
        while b > 0 and mline[b - 1].isspace():
            b -= 1
        toks = [t for t in TOKEN.finditer(mline[:b])][-self.maxtok:]
        best = None
        for k in range(len(toks) - 1, -1, -1):
            a = toks[k].start()
            if k < len(toks) - 1 and mline[toks[k].end():toks[k + 1].start()].strip():
                break
            seg = line[a:b]
            core = seg.lstrip(LEAD)
            if not core or not (core[0].isupper() or core[0].isdigit()):
                continue
            n = pmap.normalize_name(seg)
            if n in NOT_PROBLEM or len(n) < 3:
                continue
            pids = self.pm.lookup(("name", judge, n))
            if pids and free(a, b):
                best = (a, pids, n)
        if not best:
            return None
        a, pids, n = best
        return self._mk(rel, ln, a, a, b, judge, "name", pids, n, "", {})

    def _after_judge(self, judge, line, mline, js, je, rel, ln):
        if re.search(r"(?i)\bblogs?[ \t]+$", line[:js]):
            return None  # 'the Codeforces blog' / 'blog CF "Efficient and easy segment trees"'
        p = je
        usaco_meta = {}
        if judge == "USACO":
            um = USACO_PREFIX.match(mline, p)
            usaco_meta = {k: v for k, v in um.groupdict().items() if v}
            p = um.end()
        if line[p:p + 2] in ("'s", "’s"):
            return None
        if judge == "AtCoder" and (ATC_RX.match(mline, p + 1) or ATC_DP_RX.match(mline, p + 1)):
            return None  # 'AtCoder ABC258 G', 'AtCoder DP Contest Q': handled by the AtCoder code patterns
        if judge == "USACO" and usaco_meta and line[p:p + 1] == ",":
            p += 1  # 'USACO 2018 US Open Silver, Lemonade Line'
        sm = SEP.match(mline, p)
        q = sm.end()
        if q >= len(line) or q == p and not line[p:p + 1].isspace() and line[p:p + 1] not in "-:":
            if q == p and q < len(line) and line[q] != " ":
                return None
        # code first
        rx = CODE_RX.get(judge)
        if rx:
            cm = rx.match(mline, q)
            if cm:
                code, derived = self._code_of(judge, cm)
                if code and pmap.normalize_name(code) not in NOT_PROBLEM:
                    pids = self.code(judge, code)
                    if judge == "VNOJ" and not code.isupper():
                        pids = sorted(self.pm.keys.get(("code", judge, code.upper()), ()))  # 'VNOJ points column'
                    if judge == "Kattis" and not pids:
                        cm = None  # lower-case word after Kattis: only a known id counts
                    elif judge == "VNOJ" and not pids and not re.search(r"\d|_|^[A-Z0-9]+$", code):
                        cm = None
                    elif judge in ("SPOJ", "VNSPOJ", "CodeChef") and not pids and len(code) < 3:
                        cm = None
                    if cm:
                        if not pids:
                            nm = self.name_at(judge, line, q, mline)
                            if nm:  # 'SPOJ GSS1' unknown but a known name starts here (rare)
                                return self._mk(rel, ln, js, nm[0], nm[1], judge, "name", nm[2], nm[3], "", usaco_meta)
                        ext = self.name_after_code(pids, line, cm.end(), mline) if pids else None
                        return self._mk(rel, ln, js, q, ext or cm.end(), judge, "code", pids, code, derived, usaco_meta)
        nm = self.name_at(judge, line, q, mline)
        if nm:
            return self._mk(rel, ln, js, nm[0], nm[1], judge, "name", nm[2], nm[3], "", usaco_meta)
        # unmatched: a Title Case run after the judge word
        a, b = self._title_run(line, mline, q)
        if a is None:
            return None
        return self._mk(rel, ln, js, a, b, judge, "name", [], pmap.normalize_name(line[a:b]), "", usaco_meta)

    def _code_of(self, judge, cm):
        if judge == "CF":
            num, let = cm.group("num"), cm.group("let").upper()
            if cm.group("gym"):
                return f"GYM{num}{let}", f"https://codeforces.com/gym/{num}/problem/{let}"
            if len(num) > 4:
                return None, ""
            return f"{num}{let}", f"https://codeforces.com/problemset/problem/{num}/{let}"
        c = cm.group("c")
        d = {
            "Luogu": f"https://www.luogu.com.cn/problem/{c}",
            "SPOJ": f"https://www.spoj.com/problems/{c}/",
            "VNSPOJ": "",
            "VNOJ": f"https://oj.vnoi.info/problem/{c.lower()}",
            "CSES": f"https://cses.fi/problemset/task/{c}",
            "LC": f"https://judge.yosupo.jp/problem/{c}",
            "LOJ": f"https://loj.ac/p/{c}",
            "HDU": f"https://acm.hdu.edu.cn/showproblem.php?pid={c}",
            "POJ": f"http://poj.org/problem?id={c}",
            "Timus": f"https://acm.timus.ru/problem.aspx?space=1&num={c}",
            "oj.uz": f"https://oj.uz/problem/view/{c}",
            "Kattis": f"https://open.kattis.com/problems/{c}",
            "CodeChef": f"https://www.codechef.com/problems/{c}",
            "AOJ": f"https://onlinejudge.u-aizu.ac.jp/problems/{c}",
        }.get(judge, "")
        return c, d

    def _title_run(self, line, mline, q):
        toks = _tok_spans(mline, q, 10)
        if not toks or toks[0][0] != q:
            return None, None
        a = q
        while a < len(line) and line[a] in LEAD:
            a += 1
        if a >= len(line) or not line[a].isupper():
            return None, None
        end = None
        words = []
        for k, (x, y) in enumerate(toks):
            if k and mline[toks[k - 1][1]:x].strip():
                break
            w = line[x:y]
            core = w.strip(LEAD + TRAIL)
            if not core:
                break
            if core.lower() in ("and", "or", "vs", "vs.") and k + 1 < len(toks):
                nxt = line[toks[k + 1][0]:toks[k + 1][1]]
                if JUDGE_RX.match(nxt) or re.match(r"[A-Z]{2,}\d|\d|P\d{4}", nxt):
                    break  # 'ABC127 F and ABC217 H', 'X and CF 958E2'
            if k == 0 or core[:1].isupper() or core[:1].isdigit() or core.lower() in SMALL and k:
                words.append(core)
                end = y
            else:
                break
            if w[-1:] in ",.;:)!?*_":
                break
        if end is None:
            return None, None
        while words and words[-1].lower() in SMALL:
            words.pop()
            end = line.rfind(" ", a, end)
        if not words:
            return None, None
        first = re.sub(r"['’]s$", "", words[0]).lower()
        alpha = [w for w in words if re.search(r"[A-Za-z]", w)]
        if first in NOT_PROBLEM or (alpha and alpha[-1].lower() in NOT_PROBLEM_LAST):
            return None, None
        if re.fullmatch(r"(?:19|20)\d\d", words[-1]):
            return None, None  # 'NCPC 2006', 'Croc Champ 2013': a contest
        if len(words) == 1 and len(words[0]) < 4 and not re.search(r"\d", words[0]):
            return None, None
        if all(w.lower() in NOT_PROBLEM for w in words):
            return None, None
        # a Vietnamese sentence word right after the judge word is not a name
        if re.search(r"[À-ỹĐđ]", words[0]) and not re.search(r"[぀-鿿]", words[0]):
            return None, None
        a2, b2 = _trim(line, a, end)
        return (a2, b2) if b2 > a2 else (None, None)

    def _mk(self, rel, ln, js, a, b, judge, kind, pids, key, derived, usaco_meta):
        line_holder = None  # text filled later
        keep = "".join(ch for ch in "?!" if any(n.endswith(ch) for p in pids for n in self.pm.names[p]))
        a, b = _trim(self._line, a, b, keep)
        if judge == "USACO" and len(pids) > 1 and usaco_meta:
            pids = self._usaco_filter(pids, usaco_meta)
        return Mention(file=rel, line=ln, judge_start=js, start=a, end=b, judge=judge, kind=kind, pids=pids,
                       key=f"{judge} {key}", derived=derived, label=line_holder)

    def _usaco_filter(self, pids, meta):
        mon = {"dec": "dec", "december": "dec", "jan": "jan", "january": "jan", "feb": "feb", "february": "feb",
               "mar": "mar", "march": "mar", "open": "open", "us open": "open"}
        out = []
        for p in pids:
            x = self.usaco.get(p[1])
            if not x:
                continue
            ok = True
            if meta.get("div") and x.get("division", "").lower() != meta["div"].lower():
                ok = False
            if meta.get("month"):
                mm = mon.get(re.sub(r"\s+", " ", meta["month"].lower().rstrip(".")), "")
                if mm and x.get("contest") != mm:
                    ok = False
            if meta.get("year") and str(x.get("year")) != meta["year"] and not str(x.get("season", "")).startswith(
                    meta["year"]):
                # season 2019-20 has year 2019 (dec) and 2020 (jan..open)
                ok = False
            if ok:
                out.append(p)
        return out or pids


# ---------------------------------------------------------------- per-file decisions

LINK_RX = re.compile(r"\]\((https?://[^)\s]+)\)|url:\s*['\"](https?://[^'\"]+)['\"]|href=['\"](https?://[^'\"]+)['\"]")
NOTE_RX = re.compile(r"^(?:vi/)?practice/ladders/.+/.+/.+\.mdx$")


def own_problems(rel_doc: str, src: str, catalog_by_note):
    """The problems a practice note is about: the catalog URL plus every problem URL in the header list
    (Original URL, Mirror / English URL, ...) before the first H2."""
    out = set()
    url = catalog_by_note.get(re.sub(r"^vi/", "", rel_doc)[:-4])
    if url and pmap.problem_id(url):
        out.add(pmap.problem_id(url))
    head = src.split("\n## ", 1)[0]
    for line in head.split("\n"):
        if line.startswith("- "):
            for m in re.finditer(r"\]\((https?://[^)\s]+)\)", line):
                if pmap.problem_id(m.group(1)) and "Solution" not in line[:20]:
                    out.add(pmap.problem_id(m.group(1)))
    return out


def section_links(src: str):
    """section index -> set of (judge,id) already linked there (markdown links, ProblemList urls, href)."""
    out = collections.defaultdict(set)
    sec = 0
    for line in src.split("\n"):
        if re.match(r"^#{2,3}\s", line):
            sec += 1
        for m in LINK_RX.finditer(line):
            pid = pmap.problem_id(next(g for g in m.groups() if g))
            if pid:
                out[sec].add(pid)
    return out


def decide(scanner, rel_doc, src, catalog_by_note):
    """Mentions -> list of (mention, severity, url_or_None, reason)."""
    mentions = scanner.scan(rel_doc, src)
    linked = section_links(src)
    own = own_problems(rel_doc, src, catalog_by_note) if NOTE_RX.match(rel_doc) else set()
    seen = set()
    out = []
    for mt in mentions:
        if len(mt.pids) == 1:
            pid = mt.pids[0]
            if pid in own:
                out.append((mt, None, None, "own problem of the note page"))
                continue
            if pid in linked[mt.section]:
                out.append((mt, None, None, "already linked in this section"))
                continue
            if (mt.section, pid) in seen:
                out.append((mt, None, None, "not the first mention in this section"))
                continue
            seen.add((mt.section, pid))
            out.append((mt, "fix", scanner.pm.canonical_url(pid), ""))
        else:
            k = (mt.section, mt.key)
            if k in seen:
                out.append((mt, None, None, "repeat in this section"))
                continue
            seen.add(k)
            out.append((mt, "review", None, "ambiguous" if mt.pids else "unmatched"))
    return out


def apply_line(line: str, fixes):
    """fixes: list of (start, end, url) offsets into `line` (a line or a whole file) -> new text."""
    for a, b, url in sorted(fixes, key=lambda x: -x[0]):
        line = line[:a] + "[" + line[a:b] + "](" + url + ")" + line[b:]
    return line


def area_of(rel_doc: str):
    r = re.sub(r"^vi/", "", rel_doc)
    if r.startswith("practice/"):
        return "practice-notes" if NOTE_RX.match(r) else "practice"
    return r.split("/")[0].replace(".mdx", "")


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__.split("\n\n")[0],
                                 formatter_class=argparse.RawDescriptionHelpFormatter, epilog=__doc__)
    ap.add_argument("--write", nargs="+", metavar="FILE", help="apply the fix suggestions to these MDX files")
    ap.add_argument("--only", nargs="+", metavar="FILE", help="dry run on these files, print, write no findings")
    ap.add_argument("--stats", action="store_true", help="print counts per area and language")
    ap.add_argument("--findings-dir", default=FINDINGS)
    a = ap.parse_args()

    pm = pmap.build()
    sc = Scanner(pm)
    cat = json.load(open(os.path.join(ROOT, "data", "problem-catalog.json"), encoding="utf-8"))
    by_note = {x["note_path"]: x["judge_url"] for x in cat if x.get("note_path") and x.get("judge_url")}

    targets = a.write or a.only
    if targets:
        files = [os.path.abspath(f) for f in targets]
    else:
        files = sorted(glob.glob(os.path.join(DOCS, "**", "*.mdx"), recursive=True))

    findings, results = [], []
    for f in files:
        rel = os.path.relpath(f, ROOT)
        rel_doc = os.path.relpath(f, DOCS)
        src = open(f, encoding="utf-8").read()
        dec = decide(sc, rel_doc, src, by_note)
        lines = src.split("\n")
        starts = [0]
        for ln_txt in lines:
            starts.append(starts[-1] + len(ln_txt) + 1)
        fixes = [(starts[mt.line - 1] + mt.start, starts[mt.line - 1] + mt.end, url)
                 for mt, sev, url, why in dec if sev == "fix"]
        new_src = apply_line(src, fixes)  # brackets only: same line structure
        new_all = new_src.split("\n")
        assert len(new_all) == len(lines)
        n_fix = len(fixes)
        for mt, sev, url, why in dec:
            results.append((rel_doc, mt, sev, url, why))
            if sev == "fix":
                last = mt.line + ("\n" in mt.text)
                msg = f"link {mt.judge} mention '{mt.text}' -> {url}"
                if last > mt.line:
                    msg = re.sub(r"\s*\n\s*", " ", msg) + f" (the name crosses a line break: suggestion = lines {mt.line}-{last})"
                findings.append(dict(file=rel, line=mt.line, check=f"{CHECK}/unlinked-mention", severity="fix",
                                     message=msg, suggestion="\n".join(new_all[mt.line - 1:last])))
            elif sev == "review":
                if mt.pids:
                    cands = ", ".join(pm.canonical_url(p) for p in mt.pids)
                    msg = f"ambiguous {mt.judge} mention '{mt.text}': candidates {cands}"
                    rule = "ambiguous-mention"
                else:
                    msg = f"unmatched {mt.judge} mention '{mt.text}': no URL in the site's data"
                    if mt.derived:
                        msg += f" (derived from the code, unverified: {mt.derived})"
                    rule = "unmatched-mention"
                findings.append(dict(file=rel, line=mt.line, check=f"{CHECK}/{rule}", severity="review",
                                     message=msg, suggestion=""))
        if a.write and n_fix:
            with open(f, "w", encoding="utf-8") as fh:
                fh.write(new_src)
            print(f"{rel if not rel.startswith('..') else f}: {n_fix} links added")
        if a.only:
            for mt, sev, url, why in dec:
                print(f"{rel}:{mt.line}: {sev or 'skip':6} {mt.judge:8} '{mt.text}' {url or why}")
    if a.write or a.only:
        return 0

    os.makedirs(a.findings_dir, exist_ok=True)
    findings.sort(key=lambda d: (d["file"], d["line"], d["message"]))
    with open(os.path.join(a.findings_dir, "links.jsonl"), "w", encoding="utf-8") as fh:
        for d in findings:
            fh.write(json.dumps(d, ensure_ascii=False) + "\n")

    # unmatched summary, one row per problem key
    groups = collections.OrderedDict()
    for rel_doc, mt, sev, url, why in sorted(results, key=lambda r: (r[1].key.lower(), r[0], r[1].line)):
        if sev != "review" or mt.pids:
            continue
        key = mt.key.lower()
        g = groups.setdefault(key, dict(judge=mt.judge, mention=mt.text, derived=mt.derived, pages=set(),
                                        en=set(), vi=set(), example=f"{rel_doc}:{mt.line}"))
        g["pages"].add(re.sub(r"^vi/", "", rel_doc))
        (g["vi"] if rel_doc.startswith("vi/") else g["en"]).add(rel_doc)
    buf = io.StringIO()
    w = csv.writer(buf, lineterminator="\n")
    w.writerow(["judge", "mention", "derived_url_unverified", "pages", "en_pages", "vi_pages", "example"])
    for key, g in sorted(groups.items(), key=lambda kv: (-len(kv[1]["pages"]), kv[0])):
        w.writerow([g["judge"], g["mention"], g["derived"], len(g["pages"]), len(g["en"]), len(g["vi"]), g["example"]])
    with open(os.path.join(a.findings_dir, "links-unmatched.csv"), "w", encoding="utf-8") as fh:
        fh.write(buf.getvalue())

    c = collections.Counter(d["check"] for d in findings)
    print(f"mentions: {len(results)}  fix: {c[CHECK + '/unlinked-mention']}  ambiguous: "
          f"{c[CHECK + '/ambiguous-mention']}  unmatched: {c[CHECK + '/unmatched-mention']} "
          f"({len(groups)} distinct problems)  skipped: {sum(1 for r in results if r[2] is None)}")
    if a.stats:
        t = collections.Counter()
        for rel_doc, mt, sev, url, why in results:
            lang = "vi" if rel_doc.startswith("vi/") else "en"
            kind = sev and ("fix" if sev == "fix" else ("ambiguous" if mt.pids else "unmatched")) or "skip"
            t[(area_of(rel_doc), lang, kind)] += 1
            t[(area_of(rel_doc), lang, "mentions")] += 1
        areas = sorted({k[0] for k in t})
        print(f"{'area':16} {'lang':4} {'mentions':>8} {'fix':>6} {'ambig':>6} {'unmatch':>7} {'skip':>6}")
        for ar in areas:
            for lang in ("en", "vi"):
                print(f"{ar:16} {lang:4} {t[(ar, lang, 'mentions')]:8} {t[(ar, lang, 'fix')]:6} "
                      f"{t[(ar, lang, 'ambiguous')]:6} {t[(ar, lang, 'unmatched')]:7} {t[(ar, lang, 'skip')]:6}")
        # EN/VI agreement: same (page, problem) fixed on both sides?
        fixed = collections.defaultdict(set)
        for rel_doc, mt, sev, url, why in results:
            if sev == "fix" or why in ("already linked in this section", "not the first mention in this section"):
                fixed[re.sub(r"^vi/", "", rel_doc), "vi" if rel_doc.startswith("vi/") else "en"].add(url or
                                                                                               pm.canonical_url(mt.pids[0]))
        urls_en = {(p, u) for (p, l), us in fixed.items() if l == "en" for u in us}
        urls_vi = {(p, u) for (p, l), us in fixed.items() if l == "vi" for u in us}
        print(f"EN/VI: (page,url) pairs only in EN {len(urls_en - urls_vi)}, only in VI {len(urls_vi - urls_en)}, "
              f"both {len(urls_en & urls_vi)}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
