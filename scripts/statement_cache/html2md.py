r"""Rebuild statement.md from the saved statement.html (Codeforces, VNOJ, SPOJ).

Usage: python3 -I scripts/statement_cache/html2md.py statements/<judge>/<id> [...]
       python3 -I scripts/statement_cache/html2md.py --all

The HTML is untrusted web data: it is only parsed (stdlib html.parser) and
written back as text, never executed. Wording is kept as on the page; only the
markup changes:
  - MathJax <script type="math/tex">, VNOJ ~...~ and \\(...\\) become $...$ / $$...$$
  - paragraphs, lists, tables and headings become Markdown blocks, so line
    wraps of the source HTML disappear
  - Codeforces header lines read "time limit per test: 1 second"
  - images point at the local copies img-<k>.<ext> (same numbering as extract.js);
    an optional images.json next to the statement replaces a formula picture by its TeX
    ({"img-1.png": {"tex": "x \\oplus y", "display": false}}) or adds a text line under a
    figure ({"img-2.png": {"desc": "..."}})
  - <sup>/<sub> after a variable or number (old Codeforces statements without TeX)
    become formulas: *p*<sub>*i*</sub> -> $p_{i}$, 10<sup>5</sup> -> $10^{5}$;
    a <sup>/<sub> with nothing before it stays as inline HTML
  - plain-text formulas in unambiguous shapes become TeX (plain_math): comparison chains
    "1 <= N <= 10^9" / "1 ≤ $n$ ≤ $10^{5}$" -> $1 \le N \le 10^{9}$, powers "10^9+7" -> $10^{9}+7$,
    sequences "a1, a2, ..., an" -> $a_1, a_2, \dots, a_n$
  - an optional texfix.json next to the statement ([{"from": text in statement.md, "to": ...}])
    fixes the rest by hand; it is applied last, so a rebuild gives the same file
A statement that exists only as a PDF is transcribed into pdf.md (Markdown + TeX) next to
statement.pdf; statement.md is then built from pdf.md instead of the HTML.
An existing "## Problem info" section at the end of the old statement.md (judge side panel) is kept.
Every build ends with layout(): the common frame of README "Common layout of statement.md" (title, normalized
"- Time limit" / "- Memory limit" lines, "##" sections, "## Problem info" list, no HTML comments). --all covers every
folder (Markdown-source folders are rewritten in place; the pass is idempotent).
"""
import html
import json
import pathlib
import re
import sys
from html.parser import HTMLParser

REPO = pathlib.Path(__file__).resolve().parents[2]
SKIP_CLASSES = {"MathJax_Preview", "MathJax", "MathJax_Display", "MathJax_SVG",
                "MathJax_CHTML", "katex-html", "input-output-copier", "clarify"}
BR = "\x00"     # hard line break from <br> or display math
LI = "\x01"     # marks list items and header lines, so they join without blank lines
BLOCK = {"p", "div", "section", "article", "blockquote", "center", "header", "footer"}
VOID = {"br", "img", "hr", "input", "meta", "link", "wbr", "col", "source"}


