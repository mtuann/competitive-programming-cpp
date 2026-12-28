#!/usr/bin/env python3
"""A4: compare every English page with its Vietnamese twin and report what should be identical but is not.

For each pair web/src/content/docs/X.md(x) and web/src/content/docs/vi/X.md(x):

  headings   same number of H2 / H3 in the same order (levels compared, text is translated)
  math       multiset of $...$ / $$...$$ spans; \\text{...} (and \\mathrm, \\textbf ...) contents are
             ignored, spaces are ignored, VI decimal comma {,} is read as a point
  code       fenced code blocks identical (the site keeps code comments in English);
             inline `code` spans as multisets
  links      external URLs as multisets; internal links point to the same page (anchors dropped,
             a /vi/ segment dropped)
  components ProblemList entries (judge, name, url, rating, verified) per list, in order;
             tier titles (Easy/Medium/Hard <-> Dễ/Trung bình/Khó); CodeFromFile / SolutionCode
             path + mark in order; other component props with prose strings and lang= removed
  numbers    numbers in prose per H2 section (only when both pages have the same H2 count);
             VI decimal comma and thousand separators normalized; dates, URLs, code, math, JSX
             tags dropped; integers 0..3 ignored (number words: "two" / "hai")

Findings go to <out>/en_vi.jsonl (file = VI path, line = line in the VI file), one JSON object per
line, in the shared format of the checks (file, line, check, message).

Usage:
    python3 scripts/consistency/check_en_vi.py                       # all pairs, default output
    python3 scripts/consistency/check_en_vi.py --only topics/data-structures/segment-tree.mdx
    python3 scripts/consistency/check_en_vi.py --rules math,code --stdout
    python3 scripts/consistency/check_en_vi.py --summary             # counts per rule only
"""
from __future__ import annotations

import argparse
import json
import re
import sys
from collections import Counter
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from common import FINDINGS  # noqa: E402

ROOT = Path(__file__).resolve().parents[2]
DOCS = ROOT / "web" / "src" / "content" / "docs"
DEFAULT_OUT = FINDINGS / "en_vi.jsonl"
CHECK = "en_vi"
RULES = ["headings", "math", "code", "inline-code", "links", "problemlist", "tiers", "codefile", "props", "numbers"]

TIER_MAP = {
    "easy": "dễ", "medium": "trung bình", "hard": "khó", "warm-up": "khởi động", "core": "cốt lõi",
    "stretch": "mở rộng", "very hard": "rất khó",
}

# ---------------------------------------------------------------- parsing helpers


def blank(s: str) -> str:
    return re.sub(r"[^\n]", " ", s)


FENCE_RE = re.compile(r"^([ \t]*)(`{3,}|~{3,})([^\n]*)\n(.*?)^[ \t]*\2[ \t]*$", re.S | re.M)
FM_RE = re.compile(r"\A---\r?\n.*?\r?\n---\r?\n", re.S)


class Page:
    def __init__(self, path: Path):
        self.path = path
        self.rel = path.relative_to(ROOT).as_posix()
        raw = path.read_text(encoding="utf-8").replace("\r\n", "\n")
        self.raw = raw
        text = FM_RE.sub(lambda m: blank(m.group(0)), raw, count=1)
        # imports / exports at top level
        text = re.sub(r"^(import|export) [^\n]*(?:\n(?![ \t]*\n)[^\n]*)*", lambda m: blank(m.group(0)), text, flags=re.M)
        # MDX comments
        text = re.sub(r"\{/\*.*?\*/\}", lambda m: blank(m.group(0)), text, flags=re.S)
        self.fences = []  # (offset, lang, body)
        for m in FENCE_RE.finditer(text):
            indent = m.group(1)
            body = "\n".join(l[len(indent):] if l.startswith(indent) else l.lstrip() for l in m.group(4).split("\n"))
            self.fences.append((m.start(), m.group(3).strip(), body.rstrip()))
        self.nofence = FENCE_RE.sub(lambda m: blank(m.group(0)), text)
        self.inline = [(m.start(), m.group(1)) for m in re.finditer(r"(?<!`)`([^`\n]+)`(?!`)", self.nofence)]
        self.nocode = re.sub(r"(?<!`)`[^`\n]+`(?!`)", lambda m: blank(m.group(0)), self.nofence)
        self.line_starts = [0] + [i + 1 for i, c in enumerate(raw) if c == "\n"]

    def line(self, off: int) -> int:
        lo, hi = 0, len(self.line_starts) - 1
        while lo < hi:
            mid = (lo + hi + 1) // 2
            if self.line_starts[mid] <= off:
                lo = mid
            else:
                hi = mid - 1
        return lo + 1

    def line_text(self, off: int) -> str:
        ln = self.line(off)
        s = self.line_starts[ln - 1]
        e = self.raw.find("\n", s)
        return self.raw[s: e if e != -1 else len(self.raw)].strip()


def math_spans(src: str):
    """Yield (offset, content) of $...$ and $$...$$ spans (same scanner as scripts/katex_scan.py)."""
    i, n = 0, len(src)
    while i < n:
        c = src[i]
        if c == "\\" and i + 1 < n:
            i += 2
            continue
        if c == "$":
            if src.startswith("$$", i):
                j = src.find("$$", i + 2)
                if j == -1:
                    return
                yield i, src[i + 2:j]
                i = j + 2
                continue
            j = i + 1
            while j < n and src[j] != "$" and not src.startswith("\n\n", j):
                if src[j] == "\\":
                    j += 1
                j += 1
            if j < n and src[j] == "$":
                yield i, src[i + 1:j]
                i = j + 1
                continue
        i += 1


