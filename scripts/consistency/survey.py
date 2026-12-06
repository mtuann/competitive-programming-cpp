#!/usr/bin/env python3
"""Consistency survey: measure what the site writes most often, per dimension, EN and VI separately.

For every MDX page under web/src/content/docs (EN, and the VI twins under vi/), outside front matter and
code, it counts the variants of: section headings per page type (only types lint_topics.py / lint_notes.py
do not already fix), run-in labels (vocabulary, bold vs italic, colon vs period), notation inside math,
big-O placement, powers of ten, function-name macros, numbers and units, number ranges, quotes, heading case,
code-block language tags, link texts, term variants (EN) and glossary alternates (VI), reader address in VI,
note metadata formatting, At A Glance slot openings, and index-convention statements.

Each table row: variant, count, share of the dimension, pages, and up to three examples (file:line).

Usage:
    python3 scripts/consistency/survey.py                       # markdown to stdout
    python3 scripts/consistency/survey.py --out FILE.md         # write markdown
    python3 scripts/consistency/survey.py --json FILE.json      # also write raw numbers
    python3 scripts/consistency/survey.py --only math,units     # some dimensions only (ids in --list)
    python3 scripts/consistency/survey.py --list                # dimension ids
Deterministic: pages are read in sorted order; ties sort by variant name.
"""
from __future__ import annotations

import argparse
import json
import re
import sys
from collections import Counter, defaultdict
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import common  # noqa: E402

ROOT = common.ROOT


class Tally:
    """Variants of one dimension: counts, pages, examples."""

    def __init__(self, title: str, note: str = ""):
        self.title = title
        self.note = note
        self.count: Counter = Counter()
        self.pages: dict[str, set] = defaultdict(set)
        self.examples: dict[str, list] = defaultdict(list)

    def add(self, variant: str, page, offset: int | None = None, line: int | None = None, n: int = 1):
        self.count[variant] += n
        self.pages[variant].add(page.rel)
        ex = self.examples[variant]
        if len(ex) < 3 and all(e.split(":")[0] != page.rel for e in ex):
            if line is None:
                line = page.line_of(offset) if offset is not None else 0
            ex.append(f"{page.rel}:{line}")

    def total(self) -> int:
        return sum(self.count.values())

    def rows(self, limit: int = 25):
        tot = self.total() or 1
        items = sorted(self.count.items(), key=lambda kv: (-kv[1], kv[0]))[:limit]
        return [(v, c, 100.0 * c / tot, len(self.pages[v]), self.examples[v]) for v, c in items]

    def to_json(self):
        return {"title": self.title, "note": self.note, "total": self.total(),
                "variants": [{"variant": v, "count": c, "share": round(s, 1), "pages": p, "examples": e}
                             for v, c, s, p, e in self.rows(200)]}


def md_table(t: Tally, limit: int = 25) -> str:
    out = [f"#### {t.title}", ""]
    if t.note:
        out += [t.note, ""]
    if not t.count:
        return "\n".join(out + ["(no occurrences)", ""])
    out += [f"Total {t.total()}.", "", "| variant | count | share | pages | examples |", "| --- | ---: | ---: | ---: | --- |"]
    for v, c, s, p, ex in t.rows(limit):
        vv = v.replace("|", "\\|").replace("\n", " ")
        out.append(f"| `{vv}` | {c} | {s:.1f}% | {p} | {'<br>'.join(ex)} |")
    return "\n".join(out + [""])


# --------------------------------------------------------------------------------------------------------------
# dimensions

def dim_headings(pages):
    """H2 headings per page type that the existing lints do not fix: ladders, hot sheets, cheatsheets, area pages,
    notebook workflows, docs. Topic pages (lint_topics.py) and notes (lint_notes.py) are skipped."""
    res = []
    by = defaultdict(lambda: Tally(""))
    npages = Counter()
    for p in pages:
        if p.ptype in ("topic", "note", "home", "contest", "practice"):
            continue
        key = (p.ptype, p.lang)
        npages[key] += 1
        t = by[key]
        t.title = f"H2 headings, {p.ptype} pages, {p.lang.upper()} (share = pages with the heading / all pages of the type)"
        seen = set()
        for lv, text, line in common.headings(p.raw):
            if lv == 2 and text not in seen:
                seen.add(text)
                t.add(text, p, line=line)
    for key in sorted(by):
        t = by[key]
        # share relative to pages, not total headings
        t.note = f"{npages[key]} pages."
        res.append(t)
    # heading order of the most common sections for hot sheets and ladders
    for ptype in ("hotsheet", "ladder"):
        for lang in ("en", "vi"):
            o = Tally(f"H2 order signature, {ptype} pages, {lang.upper()} (first 6 H2s, rare headings shown as *)")
            common_h = {v for v, c in by[(ptype, lang)].count.items() if c >= 20}
            for p in pages:
                if p.ptype != ptype or p.lang != lang:
                    continue
                sig = [h if h in common_h else "*" for lv, h, _ in common.headings(p.raw) if lv == 2][:6]
                o.add(" > ".join(sig), p, line=1)
            res.append(o)
    return res


LABEL_RE = [
    ("bold, colon inside", re.compile(r"(?<![*\w])\*\*([A-Za-zÀ-ỹĐđ][^*\n]{0,38}?):\*\*")),
    ("bold, period inside", re.compile(r"(?<![*\w])\*\*([A-Za-zÀ-ỹĐđ][^*\n]{0,38}?)\.\*\*")),
    ("bold, colon outside", re.compile(r"(?<![*\w])\*\*([A-Za-zÀ-ỹĐđ][^*\n]{0,38}?)\*\*:")),
    ("bold, period outside", re.compile(r"(?<![*\w])\*\*([A-Za-zÀ-ỹĐđ][^*\n]{0,38}?)\*\*\.")),
    ("italic, colon inside", re.compile(r"(?<![*\w])\*([A-Za-zÀ-ỹĐđ][^*\n]{0,38}?):\*(?!\*)")),
    ("italic, period inside", re.compile(r"(?<![*\w])\*([A-Za-zÀ-ỹĐđ][^*\n]{0,38}?)\.\*(?!\*)")),
    ("underscore italic", re.compile(r"(?<![_\w])_([A-Za-zÀ-ỹĐđ][^_\n]{0,38}?)[.:]_(?!\w)")),
]