class Conv(HTMLParser):
    def __init__(self, images=None):
        super().__init__(convert_charrefs=True)
        self.images = images or {}   # images.json: {"img-1.png": {"tex": ..., "display": bool} | {"desc": ...}}
        self.out = []          # finished blocks
        self.cur = []          # inline pieces of the current block
        self.stack = []        # (tag, kind)
        self.skip = 0          # depth inside skipped subtree
        self.math = None       # collecting TeX from a script
        self.pre = None        # collecting <pre> text
        self.pre_imgs = []     # pictures met inside a <pre>: written after the code block
        self.lists = []        # ["ul"/"ol", counter]
        self.table = None      # list of rows
        self.row = None
        self.cell = None
        self.img_n = 0
        self.img_src = {}                       # img-<k>.<ext> -> src on the page (fetch_images.py)
        self.header = False

    # ---- helpers
    def flush(self, prefix=""):
        text = "".join(self.cur)
        self.cur = []
        text = re.sub(r"\s+", " ", text.replace("\u00a0", " "))   # source newlines are soft wraps
        lines = [ln.strip() for ln in text.split(BR)]
        text = "  \n".join(ln for ln in lines if ln)
        if text:
            self.out.append(prefix + text)

    def emit(self, s):
        if self.cell is not None:
            self.cell.append(s)
        else:
            self.cur.append(s)

    # ---- parser callbacks
    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        classes = set((a.get("class") or "").split())
        if self.skip:
            if tag not in VOID:
                self.skip += 1
            return
        if tag in ("style", "noscript") or classes & SKIP_CLASSES or tag.startswith("mjx-") \
                or a.get("aria-hidden") == "true" and "katex-html" in classes:
            if tag not in VOID:
                self.skip = 1
            return
        if tag == "script":
            t = a.get("type", "")
            if t.startswith("math/tex"):
                self.math = ["$$" if "mode=display" in t else "$", []]
            else:
                self.skip = 1
            return
        if self.pre is not None:
            if tag == "br":
                self.pre.append("\n")
            elif tag == "div" and self.pre and not self.pre[-1].endswith("\n"):
                self.pre.append("\n")
            elif tag == "img":
                self.pre_imgs.append(attrs)
            return
        if tag == "pre":
            self.flush()
            self.pre = []
            return
        if tag == "img":
            self.img_n += 1
            src = a.get("src", "")
            ext = re.search(r"\.(png|jpe?g|gif|svg|webp)$", src.split("?")[0], re.I)
            ext = ext.group(0).lower() if ext else ".png"
            alt = (a.get("alt") or "").replace("\n", " ")
            name = f"img-{self.img_n}{ext}"
            self.img_src[name] = src
            info = self.images.get(name, {})
            if info.get("tex"):                       # a formula drawn as a picture: write it as TeX
                tex = info["tex"].strip()
                self.emit(f"{BR}$${tex}$${BR}" if info.get("display") else f"${tex}$")
            elif info.get("desc"):                    # a figure: keep it and say what it shows
                desc = info["desc"].strip()
                label = "Hình" if re.search(r"[\u0110\u0111\u1ea0-\u1ef9]", desc) else "Figure"   # Vietnamese text
                self.emit(f"![{alt or label.lower()}]({name}){BR}*{label}: {desc}*{BR}")
            else:
                self.emit(f"![{alt}]({name})")
            return
        if tag == "br":
            self.emit(BR)
            return
        kind = None
        if "title" in classes and self.header:
            self.flush(); kind = "title"
        elif "header" in classes:
            self.flush(); self.header = True; kind = "header"
        elif "property-title" in classes:
            kind = "prop"
        elif self.header and tag == "div" and classes & {"time-limit", "memory-limit", "input-file", "output-file"}:
            self.flush(); kind = "hline"
        elif "section-title" in classes or tag in ("h1", "h2", "h3", "h4", "h5"):
            self.flush(); kind = "heading"
        elif "tex-font-style-tt" in classes or tag in ("code", "tt", "kbd"):
            self.emit("`"); kind = "code"
        elif tag in ("strong", "b"):
            self.emit("**"); kind = "bold"
        elif tag in ("em", "i"):
            self.emit("*"); kind = "ital"
        elif tag in ("sup", "sub"):
            self.emit(f"<{tag}>"); kind = tag
        elif tag == "a":
            self.emit("["); kind = ("a", a.get("href", ""))
        elif tag in ("ul", "ol"):
            self.flush(); self.lists.append([tag, 0]); kind = "list"
        elif tag == "li":
            self.flush(); kind = "li"
            if self.lists:
                self.lists[-1][1] += 1
        elif tag == "table":
            self.flush(); self.table = []; kind = "table"
        elif tag == "tr" and self.table is not None:
            self.row = []; kind = "tr"
        elif tag in ("td", "th") and self.row is not None:
            self.cell = []; kind = "cell"
        elif tag in BLOCK:
            self.flush(); kind = "block"
        self.stack.append((tag, kind))

    def handle_endtag(self, tag):
        if self.skip:
            if tag not in VOID:
                self.skip -= 1
            return
        if tag == "script":
            if self.math is not None:
                d, body = self.math
                tex = "".join(body).strip()
                self.emit(f"{BR}$${tex}$${BR}" if d == "$$" else f"${tex}$")
                self.math = None
            return
        if tag == "pre" and self.pre is not None:
            body = "".join(self.pre).strip("\n")
            self.out.append("```\n" + body + "\n```")
            self.pre = None
            for attrs in self.pre_imgs:
                self.handle_starttag("img", attrs)
                self.flush()
            self.pre_imgs = []
            return
        if self.pre is not None or tag in VOID:
            return
        # pop to the matching tag
        while self.stack:
            t, kind = self.stack.pop()
            self.close_kind(kind)
            if t == tag:
                break

    def close_kind(self, kind):
        if kind == "title":
            self.flush("# ")
        elif kind == "prop":
            self.emit(": ")
        elif kind == "hline":
            self.flush(LI + "- ")
        elif kind == "header":
            self.flush(); self.header = False
        elif kind == "heading":
            self.flush("### ")
        elif kind == "code":
            self.emit("`")
        elif kind == "bold":
            self.emit("**")
        elif kind == "ital":
            self.emit("*")
        elif kind in ("sup", "sub"):
            self.emit(f"</{kind}>")
        elif isinstance(kind, tuple):
            self.emit(f"]({kind[1]})" if kind[1].startswith("http") else "]")
        elif kind == "li":
            depth = max(len(self.lists) - 1, 0)
            mark = f"{self.lists[-1][1]}." if self.lists and self.lists[-1][0] == "ol" else "-"
            self.flush(LI + "  " * depth + mark + " ")
        elif kind == "list":
            self.flush()
            if self.lists:
                self.lists.pop()
        elif kind == "cell":
            txt = re.sub(r"\s+", " ", "".join(self.cell).replace(BR, " ")).strip().replace("|", "\\|")
            self.row.append(txt)
            self.cell = None
        elif kind == "tr":
            if self.row:
                self.table.append(self.row)
            self.row = None
        elif kind == "table":
            rows = self.table or []
            self.table = None
            if rows:
                w = max(len(r) for r in rows)
                rows = [r + [""] * (w - len(r)) for r in rows]
                lines = ["| " + " | ".join(rows[0]) + " |", "|" + "---|" * w]
                lines += ["| " + " | ".join(r) + " |" for r in rows[1:]]
                self.out.append("\n".join(lines))
        elif kind == "block":
            self.flush()

    def handle_data(self, data):
        if self.skip:
            return
        if self.math is not None:
            self.math[1].append(data)
        elif self.pre is not None:
            self.pre.append(data)
        else:
            self.emit(data)


_SCRIPT = re.compile(r"<(sub|sup)>((?:(?!</?su[bp]>).){1,80}?)</\1>")
_SUBSUP = re.compile(
    r"([)}]|\*{1,2}[^*\s<>$]{1,20}\*{1,2}'?|\$[^$\n]{1,40}\$'?|(?<![\w$])(?:(?<=\*\*)|(?<!\*))[A-Za-z0-9][A-Za-z0-9.]{0,19}'?)"   # base
    r" ?((?:<(?:sub|sup)>(?:(?!</?su[bp]>).){1,80}?</(?:sub|sup)>)+)")
_ITALIC_VAR = re.compile(r"(?<![\w*$\\])\*([A-Za-z][A-Za-z0-9]?)\*('*)(?![\w*])")


def _tex(s):
    """Text inside a sub/sup (or a base) -> TeX; formulas already inside it are kept as they are."""
    out = []
    for k, part in enumerate(re.split(r"\$([^$]*)\$", s)):
        if k % 2:
            out.append(part)
            continue
        part = re.sub(r"\*+", "", part)
        part = re.sub(r"([#%&_{}])", r"\\\1", part)
        out.append(part.replace("≤", r"\le ").replace("≥", r"\ge ").replace("·", r"\cdot ")
                   .replace("×", r"\times ").replace("−", "-"))
    return "".join(out).strip()