TEXT_CMD_RE = re.compile(r"\\(text|textrm|textbf|textit|textsf|texttt|textnormal|mathrm|mbox|hbox|operatorname)\s*\{")


def norm_math(m: str, vi: bool = False) -> str:
    m = re.sub(r"\{\\rm\s+([^{}]*)\}", r"\\text{\1}", m)
    out, i = [], 0
    while True:
        mm = TEXT_CMD_RE.search(m, i)
        if not mm:
            out.append(m[i:])
            break
        out.append(m[i:mm.start()])
        depth, j = 1, mm.end()
        while j < len(m) and depth:
            if m[j] == "\\":
                j += 2
                continue
            depth += {"{": 1, "}": -1}.get(m[j], 0)
            j += 1
        inner = m[mm.end():j - 1]
        cmd = mm.group(1)
        # \mathrm{avg}, \operatorname{lca}: keep when ASCII identifier-like, they are math names
        if cmd in ("mathrm", "operatorname") and (len(inner) <= 3 or not re.fullmatch(r"[^\W\d_]+", inner)):
            out.append(f"\\{cmd}{{{inner}}}")  # \\mathrm{dp}, \\mathrm{sum(left)} stay
        elif cmd in ("mathrm", "operatorname"):
            out.append("\\text{}")  # a word in roman type: may be translated (left / trái)
        else:
            out.append(f"\\{cmd}{{}}")
        i = j
    s = "".join(out)
    # digit grouping: EN 1{,}000 or 1\,000; VI 1{.}000 or 1\,000; VI decimal 0{,}99 = EN 0.99
    s = re.sub(r"(?<=\d)(\\,|\\ |~|\\thinspace ?)(?=\d{3})", "", s)
    if vi:
        s = re.sub(r"(?<=\d)(\{\.\}|\.)(?=\d{3}(?!\d))", "", s)
        if re.search(r"\d\{,\}\d", s):
            # list separator next to decimal commas: 0{,}8;\ 5{,}6 = 0.8, 5.6
            s = re.sub(r";((?:\\ |\s)*)(?=-?\d+\{,\}\d|\\dots)", r",\1", s)
            s = re.sub(r";(?=\\ )", ",", s)
            s = re.sub(r"(?<=\d)\{,\}(?=\d)", ".", s)
    else:
        s = re.sub(r"(?<=\d)\{,\}(?=\d{3}(?!\d))", "", s)
    s = re.sub(r"\\[,;:! ]", "", s)
    s = re.sub(r"\\(left|right|bigl|bigr|Bigl|Bigr|big|Big)(?![a-zA-Z])", "", s)
    s = s.replace("\\lvert", "|").replace("\\rvert", "|").replace("\\vert", "|").replace("\\lbrace", "\\{").replace("\\rbrace", "\\}")
    s = s.replace("\\tfrac", "\\frac").replace("\\dfrac", "\\frac").replace("\\leq", "\\le").replace("\\geq", "\\ge").replace("\\lt", "<").replace("\\gt", ">")
    s = re.sub(r"\s+", "", s)
    if "\\text{}" in s:
        # translated text pieces can move the math between them: compare the tokens, not their order
        s = "T:" + "".join(sorted(re.findall(r"\\[A-Za-z]+|\w|[^\s\w]", s.replace("\\text{}", ""))))
    return s


def math_list(p: Page, vi: bool = False):
    src = p.nocode
    res = []
    for off, body in math_spans(src):
        if "\n\n" in body or len(body) > 2000:
            continue
        res.append((off, body, norm_math(body, vi)))
    return res


HEAD_RE = re.compile(r"^(#{2,3})[ \t]+(.+?)[ \t]*#*$", re.M)


def headings(p: Page):
    return [(m.start(), len(m.group(1)), m.group(2)) for m in HEAD_RE.finditer(p.nocode)]


MD_LINK_RE = re.compile(r"\]\(\s*<?([^)\s>]+)>?(?:\s+\"[^\"]*\")?\s*\)")
HREF_RE = re.compile(r"\b(?:href|url|link)\s*[=:]\s*\{?\s*(['\"`])([^'\"`\s]+)\1")
AUTO_RE = re.compile(r"<(https?://[^>\s]+)>")


def norm_internal(u: str) -> str | None:
    u = u.split("#", 1)[0].split("?", 1)[0]
    if not u:
        return None
    u = re.sub(r"(^|/)vi/", r"\1", u)
    if not u.endswith("/") and "." not in u.rsplit("/", 1)[-1]:
        u += "/"
    return u


def links(p: Page):
    ext, internal = [], []
    for rx, g in ((MD_LINK_RE, 1), (HREF_RE, 2), (AUTO_RE, 1)):
        for m in rx.finditer(p.nocode):
            u = m.group(g)
            if u.startswith(("http://", "https://")):
                ext.append((m.start(), u.rstrip("/")))
            elif u.startswith(("mailto:",)):
                continue
            else:
                n = norm_internal(u)
                if n:
                    internal.append((m.start(), n))
    return ext, internal


# ---------------------------------------------------------------- JSX components


TAG_END: dict[int, int] = {}  # start offset -> end offset (after '>') of the last tags scanned