# label families: canonical word -> regex over the label text (case-insensitive)
LABEL_FAMILIES = {
    "en": {
        "Pitfall": r"(common )?pitfalls?|trap|gotcha|caveat|watch out",
        "Proof": r"proof|proof sketch",
        "Cost / Complexity": r"cost|complexity|running time|time complexity",
        "Memory": r"memory|space",
        "Example": r"example|e\.g",
        "Idea": r"idea|key idea|the idea|observation|the observation|key observation",
        "Input / Output": r"input|output|in|out",
        "Claim / Lemma / Theorem": r"claim|lemma( \d+)?|theorem( \d+)?|corollary|proposition",
        "Invariant": r"invariant",
        "Note": r"note|remark|nb",
    },
    "vi": {
        "Bẫy": r"bẫy|bẫy thường gặp|điều cần tránh|lỗi hay gặp|lỗi dễ mắc|cạm bẫy|lưu ý",
        "Chứng minh": r"chứng minh|phác thảo chứng minh",
        "Chi phí / Độ phức tạp": r"chi phí|độ phức tạp|thời gian chạy",
        "Bộ nhớ": r"bộ nhớ",
        "Ví dụ": r"ví dụ",
        "Ý tưởng": r"ý tưởng|ý tưởng chính|nhận xét|quan sát",
        "Dữ liệu vào / ra": r"dữ liệu vào|kết quả ra|đầu vào|đầu ra|input|output",
        "Khẳng định / Bổ đề / Định lý": r"khẳng định|bổ đề( \d+)?|định lý( \d+)?|hệ quả|mệnh đề",
        "Bất biến": r"bất biến",
        "Ghi chú": r"ghi chú|chú ý",
    },
}


def dim_labels(pages):
    res = []
    for lang in ("en", "vi"):
        form = Tally(f"Run-in label form, {lang.upper()}", "A label is a bold or italic phrase of at most 40 characters ending in ':' or '.'.")
        vocab = Tally(f"Run-in label vocabulary, {lang.upper()} (top 60, any form)")
        fam = {k: Tally(f"Label family '{k}', {lang.upper()}: exact label and form") for k in LABEL_FAMILIES[lang]}
        punct = defaultdict(Counter)
        for p in pages:
            if p.lang != lang:
                continue
            s = p.text
            for name, rx in LABEL_RE:
                for m in rx.finditer(s):
                    lab = m.group(1).strip()
                    form.add(name, p, m.start())
                    key = lab
                    vocab.add(f"{key} [{name}]", p, m.start())
                    punct[lab.lower()][name] += 1
                    for fk, frx in LABEL_FAMILIES[lang].items():
                        if re.fullmatch(frx, lab, re.I):
                            fam[fk].add(f"{lab} [{name}]", p, m.start())
            # label with a title inside the bold: **Pitfall: negative remainders.**
            for m in re.finditer(r"(?<![*\w])\*\*([A-Za-zÀ-ỹĐđ ]{2,25}): [^*\n]{2,80}\*\*", s):
                lab = m.group(1)
                for fk, frx in LABEL_FAMILIES[lang].items():
                    if re.fullmatch(frx, lab, re.I):
                        fam[fk].add(f"{lab}: <title> [bold, title inside]", p, m.start())
        res += [form, vocab] + list(fam.values())
        # labels written both with ':' and with '.'
        split = Tally(f"Labels written both with a colon and with a period, {lang.upper()} (count = the less common form)",
                      "variant = label: colon count / period count. Only labels with >= 10 uses.")
        for lab, c in sorted(punct.items()):
            colon = sum(v for k, v in c.items() if "colon" in k)
            period = sum(v for k, v in c.items() if "period" in k)
            if colon + period >= 10 and colon and period:
                split.count[f"{lab}: colon {colon} / period {period}"] = min(colon, period)
                split.pages[f"{lab}: colon {colon} / period {period}"] = set()
        res.append(split)
    return res


def outside_text(math: str) -> str:
    """Math with \\text{...}-like groups blanked."""
    out, i = [], 0
    pat = re.compile(r"\\(text|textrm|textbf|textit|mbox|texttt|textsf|textnormal)\s*\{")
    while i < len(math):
        m = pat.match(math, i)
        if m:
            depth, j = 1, m.end()
            while j < len(math) and depth:
                depth += {"{": 1, "}": -1}.get(math[j], 0)
                j += 1
            out.append(" " * (j - i))
            i = j
            continue
        out.append(math[i])
        i += 1
    return "".join(out)


MATH_DIMS = {
    "log": [("\\log", r"\\log\b"), ("bare log", r"(?<![\\\w])log(?![a-zA-Z])"), ("\\lg", r"\\lg\b"),
            ("\\operatorname{log}/\\mathrm{log}", r"\\(operatorname|mathrm)\{log")],
    "less/greater or equal": [("\\le / \\ge", r"\\[lg]e(?![a-zA-Z])"), ("\\leq / \\geq", r"\\[lg]eq\b"),
                              ("<=", r"<="), (">=", r">="), ("Unicode ≤ ≥", r"[≤≥]"), ("\\leqslant/\\geqslant", r"\\(leq|geq)slant")],
    "not equal": [("\\ne", r"\\ne(?![a-zA-Z])"), ("\\neq", r"\\neq\b"), ("!=", r"!="), ("Unicode ≠", r"≠")],
    "dots": [("\\dots", r"\\dots\b"), ("\\ldots", r"\\ldots\b"), ("\\cdots", r"\\cdots\b"), ("...", r"(?<!\.)\.\.\.(?!\.)"),
             (".. (range)", r"(?<![.\\])\.\.(?!\.)"), ("Unicode …", r"…")],
    "mod": [("\\bmod", r"\\bmod\b"), ("\\pmod", r"\\pmod\b"), ("\\mod", r"\\mod\b"), ("bare mod", r"(?<![\\\w{])mod\b"),
            ("\\operatorname{mod}/\\mathrm{mod}", r"\\(operatorname|mathrm)\{mod\}"), ("\\%", r"\\%")],
    "multiplication": [("\\cdot", r"\\cdot\b"), ("\\times", r"\\times\b"), ("*", r"(?<![\^_{])\*(?!\})"), ("Unicode × ·", r"[×·]")],
    "big-O": [("O(", r"(?<![\\\w])O\s*\("), ("\\mathcal{O}", r"\\mathcal\s*\{?O"), ("\\operatorname{O}/\\mathrm{O}", r"\\(operatorname|mathrm)\{O\}"),
              ("\\Theta", r"\\Theta\b"), ("\\tilde O", r"\\tilde\s*\{?O")],
    "function names": [("\\operatorname{..}", r"\\operatorname\*?\{"), ("\\mathrm{..}", r"\\mathrm\{"), ("\\text{..}", r"\\text\{"),
                       ("\\mathit{..}", r"\\mathit\{"), ("\\texttt{..}", r"\\texttt\{"), ("\\textrm{..}", r"\\textrm\{")],
    "floor/ceil": [("\\lfloor / \\lceil", r"\\l(floor|ceil)\b"), ("Unicode ⌊ ⌈", r"[⌊⌈]"), ("\\left\\lfloor", r"\\left\s*\\lfloor")],
    "arrows (implies)": [("\\Rightarrow", r"\\Rightarrow\b"), ("\\implies", r"\\implies\b"), ("\\to", r"\\to\b"), ("\\rightarrow", r"\\rightarrow\b"),
                         ("=>", r"=>"), ("->", r"->"), ("Unicode → ⇒", r"[→⇒]")],
    "set braces": [("\\{ \\}", r"\\\{"), ("\\lbrace", r"\\lbrace\b")],
    "minus sign": [("ASCII -", r"(?<![\\\w])-(?!\>)"), ("Unicode −", r"−")],
    "infinity": [("\\infty", r"\\infty\b"), ("Unicode ∞", r"∞"), ("INF", r"\bINF\b")],
}