def subsup_to_tex(p):
    def one(m):
        base = m.group(1)
        if base in ")}":                              # (...)<sup>2</sup>: the power goes after the bracket
            return base + "$" + "".join(("_" if k == "sub" else "^") + "{" + ("*" if x.strip() == "*" else _tex(x)) + "}"
                                  for k, x in _SCRIPT.findall(m.group(2))) + "$"
        if re.fullmatch(r"[A-Za-z]{2,}", base):      # a plain word with a footnote mark: not a variable
            return m.group(0)
        out, used = _tex(base), set()
        for kind, body in _SCRIPT.findall(m.group(2)):
            body = "*" if body.strip() == "*" else _tex(body)
            if not body:                              # e.g. a footnote star
                return m.group(0)
            if kind in used:                          # a second sub (or sup) needs a new empty base
                out, used = out + "{}", set()
            used.add(kind)
            out += ("_" if kind == "sub" else "^") + "{" + body + "}"
        return "$" + out + "$"
    # *L<sub>i</sub>* (italic around the whole variable, POJ / Timus) -> $L_{i}$
    p = re.sub(r"(?<![\w*])\*([A-Za-z][A-Za-z0-9]?)((?:<su[bp]>[^<*]{1,20}</su[bp]>)+)\*(?![\w*])",
               lambda m: "$" + _tex(m.group(1)) + "".join(("_" if k == "sub" else "^") + "{" + _tex(x) + "}"
                                                        for k, x in _SCRIPT.findall(m.group(2))) + "$", p)
    # inside `code` (LeetCode): duration<sub>i</sub> -> duration_i, n<sup>2</sup> -> n^2
    p = re.sub(r"`[^`*\n]+`", lambda m: re.sub(r"<(sub|sup)>([^<]{1,20})</\1>",
               lambda s: ("_" if s.group(1) == "sub" else "^") + s.group(2), m.group(0)), p)
    for _ in range(4):                                # nested <sub> inside <sub>: innermost first
        q = _SUBSUP.sub(one, _ITALIC_VAR.sub(r"$\1\2$", p))
        if q == p:
            break
        p = q
    # a name with a mark (HC<sup>2</sup>): keep the word, the mark becomes a formula
    p = re.sub(r"(?<=[A-Za-z])<(sub|sup)>([^<]{1,10})</\1>", lambda m: "$" + ("_" if m.group(1) == "sub" else "^") + "{" + _tex(m.group(2)) + "}$", p)
    # two inline formulas that touch ("$a$$b$") would read as a display delimiter: merge them
    return "\n".join(l if l.lstrip().startswith("$$") else re.sub(r"(?<=[^\s$])\$\$(?=[^\s$])", " ", l)
                     for l in p.split("\n"))


# ---- plain-text formulas (old SPOJ / VN SPOJ / HDU / POJ pages type "1 <= N <= 10^9", "a1, a2, ..., an")
# Only unambiguous shapes are rewritten; everything else is left for a texfix.json (see apply_texfix).
_F0, _O0 = 0xF0000, 0x100000                         # private-use placeholders: formula k / protected text k
_F = "[\U000F0000-\U000FFFFD]"
_PROTECT = re.compile(r"`[^`\n]+`|!\[[^\]\n]*\]\([^)\n]*\)|\]\([^)\s]*\)|https?://[^\s)]+|<!--.*?-->|\\\[.*?\\\]|\\\(.*?\\\)"
                      r"|\$\$[^$\n]+\$\$|(?<!\\)\$[^$\n]+?(?<!\\)\$")
_NUM = r"(?:\d{1,3}(?:,\d{3})+(?![\d,])|\d{1,3}(?: \d{3})+(?!\d|[.,]\d)|\d+(?:\.\d+)?(?!\.\d))(?:\^(?:\d+|\{\d+\}))?"
_NAME = (r"(?:[A-Za-z](?:\[[a-z0-9+\-]{1,5}\]){1,2}|[A-Za-z]_\{?[A-Za-z0-9]{1,3}\}?|[A-Z]{2}|[A-Za-z]\d{1,2}"
         r"|[A-Za-z][ijk]|[A-Za-z])(?:\^\d+)?'{0,2}(?![\w\['])")
_ATOM = rf"(?:[-−]?(?:{_F}\[(?:{_F}|\d+)\]|{_F}|{_NUM}|\*\*{_NAME}\*\*|\*{_NAME}\*|{_NAME}|\|{_NAME}\||\|{_F}\|))"
_EXPR = rf"{_ATOM}(?:[-+/×·]{_ATOM}| [+×·] {_ATOM}| [-−] (?:{_F}|{_NUM}))*"
_LIST = rf"{_EXPR}(?: ?, ?(?:{_F}|\*\*{_NAME}\*\*|{_NAME}))*"
_OP = r"(?:<=|>=|≤|≥|≠|!=|(?<![<=\-])<(?![<=\-])|(?<![>=\-])>(?![>=]))"
_CHAIN = re.compile(rf"(?<![\w\\.^/\-−$|]){_EXPR}(?: {{0,2}}{_OP} {{0,2}}(?:{_LIST}|\.{{2,3}}|…)(?= {{0,2}}{_OP}))* {{0,2}}{_OP} {{0,2}}{_EXPR}"
                    r"(?![\w(\[^|]|\.\d)")
_SEQ = re.compile(r"(?<![\w$\\.])([A-Za-z])(\d) ?(, ?| )\1(\d)(?:, ?| )(\.{2,3}|…)(?:,? ?| )\1(\d{1,2}|[A-Za-z]|[A-Za-z][-+]\d)(?![\w\[(])")
_POW = re.compile(r"(?<![\w$\\^.])(?:(\d+(?:\.\d+)?) ?([*×·]) ?)?(\d+|[A-Za-z])\^(\d+)([-+]\d+)?(?![\w^]|\.\d)")
_TOK = re.compile(rf"({_F})|(\d{{1,3}}(?:,\d{{3}})+|\d{{1,3}}(?: \d{{3}})+(?!\d|[.,]\d)|\d+(?:\.\d+)?)|([A-Za-z])(\d{{1,2}}|[ijk])(?![\w\[_])|(<=|>=|≤|≥|≠|!=)"
                  r"|\^(\d+)(?!\})|(\*+)|(×)|(·)|(−)|(\.{2,3}|…)|( +)|(.)", re.S)