def tag_spans(text: str, names: re.Pattern):
    """Yield (offset, name, attr_string) for every opening tag whose name matches."""
    for m in re.finditer(r"<([A-Z][A-Za-z0-9]*)\b", text):
        name = m.group(1)
        if not names.fullmatch(name):
            continue
        i, n, depth, q = m.end(), len(text), 0, None
        while i < n:
            c = text[i]
            if q:
                if c == "\\":
                    i += 2
                    continue
                if c == q:
                    q = None
            elif c in "'\"`" and (depth > 0 or text[i - 1] == "="):
                q = c
            elif c == "{":
                depth += 1
            elif c == "}":
                depth -= 1
            elif c == ">" and depth == 0:
                break
            i += 1
        TAG_END[m.start()] = i + 1
        yield m.start(), name, text[m.end():i].rstrip("/").strip()


def attr(attrs: str, key: str) -> str | None:
    m = re.search(r"\b" + key + r"\s*=\s*(?:\"([^\"]*)\"|'([^']*)'|\{\s*(['\"`])(.*?)\3\s*\})", attrs, re.S)
    if not m:
        return None
    return next(g for g in (m.group(1), m.group(2), m.group(4)) if g is not None)


ENTRY_RE = re.compile(r"\{\s*judge\s*:.*?\}(?=\s*,?\s*(?:\{|\]))", re.S)


def js_field(entry: str, key: str):
    m = re.search(r"\b" + key + r"\s*:\s*(?:'((?:[^'\\]|\\.)*)'|\"((?:[^\"\\]|\\.)*)\"|`([^`]*)`|([^,}\s]+))", entry)
    if not m:
        return None
    return next(g for g in m.groups() if g is not None)


def problem_lists(p: Page):
    res = []
    for off, _, attrs in tag_spans(p.nofence, re.compile("ProblemList")):
        title = attr(attrs, "title") or ""
        entries = []
        for em in ENTRY_RE.finditer(attrs):
            e = em.group(0)
            entries.append(tuple(js_field(e, k) for k in ("judge", "name", "url", "rating", "verified")))
        res.append((off, title, entries))
    return res


def code_files(p: Page):
    res = []
    for off, name, attrs in tag_spans(p.nofence, re.compile("CodeFromFile|SolutionCode")):
        res.append((off, name, attr(attrs, "path"), (attr(attrs, "mark") or "").replace(" ", "")))
    return res


PROSE_TAGS = {
    "Hint", "Aside", "TeacherNote", "Fragment", "DuckSays", "MemoryHook", "ExpectReality", "Legend", "ProblemList",
    "CodeFromFile", "SolutionCode", "Tabs", "TabItem", "Card", "CardGrid", "LinkCard", "Steps", "Badge", "Icon",
    "VerdictStamp", "WillItPass", "Details", "Summary", "LinkButton", "FileTree",
}
STRING_LIT_RE = re.compile(r"'(?:[^'\\\n]|\\.)*'|\"(?:[^\"\\\n]|\\.)*\"|`(?:[^`\\]|\\.)*`")


def norm_props(attrs: str) -> str:
    def lit(m):
        s = m.group(0)[1:-1]
        # prose: has a space and a letter, or any non-ASCII letter
        if re.search(r"[^\x00-\x7f]", s) or (re.search(r"[A-Za-z]{2}", s) and re.search(r"\s", s)):
            return "S"
        return m.group(0)
    s = re.sub(r"\blang\s*=\s*(\"[a-z]+\"|'[a-z]+'|\{[^}]*\})", "", attrs)
    s = STRING_LIT_RE.sub(lit, s)
    s = re.sub(r"(['\"`])(en|vi)\1", "LANG", s)  # overview('en') / overview('vi')
    s = re.sub(r"\.(en|vi)\b", ".LANG", s)  # legend.en / legend.vi
    s = re.sub(r"\b(label|title|caption|text|note|name|desc|description|hint|msg|message|alt|tooltip|header)\s*:\s*(S|'[^'\n]*'|\"[^\"\n]*\")", r"\1:S", s)
    s = re.sub(r"\blang\s*=\s*(\"[a-z]+\"|\{[^}]*\})", "", s)
    s = re.sub(r"\b(title|caption|label|alt|aria-label|note|text|desc|description|summary)\s*=\s*S", "", s)
    s = re.sub(r"\s+", "", s)
    return s


def viz_props(p: Page):
    names = re.compile(r"(?!(?:" + "|".join(sorted(PROSE_TAGS)) + r")\b)[A-Z][A-Za-z0-9]*")
    return [(off, name, norm_props(attrs)) for off, name, attrs in tag_spans(p.nofence, names)]


# ---------------------------------------------------------------- numbers

NUM_RE = re.compile(r"(?<![\w.,\-/#])(\d{1,3}(?:[.,   ]\d{3})+(?![\d])(?:[.,]\d+)?|\d+(?:[.,]\d+)?)(?:st|nd|rd|th|s)?(?![\w])")
NUM_WORDS = {
    4: ("four", "fourth", "bốn", "tư"), 5: ("five", "fifth", "năm"), 6: ("six", "sixth", "sáu"),
    7: ("seven", "seventh", "bảy"), 8: ("eight", "eighth", "tám"), 9: ("nine", "ninth", "chín"),
    10: ("ten", "tenth", "mười"), 11: ("eleven", "eleventh", "mười một"), 12: ("twelve", "twelfth", "mười hai", "dozen"),
}