def dim_math(pages):
    res = []
    for lang in ("en", "vi"):
        for dim, variants in MATH_DIMS.items():
            t = Tally(f"Math notation: {dim}, {lang.upper()} (inside $...$ / $$...$$, outside \\text{{}})")
            for p in pages:
                if p.lang != lang:
                    continue
                for off, body, disp in p.math:
                    b = outside_text(body)
                    for name, rx in variants:
                        for m in re.finditer(rx, b):
                            t.add(name, p, off + 1 + m.start())
            res.append(t)
        # function names: which macro wraps the common names
        names = Tally(f"Function-name macro by name, {lang.upper()} (common multi-letter names inside math)")
        for p in pages:
            if p.lang != lang:
                continue
            for off, body, disp in p.math:
                for m in re.finditer(r"\\(operatorname\*?|mathrm|text|mathit|texttt)\{([A-Za-z]{2,12})\}", body):
                    nm = m.group(2)
                    if nm.lower() in {"lca", "dist", "gcd", "lcm", "dp", "pref", "sum", "cnt", "cost", "lowbit", "rank", "par", "depth", "size", "sz",
                                      "mex", "inv", "ans", "len", "opt", "argmin", "argmax", "lis", "mid", "low", "tin", "tout", "deg", "lcp", "sa", "suf", "nxt"}:
                        names.add(f"\\{m.group(1)}{{{nm}}}", p, off)
                # bare multi-letter names that KaTeX sets as a product of italics
                for m in re.finditer(r"(?<![\\\w{])(lca|dist|dp|pref|cnt|lowbit|ans|lcp|sz|deg|mex)(?=\s*[\[(_])", outside_text(body)):
                    names.add(f"bare {m.group(1)} (italic letters)", p, off)
        res.append(names)
    return res


def dim_bigo(pages):
    res = []
    for lang in ("en", "vi"):
        t = Tally(f"Where big-O is written, {lang.upper()} (count of O( occurrences)")
        per_type = defaultdict(Counter)
        for p in pages:
            if p.lang != lang:
                continue
            raw = common.strip_imports_exports(common.strip_code(common.strip_front_matter(p.raw)))
            for m in re.finditer(r"`[^`\n]*`", raw):
                if re.search(r"(?<![\w])O\(", m.group(0)):
                    t.add("inline code `O(...)`", p, m.start())
                    per_type[p.ptype]["code"] += 1
            for off, body, disp in p.math:
                for m in re.finditer(r"(?<![\\\w])O\s*\(", body):
                    t.add("math $O(...)$", p, off)
                    per_type[p.ptype]["math"] += 1
            for m in re.finditer(r"(?<![\w`$\\])O\((?=[^)\n]{0,40}\))", p.text):
                t.add("plain text O(...)", p, m.start())
                per_type[p.ptype]["plain"] += 1
        res.append(t)
        pt = Tally(f"Big-O placement by page type, {lang.upper()} (variant = type: code / math / plain)")
        for ty, c in sorted(per_type.items()):
            k = f"{ty}: code {c['code']} / math {c['math']} / plain {c['plain']}"
            pt.count[k] = sum(c.values())
        res.append(pt)
    return res


def dim_powers(pages):
    res = []
    for lang in ("en", "vi"):
        t = Tally(f"Powers of ten (limits), {lang.upper()}")
        for p in pages:
            if p.lang != lang:
                continue
            for off, body, disp in p.math:
                b = outside_text(body)
                for name, rx in (("math 10^k", r"10\s*\^\s*\{?\d+"), ("math a \\cdot 10^k", r"\d\s*\\cdot\s*10\s*\^"),
                                 ("math a \\times 10^k", r"\d\s*\\times\s*10\s*\^"), ("math 1e5 style", r"(?<![\w.])\d+(\.\d+)?e\d+\b"),
                                 ("math a*10^k", r"\d\s*\*\s*10\s*\^")):
                    for m in re.finditer(rx, b):
                        t.add(name, p, off)
            s = p.text
            for name, rx in (("prose 10^k (caret, no math)", r"(?<![\w$])10\^\{?\d+"), ("prose 1e5 style", r"(?<![\w.\-/#])\d+(\.\d+)?e\d+\b"),
                             ("prose superscript 10⁵", r"10[⁰¹²³⁴⁵⁶⁷⁸⁹]+"), ("prose a·10^k / a*10^k", r"\d\s*[·*×]\s*10\^")):
                for m in re.finditer(rx, s):
                    t.add(name, p, m.start())
            for a, b in p.jsx:
                for q in re.finditer(r"'[^'\n]*'|\"[^\"\n]*\"", p.prose[a:b]):
                    for name, rx in (("component prop: caret 10^5", r"(?<![\w$])10\^\{?\d+"), ("component prop: superscript 10⁵", r"10[⁰¹²³⁴⁵⁶⁷⁸⁹]+"),
                                     ("component prop: 1e5", r"(?<![\w.])\d+e\d+\b"), ("component prop: $math$", r"\$[^$]+\$")):
                        for m in re.finditer(rx, q.group(0)):
                            t.add(name, p, a + q.start())
            raw = common.strip_imports_exports(common.strip_code(common.strip_front_matter(p.raw)))
            for m in re.finditer(r"`[^`\n]*`", raw):
                c = m.group(0)
                if re.search(r"(?<![\w.])\d+e\d+\b", c) and not re.search(r"[;=(]", c):
                    t.add("inline code 1e5 (no statement)", p, m.start())
                elif re.fullmatch(r"`\d[\d ·*x×^.]*10\^\d+`|`10\^\d+`", c):
                    t.add("inline code 10^5", p, m.start())
        res.append(t)
    return res