def _chain_tex(s, forms):
    out = []
    for m in _TOK.finditer(s):
        f, num, base, idx, op, pw, star, times, cdot, minus, dots, sp, ch = m.groups()
        if f:
            out.append(forms[ord(f) - _F0].strip())
        elif num:
            out.append(num.replace(",", "{,}").replace(" ", r"\,"))
        elif base:
            out.append(f"{base}_{{{idx}}}" if len(idx) > 1 else f"{base}_{idx}")
        elif op:
            out.append({"<=": r" \le ", "≤": r" \le ", ">=": r" \ge ", "≥": r" \ge ", "≠": r" \ne ", "!=": r" \ne "}[op])
        elif pw:
            out.append(f"^{{{pw}}}")
        elif star:
            pass                                       # **bold** / *italic* around a name
        elif times or cdot:
            out.append(r" \times " if times else r" \cdot ")
        elif minus:
            out.append("-")
        elif dots:
            out.append(r" \dots ")
        elif sp:
            out.append(" ")
        else:
            out.append(f" {ch} " if ch in "<>" else ch)
    return re.sub(r" {2,}", " ", "".join(out)).strip()


def _plain_line(line):
    forms, prot = [], []

    def keep(m):
        s = m.group(0)
        if s.startswith("$") and not s.startswith("$$"):
            forms.append(s[1:-1])
            return chr(_F0 + len(forms) - 1)
        prot.append(s)
        return chr(_O0 + len(prot) - 1)

    def form(tex):
        forms.append(tex)
        return chr(_F0 + len(forms) - 1)

    t = _PROTECT.sub(keep, line)
    if re.search(r"\\[A-Za-z]", t):                 # raw TeX outside $...$ (e.g. inside \begin{...}): leave the line alone
        return line
    t = _SEQ.sub(lambda m: m.group(0) if int(m.group(4)) != int(m.group(2)) + 1 else form(
        (", " if "," in m.group(3) else r"\ ").join(
            [f"{m.group(1)}_{m.group(2)}", f"{m.group(1)}_{m.group(4)}", r"\dots",
             f"{m.group(1)}_{{{m.group(6)}}}" if len(m.group(6)) > 1 else f"{m.group(1)}_{m.group(6)}"])), t)
    t = _POW.sub(lambda m: form((m.group(1) + (r" \times " if m.group(2) == "×" else r" \cdot ") if m.group(1) else "")
                                + f"{m.group(3)}^{{{m.group(4)}}}" + (m.group(5) or "")), t)
    t = _CHAIN.sub(lambda m: form(_chain_tex(m.group(0), forms)), t)
    # a formula glued to plain arithmetic: "$n$ - 1" -> "$n - 1$", "($i$ + 1)" -> "($i + 1$)", "3·$10^5$" -> "$3 \cdot 10^5$"
    for _ in range(2):
        t = re.sub(rf"({_F})[ ]?([-+])[ ]?(\d+)(?![\w.,]\d|\w)",
                   lambda m: form(f"{forms[ord(m.group(1)) - _F0]} {m.group(2)} {m.group(3)}"), t)
        t = re.sub(rf"(?<![\w.,])(\d+(?:\.\d+)?)[ ]?([·×])[ ]?({_F})",
                   lambda m: form(f"{m.group(1)} {'\\times' if m.group(2) == '×' else '\\cdot'} {forms[ord(m.group(3)) - _F0]}"), t)
        t = re.sub(rf"({_F})[ ]?([·×])[ ]?(\d+)(?![\w.,]\d|\w)",
                   lambda m: form(f"{forms[ord(m.group(1)) - _F0]} {'\\times' if m.group(2) == '×' else '\\cdot'} {m.group(3)}"), t)
    t = re.sub(_F, lambda m: "$" + forms[ord(m.group(0)) - _F0] + "$", t)
    return re.sub("[\U00100000-\U0010FFFD]", lambda m: prot[ord(m.group(0)) - _O0], t)


def plain_math(md):
    """Rewrite plain-text formulas outside code, math, headings and display blocks:
    "1 <= N <= 10^9" -> "$1 \\le N \\le 10^{9}$", "1 ≤ $n$ ≤ $10^{5}$" -> "$1 \\le n \\le 10^{5}$",
    "10^9+7" -> "$10^{9}+7$", "a1, a2, ..., an" -> "$a_1, a_2, \\dots, a_n$"."""
    out, disp = [], None                              # disp: "$$" or "\\[" while inside a display block
    for line in md.split("\n"):
        s = line.strip()
        if disp:
            out.append(line)
            if (disp == "$$" and s.count("$$") % 2) or (disp == "\\[" and "\\]" in s):
                disp = None
        elif s.startswith("$$") or s.startswith("\\["):
            out.append(line)
            if s.startswith("$$") and s.count("$$") % 2:
                disp = "$$"
            elif s.startswith("\\[") and "\\]" not in s:
                disp = "\\["
        elif s.startswith("#"):
            out.append(line)
        else:
            out.append(_plain_line(line))
    return "\n".join(out)