def norm_number(s: str, vi: bool, en_raw: set[str] | None = None) -> str:
    s = s.replace(" ", " ").replace(" ", " ")
    if re.fullmatch(r"\d{1,3}( \d{3})+([.,]\d+)?", s):
        s = s.replace(" ", "")
        if not vi and "," in s:
            return ""
    if vi and en_raw is not None and s in en_raw:
        vi = False  # same text on both sides ("MIT 6.006", "1,2"): read it the English way
    if vi:
        if re.fullmatch(r"\d{1,3}(\.\d{3})+(,\d+)?", s):
            s = s.replace(".", "")
        s = s.replace(",", ".")
    else:
        if re.fullmatch(r"\d{1,3}(,\d{3})+(\.\d+)?", s):
            s = s.replace(",", "")
        elif re.fullmatch(r"\d+,\d+", s):
            return ""  # "1,2" in English is a list, not a number
    if re.fullmatch(r"\d+\.\d+", s):
        s = s.rstrip("0").rstrip(".")
    return s.lstrip("0") or "0"


def prose_for_numbers(p: Page, vi: bool) -> str:
    """The page text with code, math, link targets, URLs, dates and JSX tags blanked (offsets kept);
    ProblemList notes are kept."""
    t = p.nocode
    chars = list(t)
    for off, body in list(math_spans(t)):
        end = off + len(body) + (4 if t.startswith("$$", off) else 2)
        for k in range(off, min(end, len(chars))):
            if chars[k] != "\n":
                chars[k] = " "
    t = "".join(chars)
    out, i = [], 0
    for off, name, attrs in tag_spans(t, re.compile(r"[A-Z][A-Za-z0-9]*")):
        if off < i:
            continue
        end = TAG_END[off]
        seg = t[off:end]
        b = blank(seg)
        out.append(t[i:off])
        # keep the ProblemList notes (prose), each at its own place
        for nm in re.finditer(r"\bnote\s*:\s*(['\"])((?:(?!\1).)*)\1", seg):
            b = b[:nm.start(2)] + nm.group(2) + b[nm.end(2):]
        out.append(b)
        i = end
    out.append(t[i:])
    t = "".join(out)
    t = re.sub(r"\]\([^)]*\)", lambda m: blank(m.group(0)), t)  # link targets
    t = re.sub(r"https?://\S+", lambda m: blank(m.group(0)), t)
    t = re.sub(r"\b\d{4}-\d{2}-\d{2}\b", lambda m: blank(m.group(0)), t)
    if vi:
        t = re.sub(r"\btháng \d{1,2}(\b/?)", lambda m: blank(m.group(0)), t)  # VI month number; EN has a month name
        t = re.sub(r"\b(\d{1,2}/)?\d{1,2}/(?=\d{4}\b)", lambda m: blank(m.group(0)), t)  # 2/12/2026, 12/2020: keep the year
    else:
        t = re.sub(r"(?<=\b\d{4})-\d{2}\b", lambda m: blank(m.group(0)), t)  # 2025-12: keep the year
    t = re.sub(r"</?[A-Za-z][^>\n]*>", lambda m: blank(m.group(0)), t)
    return t


def numbers_by_section(p: Page, vi: bool, en_raw_by_sec=None):
    """[(section start offset, [(offset, normalized number)], section text, raw tokens)] per H2 section;
    integers 0..3 are skipped (one / two / three are usually words)."""
    t = prose_for_numbers(p, vi)
    heads = [m.start() for m in re.finditer(r"^##[ \t]", p.nocode, re.M)]
    bounds = [0] + heads + [len(t)]
    secs = []
    for k, (a, b) in enumerate(zip(bounds, bounds[1:])):
        nums, raws = [], set()
        er = en_raw_by_sec[k] if en_raw_by_sec and k < len(en_raw_by_sec) else None
        for m in NUM_RE.finditer(t, a, b):
            raws.add(m.group(1))
            v = norm_number(m.group(1), vi, er)
            if not v or (v.isdigit() and int(v) <= 3):
                continue
            nums.append((m.start(), v))
        # numbers anywhere in the section, code font and math included: a number written in prose on
        # one side may sit in `code` or $math$ on the other
        aux = set()
        for m in NUM_RE.finditer(p.nofence, a, b):
            v = norm_number(m.group(1), vi, er)
            if v:
                aux.add(v)
        for m in re.finditer(r"\d+(?:(?:\{[.,]\}|\\,)\d+)+", p.nofence[a:b]):
            g = m.group(0).replace("\\,", "").replace("{.}", "")
            aux.add(norm_number(g.replace("{,}", "," if vi else ""), vi, er))
        secs.append((a, nums, t[a:b].lower(), raws, aux))
    return secs


def has_number_word(text: str, v: str) -> bool:
    if not v.isdigit() or int(v) not in NUM_WORDS:
        return False
    return any(re.search(r"(?<!\w)" + w + r"(?!\w)", text) for w in NUM_WORDS[int(v)])


# ---------------------------------------------------------------- comparison