UNIT_RX = [
    ("NNN MB", r"\b\d+(\.\d+)? MB\b"), ("NNNMB", r"\b\d+MB\b"), ("NNN Mb / mb", r"\b\d+ ?(Mb|mb)\b"), ("NNN MiB", r"\b\d+ ?MiB\b"),
    ("NNN megabytes", r"\b\d+ megabytes?\b"), ("NNN KB/kB", r"\b\d+ ?(KB|kB|KiB)\b"), ("NNN GB", r"\b\d+ ?GB\b"),
]
TIME_RX = [
    ("N s", r"\b\d+(\.\d+)? s\b(?![-'])"), ("Ns", r"\b\d+(\.\d+)?s\b"), ("N second(s)", r"\b\d+(\.\d+)? seconds?\b"),
    ("N sec", r"\b\d+(\.\d+)? ?secs?\b"), ("N ms", r"\b\d+ ms\b"), ("Nms", r"\b\d+ms\b"),
    ("VI N giây", r"\b\d+(\.\d+|,\d+)? giây\b"),
]


def dim_units(pages):
    res = []
    for lang in ("en", "vi"):
        mem = Tally(f"Memory units in prose, {lang.upper()}")
        tim = Tally(f"Time units in prose, {lang.upper()}")
        thou = Tally(f"Large integers in prose, {lang.upper()} (5+ digits)")
        dec = Tally(f"Decimal separator in prose, {lang.upper()} (d.d vs d,d with 1-2 decimals, not a version/IP)")
        rng = Tally(f"Numeric ranges in prose, {lang.upper()} (N-M with a hyphen vs N–M en dash vs 'N to M')")
        for p in pages:
            if p.lang != lang:
                continue
            s = p.text
            for name, rx in UNIT_RX:
                for m in re.finditer(rx, s):
                    mem.add(name, p, m.start())
            for name, rx in TIME_RX:
                for m in re.finditer(rx, s):
                    tim.add(name, p, m.start())
            for m in re.finditer(r"(?<![\w.,/#\-])(\d{1,3}(?:,\d{3})+|\d{1,3}(?: \d{3})+|\d{1,3}(?:\.\d{3}){1,}|\d{1,3}(?:\u202f\d{3})+|\d{1,3}(?:\u00a0\d{3})+|\d{5,})(?![\w.,]\d)", s):
                v = m.group(1)
                if re.fullmatch(r"\d{5,}", v):
                    # skip problem ids / years / ratings in brackets
                    line = p.line_text(p.line_of(m.start()))
                    if re.search(r"\b(CF|Codeforces|AtCoder|CSES|task|problem|Gym|#)\b", line, re.I) and len(v) <= 6:
                        continue
                    name = "no separator 12345"
                elif "," in v:
                    name = "comma 12,345"
                elif "." in v:
                    name = "dot 12.345"
                elif "\u202f" in v or "\u00a0" in v:
                    name = "narrow/nbsp space 12 345"
                else:
                    name = "space 12 345"
                thou.add(name, p, m.start())
            for m in re.finditer(r"(?<![\w.,\d])(\d+)([.,])(\d{1,2})(?![\d.,]\d|\w)", s):
                ctx = s[max(0, m.start() - 12):m.end() + 12]
                if re.search(r"(Lemma|Theorem|Bổ đề|Định lý|Step|Bước|section|mục|v\d|C\+\+|version|phiên bản)", ctx, re.I):
                    continue
                if m.group(2) == "," and re.match(r"\s*\d", s[m.end():m.end() + 2]):
                    continue  # list "1, 2, 3" is not a decimal
                if m.group(2) == "," and s[m.end():m.end() + 1] == " ":
                    pass
                tag = "dot d.d" if m.group(2) == "." else "comma d,d"
                if m.group(2) == ",":
                    # a list "1,2" without spaces is rare in prose; treat as decimal only when followed by a unit or space-word
                    if not re.match(r"\s*(giây|s\b|MB|%|lần|triệu|tỷ|nghìn|ngàn|x\b|×)", s[m.end():m.end() + 8]):
                        continue
                dec.add(tag, p, m.start())
            for m in re.finditer(r"(?<![\w.\-/#–])(\d{1,6})\s?([-–—])\s?(\d{1,6})(?![\w.\-–/])", s):
                line = p.line_text(p.line_of(m.start()))
                if re.search(r"\d{4}-\d{2}-\d{2}", line) and m.group(2) == "-" and len(m.group(1)) == 4:
                    continue
                a, d, b = m.groups()
                sp = " " in m.group(0)
                name = {"-": "hyphen", "–": "en dash", "—": "em dash"}[d] + (" (spaced)" if sp else "")
                if d == "-" and sp:
                    name = "hyphen spaced (minus?)"
                rng.add(name, p, m.start())
        res += [mem, tim, thou, dec, rng]
    return res


def strip_tags(line: str) -> str:
    line = re.sub(r"<[A-Za-z/][^>]*>", " ", line)
    line = re.sub(r"\{\s*judge:.*", " ", line)
    line = re.sub(r"\b[a-zA-Z]+=\"[^\"]*\"", " ", line)
    line = re.sub(r"\b[a-zA-Z]+=\{[^}]*\}", " ", line)
    return line