def luogu_math(md):
    """Luogu Markdown (often a copy of a Codeforces statement): "$ a_{1},a_{2},...,a_{n} $ ." -> "$a_{1}, a_{2}, \\dots, a_{n}$.",
    "<=" / ">=" / "!=" / "·" inside a formula -> \\le / \\ge / \\ne / \\cdot. Outside code blocks; idempotent."""
    def one(m):
        x = m.group(1).strip()
        if re.fullmatch(r"[.…]+", x):                  # a dotted pause in a dialogue is text, not math
            return "……"
        x = re.sub(r"\s*<=\s*", r" \\le ", x)
        x = re.sub(r"\s*>=\s*", r" \\ge ", x)
        x = re.sub(r"\s*!=\s*", r" \\ne ", x)
        x = re.sub(r"\s*·\s*", r" \\cdot ", x)
        x = re.sub(r",\s*(?:\.\.\.|\\dots)\s*,", r", \\dots,", x)
        x = re.sub(r"(?<=[\w}])\s*\.\.\.\s*(?=\\le|\\ge|<|>)", r" \\dots ", x)
        x = x.replace("...", r"\dots")
        x = re.sub(r"(?<![\d{]),(?=[^\s\\}])|(?<=\d),(?=[^\s\\\d])|(?<=\d),(?=\d(?!\d\d(?!\d)))", ", ", x)              # "a_{1},a_{2}" -> "a_{1}, a_{2}"
        x = re.sub(r"\s{2,}", " ", x).strip()
        return f"${x}$"
    parts = re.split(r"(```.*?```)", md, flags=re.S)
    for i in range(0, len(parts), 2):
        q = re.sub(r"(?<![$\\])\$(?!\$)([^$\n]+?)(?<!\\)\$(?!\$)", one, parts[i])
        q = re.sub(r"(\$[^$\n]+\$) +([.,;:)])", r"\1\2", q)    # "$x$ ." -> "$x$."
        op = r"(?:\\le|\\ge|\\ne|\\cdot|\\times|[-+=<>×])"
        for _ in range(4):                             # "$2 \le$ $n$ $\cdot$ $m$" -> "$2 \le n \cdot m$"
            q = re.sub(rf"\$([^$\n]*?{op})\$ \$([^$\n]+)\$", r"$\1 \2$", q)
            q = re.sub(rf"\$([^$\n]+)\$ \$({op}[^$\n]*)\$", r"$\1 \2$", q)
        q = re.sub(r"\( +(\$[^$\n]+\$)", r"(\1", q)             # "( $x$" -> "($x$"
        parts[i] = q
    return "".join(parts)


SAMPLE_HEAD = re.compile(r"^\s*((?:Sample\s+)?(?:Input|Output|Dữ liệu(?: vào)?|Kết quả(?: ra)?)(?:\s*(?:#\s*)?\d+)?)\s*:?\s*$", re.I)


def spoj_blocks(md):
    """SPOJ / VN SPOJ layout: one ``` block holding "Input: ... Output: ..." becomes one labeled block per part, with
    "(Giải thích ...)" / "Giải thích:" / "Explanation" lines moved out as text; a side-table block of "Name:<tab>value"
    lines (Được gửi lên bởi, Ngày, ...) becomes a list."""
    def split(m):
        body = m.group(1)
        lines = body.split("\n")
        if lines and all(re.match(r"^[^\t:]{1,40}:\t", l) for l in lines if l.strip()) and any(l.strip() for l in lines):
            return "### Problem info\n\n" + "\n".join(f"- {l.split(chr(9), 1)[0].strip()} {l.split(chr(9), 1)[1].strip()}" for l in lines if l.strip())
        heads = [i for i, l in enumerate(lines) if SAMPLE_HEAD.match(l)]
        if not heads or heads[0] != next(i for i, l in enumerate(lines) if l.strip()):
            return m.group(0)
        out = []
        for a, b in zip(heads, heads[1:] + [len(lines)]):
            seg, note = [], []
            for l in lines[a + 1:b]:
                (note if note or re.match(r"^\s*\(?\s*(Giải thích|Explanation|Note)\b", l, re.I) else seg).append(l)
            while seg and not seg[-1].strip():
                seg.pop()
            while seg and not seg[0].strip():
                seg.pop(0)
            out.append(f"{SAMPLE_HEAD.match(lines[a]).group(1).strip()}:\n\n```\n" + "\n".join(seg) + "\n```")
            if any(x.strip() for x in note):
                out.append("\n".join(x.strip() for x in note if x.strip()))
        return "\n\n".join(out)
    return re.sub(r"```(?:text)?\n(.*?)\n```", split, md, flags=re.S)


def apply_texfix(md, folder):
    """texfix.json next to the statement: [{"from": exact text in statement.md, "to": replacement}, ...] for formulas the
    automatic pass cannot read safely. Applied last, in order, to every occurrence outside code blocks (also inside them
    when the entry has "code": true, e.g. to split a sample block); a "from" that is not found is reported on stderr."""
    side = folder / "texfix.json"
    if not side.exists():
        return md
    parts = re.split(r"(```.*?```)", md, flags=re.S)  # never inside code blocks (sample input / output)
    for fx in json.loads(side.read_text()):
        if not any(fx["from"] in q for q in (parts if fx.get("code") else parts[::2])):
            print(f"  texfix: not found in {folder.name}: {fx['from'][:60]!r}", file=sys.stderr)
            continue
        parts = [q if k % 2 and not fx.get("code") else q.replace(fx["from"], fx["to"]) for k, q in enumerate(parts)]
        parts = re.split(r"(```.*?```)", "".join(parts), flags=re.S)
    return "".join(parts)