def code_key(lang: str, body: str, force: bool = False) -> str:
    """What must match between EN and VI code: comments are translated on this site, code is not.

    cpp / bash / yaml: drop // and /* */ (cpp) or # (bash, yaml) comments and trailing spaces.
    text / no language: often pseudocode or a sample with translated words; keep only the numbers and
    the symbols of each line (letters dropped), lines that are only words vanish.
    md / mdx: skipped (authoring examples, translated)."""
    l = lang.lower().split()[0] if lang.strip() else ""
    if l in ("md", "mdx", "markdown"):
        return ""
    if l in ("cpp", "c++", "c", "java", "js", "ts", "javascript", "typescript"):
        s = re.sub(r"/\*.*?\*/", "", body, flags=re.S)
        s = re.sub(r"//[^\n]*", "", s)
    elif l in ("bash", "sh", "yaml", "python", "py"):
        s = re.sub(r"(^|\s)#[^\n!]*", r"\1", body)
    else:
        # text / no language: pseudocode and prose are translated (skip them); sample input / output
        # and pictures made of digits and symbols must match exactly
        if not force and re.search(r"\b[a-z]{2,}\b[ \t]+\b[a-z]{2,}\b", body):
            return ""
        s = body
    # string literals in code may be translated output messages only rarely; keep them
    return "\n".join(x.rstrip() for x in s.split("\n") if x.strip())


VI_LETTER_RE = re.compile(r"[À-ÃÈ-ÊÌÍÒ-ÕÙÚÝà-ãè-êìíò-õùúýĂăĐđĨĩŨũƠơƯưẠ-ỹ]")


def code_like(v: str) -> bool:
    """A span that is code, not a word in code font: an identifier with _ / digits / camelCase, a call
    f(...), an index a[...], a member a.b / a->b / a::b, or an expression with operators; no Vietnamese
    letters, no two English words in a row."""
    if VI_LETTER_RE.search(v) or re.search(r"\b[A-Za-z]{2,}\b[ \t]+\b[a-z]{2,}\b", v):
        return False
    if re.fullmatch(r"[A-Za-z]+", v) and not re.search(r"[a-z][A-Z]", v):
        return False  # plain word: `vector`, `Small`, `close`
    if re.fullmatch(r"[A-Za-z0-9\- ]+( [/+|] [A-Za-z0-9\- ]+)+", v) or re.fullmatch(r"\d+/\d+ [a-z]+", v):
        return False  # labels: `BFS + reconstruction`, `solved / unsolved`, `0/1 knapsack`
    if re.fullmatch(r"[\d\s.,:\-–]+(min|ms|s)?", v):
        return False  # a number or a time range
    return bool(re.search(r"[_(\[.=<>+*/%&|^!~]|::|->|[a-z][A-Z]|[A-Za-z]\d", v))


def skeleton(v: str) -> str:
    """Inline code with every word (any script) removed and spaces dropped: what a translation keeps."""
    return re.sub(r"\s+", "", re.sub(r"[^\W\d_]+", "", v.replace("\\|", "|")))


def comma_to_point(v: str) -> str:
    return re.sub(r"(?<=\d),(?=\d)", ".", v.replace("\\|", "|"))


def multiset_diff(a, b):
    ca, cb = Counter(x for _, x in a), Counter(x for _, x in b)
    return ca - cb, cb - ca


def first_off(items, value):
    for off, v in items:
        if v == value:
            return off
    return None