def dim_quotes(pages):
    res = []
    for lang in ("en", "vi"):
        dq = Tally(f"Double quotes in prose, {lang.upper()} (pairs; JSX attributes and code removed)")
        ap = Tally(f"Apostrophes in prose, {lang.upper()}")
        for p in pages:
            if p.lang != lang:
                continue
            lines = p.text.split("\n")
            pos = 0
            for i, line in enumerate(lines, 1):
                L = strip_tags(line)
                if L.strip().startswith(("{", "title:", "note:", "description:")) or re.search(r"\b(name|url|judge):\s*'", L):
                    pass
                for m in re.finditer(r"\"[^\"\n]{1,200}\"", L):
                    dq.add('straight "..."', p, line=i)
                for m in re.finditer(r"“[^”\n]{1,200}”", L):
                    dq.add("curly “...”", p, line=i)
                for m in re.finditer(r"„[^”“\n]{1,200}[”“]", L):
                    dq.add("low „...”", p, line=i)
                for m in re.finditer(r"«[^»\n]{1,200}»", L):
                    dq.add("guillemets «...»", p, line=i)
                for m in re.finditer(r"(?<=[A-Za-z])'(?=[a-z])", L):
                    ap.add("straight '", p, line=i)
                for m in re.finditer(r"(?<=[A-Za-z])’(?=[a-z])", L):
                    ap.add("curly ’", p, line=i)
        res += [dq, ap]
    return res


SMALL = {"a", "an", "the", "and", "or", "nor", "but", "for", "of", "in", "on", "at", "to", "by", "vs", "vs.", "with", "as", "from", "into", "per", "via", "is", "if", "than"}


def heading_case(text: str) -> str | None:
    t = re.sub(r"`[^`]*`|\$[^$]*\$|\[[^\]]*\]\([^)]*\)|\([^)]*\)", " ", text)
    words = [w for w in re.split(r"[\s/:,–—-]+", t) if re.match(r"[A-Za-z]", w)]
    if len(words) < 3:
        return None
    rest = words[1:]
    cap = [w for w in rest if w.lower() not in SMALL]
    if not cap:
        return None
    upper = sum(1 for w in cap if w[0].isupper())
    if upper == len(cap):
        return "Title Case"
    if upper == 0:
        return "sentence case"
    # proper nouns in sentence case are common: call it sentence case if most are lower
    lower_words = [w for w in cap if w[0].islower()]
    return "mixed (mostly Title)" if len(lower_words) <= len(cap) / 3 else "sentence case (with proper nouns)"


def dim_heading_case(pages):
    res = []
    for lv in (2, 3):
        t = Tally(f"EN H{lv} heading case (headings with 3+ words)")
        per = defaultdict(Counter)
        for p in pages:
            if p.lang != "en":
                continue
            for level, text, line in common.headings(p.raw):
                if level != lv:
                    continue
                c = heading_case(text)
                if c:
                    t.add(c, p, line=line)
                    per[p.ptype][c] += 1
        res.append(t)
        pt = Tally(f"EN H{lv} heading case by page type (variant = type: Title / sentence / mixed)")
        for ty, c in sorted(per.items()):
            k = f"{ty}: Title {c['Title Case']} / sentence {c['sentence case'] + c['sentence case (with proper nouns)']} / mixed {c['mixed (mostly Title)']}"
            pt.count[k] = sum(c.values())
        res.append(pt)
    vt = Tally("VI H2/H3 heading case (first letter capital, rest lowercase except names)")
    for p in pages:
        if p.lang != "vi":
            continue
        for level, text, line in common.headings(p.raw):
            if level not in (2, 3):
                continue
            words = [w for w in re.sub(r"`[^`]*`|\$[^$]*\$|\([^)]*\)", " ", text).split() if re.match(r"[^\W\d_]", w)]
            if len(words) < 3:
                continue
            vi_words = [w for w in words[1:] if re.search(r"[À-ỹđĐ]", w)]
            if not vi_words:
                continue
            up = sum(1 for w in vi_words if w[0].isupper())
            vt.add("Vietnamese words capitalized (Title Case)" if up >= max(2, len(vi_words) * 0.6) else "sentence case", p, line=line)
    res.append(vt)
    return res


def dim_codeblocks(pages):
    res = []
    for lang in ("en", "vi"):
        t = Tally(f"Code-block language tags, {lang.upper()}")
        for p in pages:
            if p.lang != lang:
                continue
            body = common.strip_front_matter(p.raw)
            fence = None
            for i, line in enumerate(body.split("\n"), 1):
                m = re.match(r"^\s*(```+|~~~+)\s*([^\s{]*)", line)
                if not m:
                    continue
                if fence:
                    if m.group(1)[0] == fence[0] and len(m.group(1)) >= len(fence) and not m.group(2):
                        fence = None
                    continue
                fence = m.group(1)
                t.add(m.group(2) or "(none)", p, line=i)
        res.append(t)
    return res


def dim_links(pages):
    res = []
    for lang in ("en", "vi"):
        t = Tally(f"Link text style, {lang.upper()}")
        for p in pages:
            if p.lang != lang:
                continue
            raw = common.strip_imports_exports(common.strip_code(common.strip_front_matter(p.raw)))
            for m in re.finditer(r"(?<!!)\[([^\]\n]{1,200})\]\(([^)\s]+)\)", raw):
                text, url = m.groups()
                ext = url.startswith("http")
                kind = "external" if ext else "internal"
                if re.fullmatch(r"https?://\S+", text):
                    name = f"{kind}: URL as text"
                elif re.fullmatch(r"(here|this|link|this link|this page|đây|tại đây|link này|trang này)", text.strip(), re.I):
                    name = f"{kind}: 'here' / 'this'"
                elif text.startswith("`") and text.endswith("`"):
                    name = f"{kind}: code text"
                else:
                    name = f"{kind}: descriptive text"
                t.add(name, p, m.start())
            for m in re.finditer(r"<https?://[^>]+>", raw):
                t.add("autolink <https://...>", p, m.start())
            for m in re.finditer(r"(?<![(\[<\"'=])https?://[^\s)\]>'\"]+", common.strip_inline_code(raw)):
                line = p.line_text(p.line_of(m.start()))
                if "url:" in line or "href=" in line:
                    continue
                t.add("bare URL in text", p, m.start())
        res.append(t)
    return res