def _emphasis(line):
    """Drop empty emphasis ("**", "* *" from <i></i>, <b> </b>) and stray ** next to `code` / $formula$ spans.
    A ** touching a span is kept when it is a real delimiter: an opener just before the span (**$a_i$) or a closer just
    after it ($a_i$**). "**most recent **`n`** digits**" (bold closed and reopened around a span, with the space on the
    wrong side) becomes one bold over the span; other ** with a space towards the span (italic remnants like
    "$a_n$** *(") are dropped."""
    parts = re.split(r"(`[^`\n]+`|\$[^$\n]+\$)", line)
    seen, drop_lead = 0, False                         # ** kept so far in the text parts (odd = a bold is open)
    for i in range(0, len(parts), 2):
        q = parts[i]
        lead = i > 0 and re.match(r"\*\*(?!\*)(?=\s|$)", q) is not None
        trail = i + 1 < len(parts) and re.search(r"(?<![^\s])(?<!\*)\*\*$", q) is not None and not (lead and len(q) <= 2)
        head = q[:2] if lead else ""
        body = q[2 if lead else 0:len(q) - 2 if trail else len(q)]
        if lead and (drop_lead or seen % 2 == 0):      # an opener followed by a space, or the reopening of a split bold
            head = ""
        seen += bool(head)
        drop_lead = False
        body = re.sub(r"(?<!\S)(?:\*\*\s*\*\*|\*\s*\*)(?!\S)", "", body)
        seen += len(re.findall(r"\*\*", body))
        tail = ""
        if trail:
            if seen % 2 == 0:                          # opener right before the span: **$a_i$
                tail = "**"
                seen += 1
            elif i + 2 < len(parts) and re.match(r"\*\*(?!\*)(?=\s|$)", parts[i + 2]):
                drop_lead = True                       # "**bold **`code`** bold**": one bold over the span
                body = body.rstrip() + " " if body.strip() else body
        parts[i] = head + body + tail
    return "".join(parts)


def tidy(md):
    # raw TeX delimiters -> $...$ (VNOJ/DMOJ ~...~, Codeforces $$$...$$$), outside code blocks
    parts = re.split(r"(```.*?```)", md, flags=re.S)
    for i in range(0, len(parts), 2):
        p = re.sub(r"\$\$\$\$\$\$(.+?)\$\$\$\$\$\$", r"\n$$\1$$\n", parts[i], flags=re.S)  # Codeforces raw display TeX
        p = re.sub(r"\$\$\$(.+?)\$\$\$", r"$\1$", p, flags=re.S)                   # Codeforces raw inline TeX
        p = re.sub(r"(\$[^$\n]+\$)|~([^~\n]+)~", lambda m: m.group(1) or f"${m.group(2)}$", p)   # ~ inside TeX is a space
        p = re.sub(r"\\\((.+?)\\\)", lambda m: f"${m.group(1).strip()}$", p)    # LQDOJ / MathJax \(...\) inline TeX
        # text-mode macros: a bare _ is fine for MathJax but an error for KaTeX (USACO \texttt{gen_string})
        p = re.sub(r"\\(texttt|text|textrm|textbf|textit)\{([^{}]*)\}",
                   lambda m: "\\" + m.group(1) + "{" + re.sub(r"(?<!\\)_", r"\\_", m.group(2)) + "}", p)
        p = re.sub(r"<(sub|sup)>\s*</\1>", " ", p)                  # empty marks (VN SPOJ VOTELPH)
        p = re.sub(r"\$_\{\}\$", "", p)
        # punctuation typed inside a mark (VN SPOJ VMWTREE: u<sub>2, </sub>, <sub>, </sub>) goes back outside it
        p = re.sub(r"<(sub|sup)>([^<]*?)([\s\xa0]*[,.][,.\s\xa0]*)</\1>", r"<\1>\2</\1>\3", p)
        p = re.sub(r"<(sub|sup)></\1>", "", p)
        p = re.sub(r"([A-Za-z])\xad<sub>(\w+)\s*</sub>", r"$\1_{\2}$", p)  # soft hyphen before a mark (KINGDOMS)
        p = subsup_to_tex(p)
        p = p.replace("``", "")
        p = "\n".join(_emphasis(l) for l in p.split("\n"))
        p = plain_math(p)
        p = re.sub(r"\n{3,}", "\n\n", p)
        parts[i] = p
    return "".join(parts).strip()


# ------------------------------------------------------------------ common layout (all judges)
_TL = r"(?:cpu\s+)?time\s+limit(?:\s+per\s+test)?|thời gian chạy|时间限制"
_ML = r"memory\s+limit(?:\s+per\s+test)?|空间限制|内存限制"
_KEYS = re.compile(rf"(?i)(?<![\w-])(?<!\| )({_TL}|{_ML}|points|input|output)\s*:\s*")
_NOTE = re.compile(r"\s*\(((?:read on|QOJ problem page)[^)]*)\)\s*$")
_STD = re.compile(r"(?i)^(standard (input|output)|stdin|stdout)$")


def _g(x):
    return f"{float(x):g}"


def _time(v):
    v = v.strip().rstrip(".,/ ").strip()
    m = re.fullmatch(r"([\d.]+ s) \(Java/others: ([\d.]+ s)\)", v)   # already in the common form
    if m:
        return f"{_time(m[1])} (Java/others: {_time(m[2])})"
    m = re.fullmatch(r"(\d+)\s*/\s*(\d+)\s*MS\s*\(Java/Others\)", v, re.I)  # HDU: Java / others
    if m:
        return f"{_g(int(m[2]) / 1000)} s (Java/others: {_g(int(m[1]) / 1000)} s)"
    if " / " in v:                                                  # QOJ: 2 sec / 30 sec
        parts = [_time(p) for p in v.split(" / ")]
        return " / ".join(parts) if all(parts) else None
    m = re.fullmatch(r"([\d.]+)\s*(ms|msec|milliseconds?)\b\s*(.*)", v, re.I)
    if m:
        return f"{_g(float(m[1]) / 1000)} s" + (f" {m[3]}" if m[3] else "")
    m = re.fullmatch(r"([\d.]+)(\s*(?:s|secs?|seconds?)\b)?(?:\s*[-–]\s*([\d.]+)\s*(?:s|secs?|seconds?)\b)?\s*(.*)", v, re.I)
    if m and (m[2] or m[3]) and not re.search(r"\d", m[4]):
        return f"{_g(m[1])}" + (f"–{_g(m[3])}" if m[3] else "") + " s" + (f" {m[4]}" if m[4] else "")
    return None


def _mb(n, unit):
    unit = unit.lower()
    if unit in ("k", "kb", "kilobyte", "kilobytes"):
        return f"{int(n) // 1024} MB" if float(n) % 1024 == 0 else f"{_g(n)} KB"
    if unit in ("g", "gb", "gigabyte", "gigabytes"):
        return f"{_g(n)} GB"
    if unit in ("gib",):
        return f"{_g(n)} GiB"
    if unit in ("mib",):
        return f"{_g(n)} MiB"
    return f"{_g(n)} MB"