def compare(en: Page, vi: Page, rules: set[str]):
    out = []

    def add(rule, off, msg, sev="review", sugg=""):
        out.append({"file": vi.rel, "line": vi.line(off) if off is not None else 0, "check": f"{CHECK}/{rule}",
                    "severity": sev, "message": msg, "suggestion": sugg})

    he, hv = headings(en), headings(vi)
    sec_en_ = [h[0] for h in he if h[1] == 2]
    sec_vi_ = [h[0] for h in hv if h[1] == 2]

    def sec_of(secs, off):
        return sum(1 for s_ in secs if s_ <= off)

    def vi_line_for(eoff):
        """VI line of the H2 section that holds EN offset eoff (when the H2 counts match), else 0."""
        if eoff is None or len(sec_en_) != len(sec_vi_):
            return 0
        k = sum(1 for s_ in sec_en_ if s_ <= eoff)
        return vi.line(sec_vi_[k - 1]) if k else 1
    if "headings" in rules:
        le, lv = [h[1] for h in he], [h[1] for h in hv]
        if le != lv:
            k = next((i for i in range(min(len(le), len(lv))) if le[i] != lv[i]), min(len(le), len(lv)))
            off = hv[k][0] if k < len(hv) else (hv[-1][0] if hv else 0)
            en_h = f"{'#' * he[k][1]} {he[k][2]}" if k < len(he) else "(end)"
            vi_h = f"{'#' * hv[k][1]} {hv[k][2]}" if k < len(hv) else "(end)"
            add("headings", off, f"H2/H3 sequence differs: EN {le.count(2)} H2 + {le.count(3)} H3, VI {lv.count(2)} H2 + "
                f"{lv.count(3)} H3; first difference at heading {k + 1}: EN '{en_h}' vs VI '{vi_h}'")

    if "math" in rules:
        le_, lv_ = math_list(en), math_list(vi, True)
        me = [(o, n) for o, _, n in le_]
        mv = [(o, n) for o, _, n in lv_]
        raw_en = {n: b for _, b, n in le_}
        raw_vi = {n: b for _, b, n in lv_}
        only_en, only_vi = multiset_diff(me, mv)
        se_, sv_ = set(n for _, n in me), set(n for _, n in mv)
        # a span used on both sides, only a different number of times: a translation repeats or drops
        # short names ($i$, $n - 1$); report it only for longer formulas
        def trivial(v):
            # short pieces ($\\ge 5$, $= 0$, $i - 1$) and bare numbers move in and out of math when a
            # sentence is reworded; the numbers rule still compares the numbers
            return len(v) <= 6 or re.fullmatch(r"[\\a-z]*[0-9.^{}\\cdot]+", v) is not None
        # spans present on both sides with a different count: a translation repeats or drops a
        # reference ($O(N \\log N)$ again); not reported
        en_list = [v for v in sorted(only_en) if v not in sv_]
        vi_list = [v for v in sorted(only_vi) if v not in se_]

        def core(v):
            return re.sub(r"^(\\approx|\\sim|=|<|>|\\le|\\ge|\\ne)+|(\\approx|=|<|>|\\le|\\ge)+$", "", v)
        # a span that lost or gained a relation sign ($\\approx 2\\log_2 n$ / $2\\log_2 n$): same formula
        en_list = [v for v in en_list if not any(core(v) and core(v) == core(w) for w in vi_list + list(sv_))]
        vi_list = [w for w in vi_list if not any(core(w) and core(w) == core(v) for v in list(se_))]
        import difflib
        used = set()
        aligned = len(sec_en_) == len(sec_vi_)
        for v in en_list:
            o = first_off(me, v)
            best, br = None, 0.0
            for w in vi_list:
                if w in used:
                    continue
                if aligned and not ({sec_of(sec_vi_, o_) for o_, x in mv if x == w} & {sec_of(sec_en_, o_) for o_, x in me if x == v}):
                    continue  # pair only spans of the same H2 section
                r = difflib.SequenceMatcher(None, v, w).ratio()
                if r > br:
                    best, br = w, r
            if best is not None and br >= 0.75 and len(v) > 2:
                used.add(best)
                if (re.sub(r"[()]", "", v) == re.sub(r"[()]", "", best) or trivial(v) and trivial(best)
                        or v in best or best in v):  # a translation moved a word out of / into the span
                    continue
                add("math", first_off(mv, best), f"math span differs: EN ${raw_en[v].strip()}$ (EN line {en.line(o)}) vs VI ${raw_vi[best].strip()}$",
                    sugg=raw_en[v].strip())
            elif trivial(v):
                continue
            elif v in sv_:
                add("math", None, f"math span used {only_en[v]} more time(s) in EN: ${raw_en[v].strip()}$ (EN line {en.line(o)})")
                out[-1]["line"] = vi_line_for(o)
            else:
                add("math", None, f"math span only in EN: ${raw_en[v].strip()}$ (EN line {en.line(o)}: \"{en.line_text(o)[:100]}\")")
                out[-1]["line"] = vi_line_for(o)
        for w in vi_list:
            if w in used or trivial(w):
                continue
            if w in se_:
                add("math", first_off(mv, w), f"math span used {only_vi[w]} more time(s) in VI: ${raw_vi[w].strip()}$")
            else:
                add("math", first_off(mv, w), f"math span only in VI: ${raw_vi[w].strip()}$")

    if "code" in rules:
        fe, fv = en.fences, vi.fences
        if len(fe) != len(fv):
            add("code", fv[0][0] if fv else 0, f"fenced code block count differs: EN {len(fe)}, VI {len(fv)}")
        for k, (a, b) in enumerate(zip(fe, fv)):
            if a[1] != b[1]:
                add("code", b[0], f"fenced code block {k + 1}: language EN '{a[1]}' vs VI '{b[1]}' (EN line {en.line(a[0])})")
                continue
            ka_ = code_key(a[1], a[2])
            if ka_ and ka_ != code_key(b[1], b[2], force=True):
                la, lb = ka_.split("\n"), code_key(b[1], b[2], force=True).split("\n")
                d = next((i for i in range(min(len(la), len(lb))) if la[i] != lb[i]), min(len(la), len(lb)))
                ea = la[d] if d < len(la) else "(end)"
                eb = lb[d] if d < len(lb) else "(end)"
                add("code", b[0], f"fenced code block {k + 1} ({a[1] or 'no lang'}) differs from EN outside comments (EN line "
                    f"{en.line(a[0])}); first differing line {d + 1}: EN `{ea.strip()[:120]}` vs VI `{eb.strip()[:120]}`")

    if "inline-code" in rules:
        # inline code is often translated pseudocode (`best = tổng của đoạn mới`); compare only code-like spans
        # (no Vietnamese letters, no two words in a row), as sets: a translation may repeat a name
        ce = {v for _, v in en.inline if code_like(v)}
        cv = {v.replace("\\|", "|") for _, v in vi.inline if code_like(v)}
        ske = {skeleton(v) for _, v in en.inline}
        skv = {skeleton(v) for _, v in vi.inline}
        vi_pointed = {comma_to_point(v): v for _, v in vi.inline if re.search(r"\d,\d", v)}
        for v in sorted(ce - cv):
            if v in vi_pointed:
                w = vi_pointed[v]
                add("inline-code-decimal", first_off(vi.inline, w), f"decimal comma inside code font: VI `{w}`, EN `{v}`",
                    sugg=v)
                continue
            if skeleton(v) in skv:
                continue  # same code with translated words: `(key, vertex)` / `(khóa, đỉnh)`
            if re.sub(r"[()]", "", v) in {re.sub(r"[()]", "", w) for _, w in vi.inline}:
                continue  # `(k + 1)` / `k + 1`
            decs = re.findall(r"\d+\.\d+", v)
            if decs and all(d.replace(".", "{,}") in vi.raw or d.replace(".", ",") in vi.raw for d in decs):
                continue  # `1.25 * 10^8` written $1{,}25 \cdot 10^8$ in VI
            o = first_off(en.inline, v)
            add("inline-code", None, f"inline code only in EN: `{v}` (EN line {en.line(o)}: \"{en.line_text(o)[:100]}\")")
            out[-1]["line"] = vi_line_for(o)
        for v in sorted(cv - ce):
            if skeleton(v) in ske or comma_to_point(v) in ce:
                continue
            add("inline-code", first_off(vi.inline, v) or 0, f"inline code only in VI: `{v}`")

    if "links" in rules:
        ee, ie = links(en)
        ev, iv = links(vi)
        only_en, only_vi = multiset_diff(ee, ev)
        for v, c in sorted(only_en.items()):
            add("links", None, f"external URL only in EN (x{c}): {v} (EN line {en.line(first_off(ee, v))})")
            out[-1]["line"] = vi_line_for(first_off(ee, v))
        for v, c in sorted(only_vi.items()):
            add("links", first_off(ev, v), f"external URL only in VI (x{c}): {v}")
        only_en, only_vi = Counter(x for _, x in ie), Counter(x for _, x in iv)
        se, sv = set(only_en), set(only_vi)
        for v in sorted(se - sv):
            add("links", None, f"internal link target only in EN: {v} (EN line {en.line(first_off(ie, v))})")
            out[-1]["line"] = vi_line_for(first_off(ie, v))
        for v in sorted(sv - se):
            add("links", first_off(iv, v), f"internal link target only in VI: {v}")

    if rules & {"problemlist", "tiers"}:
        pe, pv = problem_lists(en), problem_lists(vi)
        if len(pe) != len(pv):
            add("problemlist", pv[0][0] if pv else 0, f"ProblemList count differs: EN {len(pe)}, VI {len(pv)}")
        for k, (a, b) in enumerate(zip(pe, pv)):
            ta, tb = a[1].strip().lower(), b[1].strip().lower()
            if "tiers" in rules and ta in TIER_MAP and tb != TIER_MAP[ta]:
                add("tiers", b[0], f"ProblemList {k + 1} title: EN '{a[1]}' but VI '{b[1]}' (expected '{TIER_MAP[ta].capitalize()}')")
            if "problemlist" not in rules or a[2] == b[2]:
                continue
            ka = [(e[2] or e[1]) for e in a[2]]
            kb = [(e[2] or e[1]) for e in b[2]]
            if Counter(ka) != Counter(kb):
                miss = [e for e in a[2] if (e[2] or e[1]) not in kb]
                extra = [e for e in b[2] if (e[2] or e[1]) not in ka]
                parts = []
                if miss:
                    parts.append("missing in VI: " + "; ".join(f"{e[0]} {e[1]}" for e in miss))
                if extra:
                    parts.append("only in VI: " + "; ".join(f"{e[0]} {e[1]}" for e in extra))
                add("tiers" if ta in TIER_MAP else "problemlist", b[0],
                    f"ProblemList {k + 1} ('{a[1]}') lists different problems: " + " | ".join(parts or ["duplicates differ"]))
                continue
            if ka != kb:
                add("problemlist", b[0], f"ProblemList {k + 1} ('{a[1]}'): same problems, different order")
            bm = {(e[2] or e[1]): e for e in b[2]}
            for e in a[2]:
                f = bm[e[2] or e[1]]
                # The language label after a judge name is translated: "(Chinese)" in EN is "(tiếng Trung)" in VI.
                if e != f and (e[0], e[1], *e[2:]) == (f[0], f[1].replace("(tiếng Trung)", "(Chinese)"), *f[2:]):
                    continue
                if e != f:
                    diffs = [f"{n}: EN {x!r} VI {y!r}" for n, x, y in zip(("judge", "name", "url", "rating", "verified"), e, f) if x != y]
                    ln = next((i for i, l in enumerate(vi.raw[b[0]:].split("\n")) if (e[2] or e[1]) in l), 0)
                    name_only = all(x == y for n, x, y in zip(("judge", "name", "url", "rating", "verified"), e, f) if n != "name")
                    add("problemlist", b[0], f"ProblemList entry '{e[1]}' differs: " + "; ".join(diffs)
                        + (" (name only: a translated description in the name? names stay as on the judge)" if name_only else ""),
                        sev="review" if name_only else "fix",
                        sugg=f"use the EN values: {dict(zip(('judge', 'name', 'url', 'rating', 'verified'), e))}")
                    out[-1]["line"] = vi.line(b[0]) + ln

    if "codefile" in rules:
        ce = [(n, p_, mk) for _, n, p_, mk in code_files(en)]
        cv = code_files(vi)
        if ce != [(n, p_, mk) for _, n, p_, mk in cv]:
            se = Counter(ce)
            sv = Counter((n, p_, mk) for _, n, p_, mk in cv)
            for (n, p_, mk), c in sorted((se - sv).items()):
                same_path = [x for x in cv if x[2] == p_ and x[1] == n]
                if same_path:
                    add("codefile", same_path[0][0], f"{n} {p_}: mark EN '{mk}' vs VI '{same_path[0][3]}'", sev="fix",
                        sugg=f'mark="{mk}"' if mk else "remove mark")
                else:
                    add("codefile", None, f"{n} {p_} (mark '{mk}') only in EN")
            for (n, p_, mk), c in sorted((sv - se).items()):
                if not any(x[1] == p_ and x[0] == n for x in ce):
                    add("codefile", next(x[0] for x in cv if x[2] == p_), f"{n} {p_} only in VI")
            if not (se - sv) and not (sv - se):
                add("codefile", cv[0][0], "CodeFromFile / SolutionCode blocks in a different order than EN")

    if "props" in rules:
        ve, vv = viz_props(en), viz_props(vi)
        ne, nv = [x[1] for x in ve], [x[1] for x in vv]
        if Counter(ne) != Counter(nv):
            for n, c in sorted((Counter(ne) - Counter(nv)).items()):
                add("props", None, f"component <{n}> used {c} more time(s) in EN than in VI")
            for n, c in sorted((Counter(nv) - Counter(ne)).items()):
                add("props", next(o for o, x, _ in vv if x == n), f"component <{n}> used {c} more time(s) in VI than in EN")
        else:
            by_e, by_v = {}, {}
            for o, n, a in ve:
                by_e.setdefault(n, []).append((o, a))
            for o, n, a in vv:
                by_v.setdefault(n, []).append((o, a))
            for n in by_e:
                for (oe, a), (ov, b) in zip(by_e[n], by_v[n]):
                    if a != b:
                        add("props", ov, f"<{n}> props differ from EN (EN line {en.line(oe)}): EN {a[:160]} | VI {b[:160]}")

    if "numbers" in rules:
        h2e = [h for h in he if h[1] == 2]
        h2v = [h for h in hv if h[1] == 2]
        if len(h2e) == len(h2v):
            se = numbers_by_section(en, False)
            sv = numbers_by_section(vi, True, [x[3] for x in se])
            for k, ((ae, ne_, te_, _, xe), (av, nv_, tv_, _, xv)) in enumerate(zip(se, sv)):
                only_en, only_vi = multiset_diff(ne_, nv_)
                # "four" / "bốn" on one side, 4 on the other; or the number in code / math on the other side
                only_en = Counter({v: c for v, c in only_en.items() if not has_number_word(tv_, v) and v not in xv})
                only_vi = Counter({v: c for v, c in only_vi.items() if not has_number_word(te_, v) and v not in xe})
                if not only_en and not only_vi:
                    continue
                parts = []
                for v, c in sorted(only_en.items()):
                    o = first_off(ne_, v)
                    parts.append(f"EN only {v}" + (f" x{c}" if c > 1 else "") + f" (EN line {en.line(o)}: \"{en.line_text(o)[:100]}\")")
                for v, c in sorted(only_vi.items()):
                    o = first_off(nv_, v)
                    parts.append(f"VI only {v}" + (f" x{c}" if c > 1 else "") + f" (VI line {vi.line(o)}: \"{vi.line_text(o)[:100]}\")")
                first_vi = min((first_off(nv_, v) for v in only_vi), default=None)
                line_off = first_vi if first_vi is not None else (av if k else 0)
                sec = h2v[k - 1][2] if k else "(intro)"
                add("numbers", line_off, f"numbers in section '{sec}' differ: " + "; ".join(parts))
                if line_off == 0 and k == 0:
                    out[-1]["line"] = 1
    for f in out:
        if f["line"] == 0:
            f["line"] = 1 if not he else vi.line(hv[0][0]) if hv else 1
    return out