EN_TERMS = {
    "segment tree": [("segment tree", r"\bsegment trees?\b"), ("segtree", r"\bsegtrees?\b"), ("seg tree", r"\bseg trees?\b"), ("ST (abbrev.)", r"\bST\b")],
    "Fenwick tree": [("Fenwick tree", r"\bFenwick trees?\b"), ("fenwick (lowercase)", r"\bfenwick\b"), ("BIT", r"\bBITs?\b"),
                     ("binary indexed tree", r"\b[Bb]inary [Ii]ndexed [Tt]rees?\b")],
    "DSU": [("DSU", r"\bDSUs?\b"), ("union-find", r"\b[Uu]nion[- ][Ff]ind\b"), ("disjoint set union", r"\b[Dd]isjoint[- ]set union\b"),
            ("disjoint sets", r"\b[Dd]isjoint sets\b")],
    "index base": [("0-based / 1-based", r"\b[01]-based\b"), ("0-indexed / 1-indexed", r"\b[01]-indexed\b"),
                   ("zero-based / one-based", r"\b(zero|one)-based\b"), ("zero-indexed / one-indexed", r"\b(zero|one)-indexed\b"),
                   ("0-index / 1-index (noun)", r"\b[01]-index\b")],
    "test case": [("test case", r"\btest cases?\b"), ("testcase", r"\btestcases?\b"), ("test-case", r"\btest-cases?\b")],
    "edge case": [("edge case", r"\bedge cases?\b"), ("corner case", r"\bcorner cases?\b"), ("edge-case (noun)", r"\bedge-cases\b")],
    "brute force (noun)": [("brute force", r"\bbrute force\b"), ("bruteforce", r"\bbruteforce\b"), ("brute-force", r"\bbrute-force\b"), ("brute", r"\bbrute\b(?![- ]force)")],
    "DP": [("DP", r"\bDP\b"), ("dp (lowercase word)", r"(?<![\w\[`])dp(?![\w\[(`])"), ("dynamic programming", r"\b[Dd]ynamic programming\b")],
    "subarray": [("subarray", r"\bsubarrays?\b"), ("sub-array", r"\bsub-arrays?\b"), ("contiguous subsequence", r"\bcontiguous subsequences?\b")],
    "two pointers": [("two pointers", r"\b[Tt]wo pointers\b"), ("two-pointer", r"\b[Tt]wo-pointers?\b"), ("2 pointers", r"\b2 pointers\b")],
    "sqrt decomposition": [("sqrt decomposition", r"\b[Ss]qrt decomposition\b"), ("square root decomposition", r"\b[Ss]quare[- ]root decomposition\b"),
                           ("√ decomposition", r"√[ -]?decomposition")],
    "bitmask": [("bitmask", r"\bbitmasks?\b"), ("bit mask", r"\bbit masks?\b"), ("bit-mask", r"\bbit-masks?\b")],
    "Codeforces": [("Codeforces", r"\bCodeforces\b"), ("CodeForces", r"\bCodeForces\b"), ("codeforces (lowercase)", r"(?<![/.\w])codeforces(?![./\w])")],
    "C++": [("C++", r"\bC\+\+"), ("c++", r"(?<![\w-])c\+\+")],
    "lowercase / uppercase": [("lowercase", r"\blowercase\b"), ("lower-case", r"\blower-case\b"), ("lower case", r"\blower case\b")],
    "time limit": [("time limit", r"\btime limits?\b"), ("TL", r"\bTL\b"), ("time-limit", r"\btime-limits?\b")],
    "memory limit": [("memory limit", r"\bmemory limits?\b"), ("ML", r"\bML\b")],
    "TLE / WA": [("TLE", r"\bTLE\b"), ("Time Limit Exceeded", r"\b[Tt]ime [Ll]imit [Ee]xceeded\b"), ("WA", r"\bWA\b"), ("Wrong Answer", r"\b[Ww]rong [Aa]nswer\b")],
    "precompute": [("precompute", r"\bprecomput"), ("pre-compute", r"\bpre-comput")],
    "nonnegative": [("nonnegative", r"\bnonnegative\b"), ("non-negative", r"\bnon-negative\b")],
    "lower bound function": [("lower_bound (code)", r"lower_bound"), ("lower bound (prose)", r"\blower bound\b")],
    "LCA": [("LCA", r"\bLCA\b"), ("lowest common ancestor", r"\b[Ll]owest common ancestor\b"), ("least common ancestor", r"\b[Ll]east common ancestor\b")],
}

VI_TERMS = {
    "brute force": [("vét cạn", r"vét cạn"), ("duyệt trâu / trâu", r"(duyệt )?trâu\b"), ("duyệt toàn bộ", r"duyệt toàn bộ"), ("brute force (EN only)", r"brute[- ]force(?!\))")],
    "subarray": [("đoạn con", r"đoạn con"), ("mảng con", r"mảng con"), ("dãy con liên tiếp", r"dãy con liên tiếp")],
    "string": [("xâu", r"\bxâu\b"), ("chuỗi (excl. chuỗi lũy thừa/số)", r"\bchuỗi\b(?! (lũy thừa|số|hình thức|Taylor|con trỏ))")],
    "binary search": [("tìm kiếm nhị phân", r"tìm kiếm nhị phân"), ("chặt nhị phân", r"chặt nhị phân"), ("binary search (EN only)", r"binary search(?!\))")],
    "dynamic programming": [("quy hoạch động", r"quy hoạch động"), ("QHĐ", r"\bQHĐ\b"), ("DP", r"\bDP\b")],
    "segment tree": [("cây phân đoạn", r"cây phân đoạn"), ("cây đoạn", r"cây đoạn"), ("segment tree (EN only)", r"segment tree(?!\))"), ("IT (cây IT)", r"\bcây IT\b")],
    "Fenwick tree": [("cây Fenwick", r"cây Fenwick"), ("Fenwick tree", r"Fenwick tree"), ("BIT", r"\bBIT\b")],
    "prefix sum": [("tổng tiền tố", r"tổng tiền tố"), ("mảng cộng dồn / tổng cộng dồn", r"(mảng|tổng) cộng dồn"), ("prefix sum (EN only)", r"prefix sums?(?!\))")],
    "edge case": [("trường hợp biên", r"trường hợp biên"), ("trường hợp đặc biệt", r"trường hợp đặc biệt"), ("trường hợp góc / corner", r"trường hợp góc"),
                  ("test biên", r"test biên"), ("edge case (EN only)", r"edge cases?(?!\))")],
    "test case": [("test", r"\btest\b"), ("bộ test", r"bộ test"), ("ca kiểm thử", r"ca kiểm thử")],
    "testing kit": [("bộ kiểm thử", r"bộ kiểm thử"), ("bộ test", r"bộ test"), ("kit", r"\bkit\b"), ("bộ kit", r"bộ kit")],
    "index base": [("đánh số từ 0/1", r"đánh số từ [01]"), ("chỉ số từ 0/1", r"chỉ số (bắt đầu )?từ [01]"), ("0-based/1-based", r"\b[01]-based\b"),
                   ("0-indexed/1-indexed", r"\b[01]-indexed\b")],
    "overflow": [("tràn số", r"tràn số"), ("tràn (alone)", r"\btràn\b(?! số)"), ("overflow (EN only)", r"\boverflow\b(?!\))")],
    "query": [("truy vấn", r"truy vấn"), ("câu hỏi (as query)", r"câu hỏi (tổng|đoạn|min|max)")],
    "invariant": [("bất biến", r"bất biến"), ("invariant (EN only)", r"\binvariant\b(?!\))")],
    "greedy": [("tham lam", r"tham lam"), ("greedy (EN only)", r"\bgreedy\b(?!\))")],
    "vertex / node": [("đỉnh", r"\bđỉnh\b"), ("nút", r"\bnút\b"), ("node (EN)", r"\bnodes?\b")],
}