def _mem(v):
    v = v.strip().rstrip(".,/ ").strip()
    m = re.fullmatch(r"([\d.]+ \w+) \(Java/others: ([\d.]+ \w+)\)", v)   # already in the common form
    if m:
        return f"{_mem(m[1])} (Java/others: {_mem(m[2])})"
    m = re.fullmatch(r"(\d+)\s*/\s*(\d+)\s*K\s*\(Java/Others\)", v, re.I)
    if m:
        return f"{_mb(m[2], 'k')} (Java/others: {_mb(m[1], 'k')})"
    m = re.fullmatch(r"([\d.]+)\s*(KB|K|kilobytes?|MB|M|megabytes?|MiB|GB|G|GiB|gigabytes?)\b\s*(.*)", v, re.I)
    if m and not re.search(r"\d", m[3]):
        return "" if float(m[1]) == 0 else _mb(m[1], m[2]) + (f" {m[3]}" if m[3] else "")
    return None


def _limit_line(line):
    """{"tl", "ml", "in", "out", "points", "note"} when the line holds only limits / judge header items, else None."""
    s = re.sub(r"\*\*", "", line).replace("：", ": ").strip()
    s = re.sub(r"\$([\d.]+)\\texttt\{(\w+)\}\$", r"\1 \2", s)          # UOJ: $1\texttt{s}$
    s = re.sub(r"^-\s+", "", s).rstrip()
    note = _NOTE.search(s)
    if note:
        s = s[:note.start()]
    pieces = _KEYS.split(s)
    if len(pieces) < 3 or pieces[0].strip(" ,./"):
        return None
    got = {"note": note.group(1)} if note else {}
    it = iter(pieces[1:])
    for k, val in zip(it, it):
        k = re.sub(r"\s+", " ", k.lower())
        if re.fullmatch(_TL, k, re.I):
            t = _time(val)
            if t is None:
                return None
            got["tl"] = t
        elif re.fullmatch(_ML, k, re.I):
            t = _mem(val)
            if t is None:
                return None
            got["ml"] = t
        elif k == "points":
            got["points"] = val.strip(" ,")
        else:
            got["in" if k == "input" else "out"] = val.strip(" ,")
    return got if ("tl" in got or "ml" in got) else None


def layout(md, old=""):
    """Common layout for every judge: source line, '# Title', then '- Time limit: <n> s' / '- Memory limit: <n> MB'
    (read from the page header or the side panel, units normalized; a non-standard input / output file kept), the body
    with its sections at '##' (one level below the title), and a closing '## Problem info' list of '- Key: value'
    lines. Wording is unchanged. Idempotent."""
    # notes left in HTML comments (raw page blocks kept by a hand fix, LOJ "Migrated from original HTML table") are
    # not statement text: only the source line stays
    md = re.sub(r"(?m)^<!--(?! source:).*?-->[ \t]*\n?", "", md, flags=re.S)
    parts = re.split(r"(```.*?```)", md, flags=re.S)
    text = "\x02".join(parts[::2])                   # code blocks are left out of the line work
    lines = text.split("\n")
    h1 = next((i for i, l in enumerate(lines) if l.startswith("# ")), None)
    if h1 is None:
        return md
    head = {}
    # 1. header lines right under the title
    i = h1 + 1
    drop = set()
    while i < len(lines):
        l = lines[i]
        if not l.strip():
            i += 1
            continue
        got = _limit_line(l)
        if got is None:
            if re.match(r"(?i)^-\s+(input|output):\s*(.+)$", l.strip()) and head:
                k, v = re.match(r"(?i)^-\s+(input|output):\s*(.+)$", l.strip()).groups()
                head["in" if k.lower() == "input" else "out"] = v.strip()
                drop.add(i)
                i += 1
                continue
            break
        head.update(got)
        drop.add(i)
        i += 1
    # 2. the side-panel section
    info_at = None
    for j, l in enumerate(lines):
        if re.match(r"^#{2,4} Problem info\b", l):
            info_at = j
            lines[j] = "## Problem info"
            continue
        if info_at is not None and j > info_at:
            if l.startswith("#"):
                break
            got = _limit_line(l)
            if got:
                for k, v in got.items():
                    head.setdefault(k, v)
                drop.add(j)
                continue
            m = re.match(r"^-\s+([^:/\n]{1,40}?)\s*:\s*(?!//)(\S.*)$", l) or re.match(r"^([^:/\t\n]{1,40}):\t+(\S.*)$", l)
            if m:
                lines[j] = f"- {m.group(1).strip()}: {m.group(2).strip()}"
    if "tl" not in head or "ml" not in head:          # limits stated once in the statement text (left in place)
        found = {}
        for l in lines[h1 + 1:]:
            got = _limit_line(l) if "\x02" not in l else None
            for k in ("tl", "ml"):
                if got and k in got:
                    found.setdefault(k, set()).add(got[k])
        for k, vals in found.items():
            if len(vals) == 1:
                head.setdefault(k, vals.pop())
    if "tl" not in head or "ml" not in head:          # limits read by hand earlier (kept across rebuilds)
        for l in old.split("\n")[:12]:
            got = _limit_line(l) if l.startswith("- ") else None
            if got:
                for k, v in got.items():
                    if k in ("tl", "ml"):
                        head.setdefault(k, v)
    out = [l for j, l in enumerate(lines) if j not in drop]
    title = out[h1]
    # 3. heading levels: sections one level below the title; drop a heading that repeats the title
    levels = [len(re.match(r"#+", l).group(0)) for l in out[h1 + 1:] if re.match(r"#{2,6} ", l) and l != "## Problem info"]
    shift = min(levels) - 2 if levels and min(levels) > 2 else 0
    res = []
    for j, l in enumerate(out):
        m = re.match(r"(#{2,6}) (.*)$", l)
        if m and j > h1:
            if m.group(2).strip() == title[2:].strip():
                continue
            l = "#" * max(2, len(m.group(1)) - shift) + " " + m.group(2)
            if l.startswith("### Problem info"):
                l = "## Problem info"
        res.append(l)
    # 4. header block
    hb = []
    if head.get("tl"):
        hb.append(f"- Time limit: {head['tl']}")
    if head.get("ml"):
        hb.append(f"- Memory limit: {head['ml']}")
    for k, name in (("in", "Input"), ("out", "Output")):
        if head.get(k) and not _STD.match(head[k]):
            hb.append(f"- {name}: {head[k]}")
    extra = []
    if head.get("points"):
        extra.append(f"- Points: {head['points']}")
    if head.get("note"):
        extra.append(f"- Limits: {head['note']}")
    extra = [e for e in extra if e not in res]       # already in the kept side panel (rebuild)
    k = res.index(title)
    rest = "\n".join(res[k + 1:]).strip("\n")
    body = "\n".join(res[:k + 1]) + ("\n\n" + "\n".join(hb) if hb else "") + "\n\n" + rest
    if extra:
        if "\n## Problem info" in body:
            body = re.sub(r"(\n## Problem info\n\n?)", lambda m: m.group(1).rstrip("\n") + "\n\n" + "\n".join(extra) + "\n", body, count=1)
        else:
            body = body.rstrip("\n") + "\n\n## Problem info\n\n" + "\n".join(extra)
    body = re.sub(r"\n## Problem info\s*(?=\x02|$|\n#)", "\n", body)     # an emptied section goes away
    body = re.sub(r"\n## Problem info\n(?!\n)", "\n## Problem info\n\n", body)
    body = re.sub(r"\n{3,}", "\n\n", body)
    segs = body.split("\x02")
    res = "".join(s + (parts[2 * n + 1] if 2 * n + 1 < len(parts) else "") for n, s in enumerate(segs))
    return res.rstrip("\n") + "\n"