def pairs(only: list[str] | None):
    for en in sorted(DOCS.rglob("*.md*")):
        rel = en.relative_to(DOCS)
        if rel.parts[0] == "vi" or en.stem == "404" or en.suffix not in (".md", ".mdx"):
            continue
        if only and rel.as_posix() not in only and not any(rel.as_posix().startswith(o.rstrip("/") + "/") for o in only):
            continue
        vi = DOCS / "vi" / rel
        if vi.exists():
            yield en, vi


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--only", nargs="*", help="EN paths relative to web/src/content/docs (file or folder)")
    ap.add_argument("--rules", default=",".join(RULES), help="comma-separated subset of: " + ", ".join(RULES))
    ap.add_argument("--out", default=str(DEFAULT_OUT))
    ap.add_argument("--stdout", action="store_true", help="print findings instead of writing the file")
    ap.add_argument("--summary", action="store_true", help="print counts per rule")
    args = ap.parse_args()
    rules = set(r.strip() for r in args.rules.split(",") if r.strip())
    bad = rules - set(RULES)
    if bad:
        ap.error(f"unknown rules: {', '.join(sorted(bad))}")
    findings, npairs = [], 0
    for en, vi in pairs(args.only):
        npairs += 1
        findings.extend(compare(Page(en), Page(vi), rules))
    findings.sort(key=lambda f: (f["file"], f["line"], f["check"], f["message"]))
    lines = [json.dumps(f, ensure_ascii=False) for f in findings]
    if args.stdout:
        print("\n".join(lines))
    elif not args.summary:
        Path(args.out).parent.mkdir(parents=True, exist_ok=True)
        Path(args.out).write_text("\n".join(lines) + ("\n" if lines else ""), encoding="utf-8")
    c = Counter(f["check"] for f in findings)
    pages = Counter(f["check"] for f in {(f["file"], f["check"]): f for f in findings}.values())
    print(f"{npairs} pairs, {len(findings)} findings", file=sys.stderr)
    for k in sorted(c):
        print(f"  {k}: {c[k]} findings on {pages[k]} pages", file=sys.stderr)
    return 0


if __name__ == "__main__":
    sys.exit(main())