def dim_terms(pages):
    res = []
    for lang, table in (("en", EN_TERMS), ("vi", VI_TERMS)):
        for concept, variants in table.items():
            t = Tally(f"Term variants '{concept}', {lang.upper()} (prose outside code and math)")
            for p in pages:
                if p.lang != lang:
                    continue
                s = p.text
                for name, rx in variants:
                    for m in re.finditer(rx, s):
                        t.add(name, p, m.start())
            res.append(t)
    return res


def dim_address(pages):
    t = Tally("VI reader address (prose, outside code/math; TeacherNote blocks counted separately)",
              "'ta' and 'chúng ta' are the inclusive 'we' of math proofs; 'các bạn' is the plural of 'bạn'.")
    rx = [("bạn", r"(?<!các )(?<!những )\bbạn\b"), ("các bạn (not 'các bạn nam/nữ')", r"\bcác bạn\b(?! (nam|nữ))"), ("em (not 'anh em')", r"(?<!anh )\bem\b"), ("các em", r"\bcác em\b"), ("mình (not của/chính/tự/một/riêng mình)", r"(?<!của )(?<!chính )(?<!tự )(?<!một )(?<!riêng )\bmình\b"),
          ("chúng ta", r"\bchúng ta\b"), ("ta (alone)", r"(?<!chúng )\bta\b"), ("chúng mình", r"\bchúng mình\b"), ("học sinh", r"\bhọc sinh\b")]
    tt = Tally("VI reader address inside TeacherNote blocks")
    for p in pages:
        if p.lang != "vi":
            continue
        s = p.text
        teacher = [(m.start(), m.end()) for m in re.finditer(r"<TeacherNote>.*?</TeacherNote>", p.nomath, re.S)]
        for name, r in rx:
            for m in re.finditer(r, s, re.I):
                inside = any(a <= m.start() < b for a, b in teacher)
                (tt if inside else t).add(name, p, m.start())
    # "mình" as "self" (của mình, chính mình) vs pronoun
    t2 = Tally("VI 'mình': reflexive (của mình / chính mình / tự mình) vs other")
    for p in pages:
        if p.lang != "vi":
            continue
        for m in re.finditer(r"\bmình\b", p.text, re.I):
            before = p.text[max(0, m.start() - 8):m.start()].lower()
            k = "reflexive" if re.search(r"(của|chính|tự|bản thân)\s*$", before) else "other (likely pronoun)"
            t2.add(k, p, m.start())
    return [t, tt, t2]


def dim_note_meta(pages):
    res = []
    for lang in ("en", "vi"):
        t = Tally(f"Note metadata value formatting, {lang.upper()} (field: backticked / link / plain)")
        for p in pages:
            if p.lang != lang or p.ptype != "note":
                continue
            for i, line in enumerate(p.raw.split("\n")[:40], 1):
                m = re.match(r"^- ([^:`*]{3,30}): (.*)$", line)
                if not m:
                    continue
                field, val = m.groups()
                if val.startswith("`"):
                    k = "backticked"
                elif val.startswith("["):
                    k = "link"
                else:
                    k = "plain"
                t.add(f"{field}: {k}", p, line=i)
        res.append(t)
        ss = Tally(f"Statement Summary bullet labels, {lang.upper()} (notes)")
        for p in pages:
            if p.lang != lang or p.ptype != "note":
                continue
            lines = p.raw.split("\n")
            start = next((i for i, l in enumerate(lines) if l.strip() in ("## Statement Summary", "## Tóm tắt đề")), None)
            if start is None:
                continue
            for i in range(start + 1, min(len(lines), start + 40)):
                l = lines[i]
                if l.startswith("## "):
                    break
                m = re.match(r"^- (\*\*)?([^:*`$]{2,25}?):(\*\*)? ", l)
                if m:
                    ss.add(("bold " if m.group(1) else "") + m.group(2), p, line=i + 1)
        res.append(ss)
    return res


def dim_glance(pages):
    """At A Glance slot openings and the Template line convention statement (topic pages)."""
    res = []
    slots = {"en": ["Use when", "Do not use when", "Key idea", "Complexity", "Template", "Main trap"],
             "vi": ["Dùng khi", "Không dùng khi", "Ý tưởng chính", "Độ phức tạp", "Template", "Bẫy chính"]}
    for lang in ("en", "vi"):
        for slot in slots[lang]:
            t = Tally(f"At A Glance '{slot}' slot shape, {lang.upper()} (first words or nested list)")
            for p in pages:
                if p.lang != lang or p.ptype != "topic":
                    continue
                lines = p.raw.split("\n")
                for i, l in enumerate(lines):
                    m = re.match(rf"^- \*\*{re.escape(slot)}:\*\*(.*)$", l)
                    if m:
                        rest = m.group(1).strip()
                        if not rest:
                            shape = "nested list"
                        else:
                            words = re.sub(r"\[([^\]]*)\]\([^)]*\)", r"\1", rest)
                            words = re.sub(r"`[^`]*`", "CODE", words)
                            words = re.sub(r"\$[^$]*\$", "MATH", words)
                            shape = " ".join(words.split()[:2]).rstrip(",:;.")
                        t.add(shape, p, line=i + 1)
                        break
            res.append(t)
    return res