def convert(folder):
    folder = pathlib.Path(folder).resolve()
    src = folder / "statement.html"
    pdf_md = folder / "pdf.md"
    if pdf_md.exists():                               # PDF-only statement transcribed by hand: pdf.md is the source
        old = (folder / "statement.md").read_text() if (folder / "statement.md").exists() else ""
        m = re.match(r"<!-- source: (\S+) -->", src.read_text() if src.exists() else old)
        source = m.group(1) if m else "?"
        md = f"<!-- source: {source} -->\n\n{apply_texfix(tidy(pdf_md.read_text()), folder)}\n"
        info = re.search(r"\n(#{2,3} Problem info.*)$", old, re.S)
        if info and not re.search(r"^#{2,3} Problem info", md, re.M):
            md += "\n" + info.group(1).strip() + "\n"
        md = layout(md, old)
        (folder / "statement.md").write_text(md)
        return f"{folder.relative_to(REPO)}: {len(md)} chars (from pdf.md)"
    if not src.exists() or folder.parent.name == "hackerrank":
        # Markdown-source statements (Luogu / Library Checker / LOJ / CodeChef JSON, HackerRank API, hand copies):
        # statement.md is the source; only texfix.json is applied (an entry whose "to" is already there is skipped)
        md_path = folder / "statement.md"
        luogu = folder.parent.name == "luogu"
        if not md_path.exists():
            return f"{folder}: no statement.html, skipped"
        md = md_path.read_text()
        if luogu:
            md = luogu_math(md)
        side = folder / "texfix.json"
        # an entry whose "from" is gone was applied by an earlier run (re-running is safe and silent)
        fixes = [fx for fx in (json.loads(side.read_text()) if side.exists() else []) if fx["from"] in md]
        if fixes:
            parts = re.split(r"(```.*?```)", md, flags=re.S)
            for fx in fixes:
                parts = [q if k % 2 and not fx.get("code") else q.replace(fx["from"], fx["to"]) for k, q in enumerate(parts)]
                parts = re.split(r"(```.*?```)", "".join(parts), flags=re.S)
            md = "".join(parts)
        new = layout(md, md)
        if new != md_path.read_text():
            md_path.write_text(new)
        return f"{folder.relative_to(REPO)}: texfix applied to the Markdown source ({len(fixes)} entries)"
    raw = src.read_text()
    m = re.match(r"<!-- source: (\S+) -->", raw)
    source = m.group(1) if m else "?"
    side = folder / "images.json"
    images = json.loads(side.read_text()) if side.exists() else {}
    c = Conv(images)
    c.feed(raw)
    c.close()
    c.flush()
    joined = ""
    for i, blk in enumerate(c.out):
        tight = blk.startswith(LI) and i > 0 and c.out[i - 1].startswith(LI)
        joined += ("\n" if tight else "\n\n" if joined else "") + blk.lstrip(LI)
    body = tidy(joined)
    if folder.parent.name in ("spoj", "vnspoj"):
        body = spoj_blocks(body)
    body = apply_texfix(body, folder)
    old = (folder / "statement.md").read_text() if (folder / "statement.md").exists() else ""
    info = re.search(r"\n(#{2,3} Problem info.*)$", old, re.S)
    title = re.search(r"^# .+$", old, re.M)
    if not body.startswith("# ") and title:
        body = title.group(0) + "\n\n" + body
    md = f"<!-- source: {source} -->\n\n{body}\n"
    if info and not re.search(r"^#{2,3} Problem info", body, re.M):   # the page's own info section wins (SPOJ / VN SPOJ)
        md += "\n" + info.group(1).strip() + "\n"
    md = layout(md, old)
    (folder / "statement.md").write_text(md)
    return f"{folder.relative_to(REPO)}: {len(md)} chars, {c.img_n} images"


if __name__ == "__main__":
    args = sys.argv[1:]
    if args == ["--all"]:
        # every folder; HackerRank's statement.md comes from the API's Markdown (fetch_more.py), its HTML has math as
        # SVG only, so it is handled as a Markdown source
        args = sorted({str(p.parent) for p in (REPO / "statements").glob("*/*/statement.md") if "vnoj-saved" not in str(p)})
    for a in args:
        print(convert(a))
