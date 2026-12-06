"""Rebuild statement.md from the saved statement.html (Codeforces, VNOJ, SPOJ).

Usage: python3 -I scripts/statement_cache/html2md.py statements/<judge>/<id> [...]
       python3 -I scripts/statement_cache/html2md.py --all

The HTML is untrusted web data: it is only parsed (stdlib html.parser) and
written back as text, never executed. Wording is kept as on the page; only the
markup changes:
  - MathJax <script type="math/tex"> and VNOJ ~...~ become $...$ / $$...$$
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
A statement that exists only as a PDF is transcribed into pdf.md (Markdown + TeX) next to
statement.pdf; statement.md is then built from pdf.md instead of the HTML.
An existing "### Problem info ..." section at the end of the old statement.md
(limits read from the judge's side panel) is kept.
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


def tidy(md):
    # raw TeX delimiters -> $...$ (VNOJ/DMOJ ~...~, Codeforces $$$...$$$), outside code blocks
    parts = re.split(r"(```.*?```)", md, flags=re.S)
    for i in range(0, len(parts), 2):
        p = re.sub(r"\$\$\$\$\$\$(.+?)\$\$\$\$\$\$", r"\n$$\1$$\n", parts[i], flags=re.S)  # Codeforces raw display TeX
        p = re.sub(r"\$\$\$(.+?)\$\$\$", r"$\1$", p, flags=re.S)                   # Codeforces raw inline TeX
        p = re.sub(r"~([^~\n]+)~", r"$\1$", p)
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
        p = "".join(q if q[:1] in "`$" and len(q) > 2 else re.sub(r"(?<!\S)(?:\*\*\s*\*\*|\*\s*\*)(?!\S)", "", q)
                    for q in re.split(r"(`[^`\n]+`|\$[^$\n]+\$)", p))   # empty emphasis / code, never the ends of **bold** or inside `code`
        p = re.sub(r"\n{3,}", "\n\n", p)
        parts[i] = p
    return "".join(parts).strip()


def convert(folder):
    folder = pathlib.Path(folder).resolve()
    src = folder / "statement.html"
    pdf_md = folder / "pdf.md"
    if pdf_md.exists():                               # PDF-only statement transcribed by hand: pdf.md is the source
        old = (folder / "statement.md").read_text() if (folder / "statement.md").exists() else ""
        m = re.match(r"<!-- source: (\S+) -->", src.read_text() if src.exists() else old)
        source = m.group(1) if m else "?"
        md = f"<!-- source: {source} -->\n\n{tidy(pdf_md.read_text())}\n"
        info = re.search(r"\n(### Problem info.*)$", old, re.S)
        if info:
            md += "\n" + info.group(1).strip() + "\n"
        (folder / "statement.md").write_text(md)
        return f"{folder.relative_to(REPO)}: {len(md)} chars (from pdf.md)"
    if not src.exists():
        return f"{folder}: no statement.html, skipped"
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
    old = (folder / "statement.md").read_text() if (folder / "statement.md").exists() else ""
    info = re.search(r"\n(### Problem info.*)$", old, re.S)
    title = re.search(r"^# .+$", old, re.M)
    if not body.startswith("# ") and title:
        body = title.group(0) + "\n\n" + body
    md = f"<!-- source: {source} -->\n\n{body}\n"
    if info and "### Problem info" not in body:    # the page's own info section wins (SPOJ / VN SPOJ)
        md += "\n" + info.group(1).strip() + "\n"
    (folder / "statement.md").write_text(md)
    return f"{folder.relative_to(REPO)}: {len(md)} chars, {c.img_n} images"


if __name__ == "__main__":
    args = sys.argv[1:]
    if args == ["--all"]:
        args = sorted({str(p.parent) for pat in ("*/*/statement.html", "*/*/pdf.md")
                       for p in (REPO / "statements").glob(pat)})
        # HackerRank: statement.md comes from the API's Markdown (fetch_more.py); its HTML has math as SVG only
        args = [a for a in args if "/hackerrank/" not in a]
    for a in args:
        print(convert(a))