CONV_RX = r"(0-based|1-based|đánh số từ [01]|\b[01]\.\.|\[1, ?n\]|\[0, ?n|1\.\.n|0\.\.n|a\[1|a\[0|\[l, ?r\]|half-open|nửa mở|inclusive|bao gồm|bit 0|vertices 1|đỉnh 1|node 1|nút 1|dp\[0|items? 1|vật 1|judge|protocol|giao thức)"


def dim_convention(pages):
    t = Tally("Index convention on topic pages (EN): how the At A Glance Template bullet states it")
    for p in pages:
        if p.lang != "en" or p.ptype != "topic":
            continue
        fm = common.front_matter(p.raw)
        if not re.search(r"^pageType:", fm, re.M):
            continue
        lines = p.raw.split("\n")
        idx = next((i for i, l in enumerate(lines) if l.startswith("- **Template:**")), None)
        if idx is None:
            t.add("no Template bullet", p, line=0)
            continue
        block = [lines[idx]]
        for l in lines[idx + 1:]:
            if l.startswith("- ") or l.startswith("#") or not l.strip():
                break
            block.append(l)
        text = "\n".join(block)
        if re.search(r"\*\*Convention:\*\*", text):
            k = "nested **Convention:** bullet"
        elif re.search(CONV_RX, text, re.I):
            k = "stated inline in the Template line"
        elif re.search(r"same convention as|cùng quy ước", text, re.I):
            k = "borrowed ('same convention as ...')"
        elif re.search(r"templates:\s*\[\s*\]", fm):
            k = "no convention stated (page has no templates)"
        else:
            k = "no convention stated"
        t.add(k, p, line=idx + 1)
    a = Tally("Template files (templates/**/*.cpp, not kits): `Assumes:` line in the header")
    for f in sorted((ROOT / "templates").rglob("*.cpp")):
        if re.search(r"\.(test|gen|brute|check)\.cpp$", f.name):
            continue
        head = "\n".join(f.read_text(encoding="utf-8", errors="replace").split("\n")[:25])

        class P:  # minimal page stand-in
            rel = f.relative_to(ROOT).as_posix()

            def line_of(self, o):
                return 1
        a.add("has Assumes:" if re.search(r"^\s*//\s*Assumes:", head, re.M) else "no Assumes:", P(), line=1)
    return [t, a]


def dim_case(pages):
    """Input size written as n and as N on the same page (math tokens)."""
    res = []
    for lang in ("en", "vi"):
        t = Tally(f"Pages using both n and N as standalone math variables, {lang.upper()} (>= 3 each)",
                  "Often legitimate (N = value bound, n = count); a hint for review, not a rule.")
        for p in pages:
            if p.lang != lang:
                continue
            lo = hi = 0
            for off, body, disp in p.math:
                b = outside_text(body)
                lo += len(re.findall(r"(?<![\\\w])n(?![\w])", b))
                hi += len(re.findall(r"(?<![\\\w])N(?![\w])", b))
            if lo >= 3 and hi >= 3:
                t.add("both n and N", p, line=0)
            elif lo or hi:
                t.add("only n" if lo >= hi else "only N (or mostly)", p, line=0)
        res.append(t)
    return res


def dim_braces(pages):
    """MDX {expressions} in prose that look like set literals (rendering bug)."""
    t = Tally("Set-like {a, b} in prose outside math (MDX evaluates it as JavaScript)")
    for p in pages:
        for m in re.finditer(r"(?<!\\)\{(\s*-?\d+(?:\s*,\s*-?\d+)+\s*)\}", p.text_expr):
            t.add("numeric set literal {..}", p, m.start())
    return [t]


DIMENSIONS = {
    "case": dim_case,
    "braces": dim_braces,
    "headings": dim_headings,
    "labels": dim_labels,
    "math": dim_math,
    "bigo": dim_bigo,
    "powers": dim_powers,
    "units": dim_units,
    "quotes": dim_quotes,
    "headcase": dim_heading_case,
    "codeblocks": dim_codeblocks,
    "links": dim_links,
    "terms": dim_terms,
    "address": dim_address,
    "notemeta": dim_note_meta,
    "glance": dim_glance,
    "convention": dim_convention,
}


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__.split("\n\n")[0], formatter_class=argparse.RawDescriptionHelpFormatter, epilog=__doc__)
    ap.add_argument("--out", help="write markdown here (default stdout)")
    ap.add_argument("--json", help="also write the raw tables as JSON")
    ap.add_argument("--only", help="comma-separated dimension ids")
    ap.add_argument("--list", action="store_true", help="list dimension ids")
    ap.add_argument("--limit", type=int, default=25, help="rows per table (default 25)")
    args = ap.parse_args()
    if args.list:
        for k, f in DIMENSIONS.items():
            print(f"{k:12s} {(f.__doc__ or '').strip().splitlines()[0] if f.__doc__ else ''}")
        return 0
    pages = list(common.iter_pages())
    want = args.only.split(",") if args.only else list(DIMENSIONS)
    md = ["# Consistency survey (raw tables)", "",
          f"Generated by `python3 scripts/consistency/survey.py`. {sum(1 for p in pages if p.lang == 'en')} EN pages, "
          f"{sum(1 for p in pages if p.lang == 'vi')} VI pages. Counts are outside front matter, fenced code, inline code "
          "and import/export blocks; math dimensions look only inside math, prose dimensions only outside it.", ""]
    js = {}
    for k in want:
        tables = DIMENSIONS[k](pages)
        md.append(f"## {k}")
        md.append("")
        js[k] = []
        for t in tables:
            md.append(md_table(t, args.limit))
            js[k].append(t.to_json())
    text = "\n".join(md) + "\n"
    if args.out:
        Path(args.out).write_text(text, encoding="utf-8")
    else:
        sys.stdout.write(text)
    if args.json:
        Path(args.json).write_text(json.dumps(js, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    return 0


if __name__ == "__main__":
    sys.exit(main())
