#!/usr/bin/env python3
"""Render check (A1): find math / markup that did not render, in the built site and in the MDX sources.

Built site (web/dist, from the last full build), visible text inside <main> only, skipping code/pre/KaTeX/svg/script:
  render/katex-error     KaTeX error span (class katex-error) anywhere in the page
  render/empty-formula   KaTeX formula whose TeX annotation is empty
  render/raw-tex         TeX command (\\frac, \\le, ...) or \\( \\) \\[ \\] left in visible text
  render/stray-dollar    `$` that looks like a broken math delimiter (not a price such as $5)
  render/literal-bold    literal ** or __ in visible text (broken bold)
  render/undefined-nan   the words "undefined" or "NaN" in visible text
MDX sources (web/src/content/docs, front matter / code / JSX import-export removed):
  render/odd-dollar      paragraph with an odd number of unescaped single `$` (after removing $$..$$)
  render/table-pipe-math odd `$` count in a table cell (a `|` inside math splits the GFM cell)
  render/math-braces     math span with unbalanced { } (escaped \\{ \\} ignored)
  render/math-brackets   math span where ( + [ count differs from ) + ] count (half-open [l, r) is fine)
  render/math-in-code    inline code that holds $..$ math or a TeX command (probably meant as math)
  render/text-holds-math \\text{..} that contains a math command, ^ or _
  render/non-ascii-math  non-ASCII (e.g. Vietnamese) letter in math outside \\text{} (reuses scripts/katex_scan.py)

Dist findings are mapped back to the MDX source (route -> web/src/content/docs/<route>.mdx or <route>/index.mdx); the
line is the first source line that holds the offending snippet (0 if not found).
Authoring docs (docs/authoring/**) are skipped for math-in-code (they show syntax on purpose).

Usage: python3 scripts/consistency/check_render.py [--out FILE] [--no-dist] [--no-mdx] [--stats]
Default output: findings/render.jsonl in the reports folder (common.REPORTS).
"""
import argparse
import html
import json
import re
import sys
import unicodedata
from collections import Counter
from html.parser import HTMLParser
from pathlib import Path

REPO = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(REPO / "scripts"))
import katex_scan  # noqa: E402
sys.path.insert(0, str(Path(__file__).resolve().parent))
from common import FINDINGS  # noqa: E402

DIST = REPO / "web" / "dist"
DOCS = REPO / "web" / "src" / "content" / "docs"
DEFAULT_OUT = FINDINGS / "render.jsonl"

SKIP_TAGS = {"script", "style", "code", "pre", "svg", "math", "textarea", "template", "noscript", "kbd", "samp"}
VOID = {"area", "base", "br", "col", "embed", "hr", "img", "input", "link", "meta", "source", "track", "wbr"}
TEX_CMDS = (r"frac|dfrac|tfrac|le|leq|ge|geq|neq|ne|sum|prod|cdot|cdots|ldots|dots|times|sqrt|binom|lfloor|rfloor|lceil|"
            r"rceil|mathrm|mathbb|mathcal|operatorname|text|infty|alpha|beta|gamma|delta|epsilon|varepsilon|lambda|"
            r"sigma|omega|Theta|Omega|pmod|bmod|mod|equiv|oplus|land|lor|lnot|oplus|max|min|log|in|notin|subseteq|"
            r"subset|cup|cap|emptyset|to|rightarrow|leftarrow|Rightarrow|iff|implies|left|right|lvert|rvert|mid|"
            r"overline|underbrace|hat|bar|vec|pi|phi|mu|tau|varphi|approx|sim|pm|ldots")
RAW_TEX = re.compile(r"\\(?:" + TEX_CMDS + r")(?![A-Za-z])|\\[()\[\]]")


class MainText(HTMLParser):
    """Collect visible text chunks inside <main>, outside code/KaTeX; record KaTeX errors and empty formulas."""

    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.in_main = 0
        self.skip = 0          # depth inside a skipped subtree
        self.stack = []        # (tag, skipped_here)
        self.chunks = []
        self.cur = []
        self.katex_errors = []
        self.annot = None
        self.empty_formulas = 0

    def flush(self):
        if self.cur:
            self.chunks.append("".join(self.cur))
            self.cur = []

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        cls = a.get("class") or ""
        if "katex-error" in cls.split():
            self.katex_errors.append(a.get("title") or "")
        if tag == "main":
            self.in_main += 1
        if tag == "annotation" and a.get("encoding") == "application/x-tex":
            self.annot = []
        if tag in VOID:
            if tag == "br":
                self.cur.append(" ")
            return
        classes = cls.split()
        skip_here = (tag in SKIP_TAGS or "katex" in classes or "katex-display" in classes or "expressive-code" in classes
                     or "sr-only" in classes or "katex-error" in classes)
        if skip_here:
            self.skip += 1
        if tag in ("p", "li", "td", "th", "div", "h1", "h2", "h3", "h4", "h5", "h6", "dd", "dt", "summary", "blockquote"):
            self.flush()
        self.stack.append((tag, skip_here))

    def handle_endtag(self, tag):
        if tag == "annotation" and self.annot is not None:
            if not "".join(self.annot).strip():
                self.empty_formulas += 1
            self.annot = None
        if tag == "main":
            self.in_main -= 1
        if tag in VOID:
            return
        # pop to the matching tag (tolerate sloppy HTML)
        for i in range(len(self.stack) - 1, -1, -1):
            if self.stack[i][0] == tag:
                for t, s in self.stack[i:]:
                    if s:
                        self.skip -= 1
                del self.stack[i:]
                break
        if tag in ("p", "li", "td", "th", "div", "h1", "h2", "h3", "h4", "h5", "h6", "dd", "dt", "summary", "blockquote"):
            self.flush()

    def handle_data(self, data):
        if self.annot is not None:
            self.annot.append(data)
        if self.in_main and not self.skip:
            self.cur.append(data)


def route_to_source(rel: Path):
    """dist path (relative, .../index.html) -> source path relative to the repo, or None."""
    parts = rel.parts[:-1] if rel.name == "index.html" else rel.with_suffix("").parts
    route = "/".join(parts)
    cands = []
    if route:
        cands += [DOCS / f"{route}.mdx", DOCS / f"{route}.md", DOCS / route / "index.mdx", DOCS / route / "index.md"]
    else:
        cands += [DOCS / "index.mdx"]
    for c in cands:
        if c.exists():
            return c
    # case-insensitive fallback (Astro lowercases slugs)
    low = route.lower()
    for c in ALL_SOURCES:
        r = str(c.relative_to(DOCS).with_suffix("")).lower()
        if r == low or r == low + "/index":
            return c
    return None


ALL_SOURCES = []


def find_line(src_text: str, needle: str) -> int:
    if not src_text or not needle:
        return 0
    for cand in (needle, needle.strip()[:40], needle.strip()[:20]):
        cand = cand.strip()
        if len(cand) < 3:
            continue
        i = src_text.find(cand)
        if i >= 0:
            return src_text.count("\n", 0, i) + 1
    return 0


def snippet(text, start, end, pad=40):
    s = text[max(0, start - pad):end + pad]
    return re.sub(r"\s+", " ", s).strip()


DOLLAR_PRICE = re.compile(r"\$\d")


def check_dist(findings, stats):
    pages = sorted(DIST.rglob("*.html"))
    for p in pages:
        rel = p.relative_to(DIST)
        if rel.parts[0] in ("_astro", "pagefind") or rel.name == "404.html":
            continue
        raw = p.read_text(errors="replace")
        if "<main" not in raw:
            continue  # redirect stubs
        src = route_to_source(rel)
        src_rel = str(src.relative_to(REPO)) if src else f"web/dist/{rel}"
        src_text = src.read_text() if src else ""
        parser = MainText()
        try:
            parser.feed(raw)
            parser.close()
        except Exception as e:  # pragma: no cover
            print(f"parse error {rel}: {e}", file=sys.stderr)
            continue
        parser.flush()
        stats["dist_pages"] += 1

        def add(rule, line, msg, sev="review", sug=""):
            findings.append({"file": src_rel, "line": line, "check": f"render/{rule}", "severity": sev,
                             "message": msg, "suggestion": sug})
            stats[rule] += 1

        for title in parser.katex_errors:
            add("katex-error", 0, f"KaTeX error span in {rel.parent}: {title[:200]}")
        if parser.empty_formulas:
            add("empty-formula", 0, f"{parser.empty_formulas} empty KaTeX formula(s) in {rel.parent}")
        for chunk in parser.chunks:
            text = re.sub(r"\s+", " ", chunk)
            if not text.strip():
                continue
            for m in RAW_TEX.finditer(text):
                sn = snippet(text, m.start(), m.end())
                add("raw-tex", find_line(src_text, text[max(0, m.start() - 15):m.end() + 15]) or find_line(src_text, m.group(0)),
                    f"raw TeX `{m.group(0)}` in visible text: …{sn}…")
                break
            # dollars: a `$` touching TeX-ish characters ($O(, ^$, $\\, _$ ...) is a broken delimiter; a bare `$`
            # (BWT sentinel, "$cost" labels, prices) is fine
            t2 = DOLLAR_PRICE.sub("", text)
            m = re.search(r"\$(?=[A-Za-z]?[\\^_{}(])|[\\^_{}]\$", t2)
            if m:
                i = m.start()
                sn = snippet(t2, i, i + 1)
                add("stray-dollar", find_line(src_text, t2[i:i + 25]), f"`$` next to TeX in visible text (broken math delimiter?): …{sn}…")
            for m in re.finditer(r"\*\*|(?<![A-Za-z0-9_])__(?!int128|uint128|float128|builtin|gcd|lg|cplusplus|gnu|attribute|"
                                 r"GLIBCXX|FILE__|LINE__|func__|PRETTY|restrict|asm|typeof|inline|lg\b)", text):
                sn = snippet(text, m.start(), m.end())
                add("literal-bold", find_line(src_text, text[m.start():m.start() + 25]), f"literal `{m.group(0)}` in visible text: …{sn}…")
                break
            # "undefined behavior" / "gives NaN" in prose is fine: flag only a bare value (a cell or label that is just
            # the word, or the word glued to a number / unit / = / :)
            m = re.search(r"^\s*(undefined|NaN)\s*$|(?:[=:]\s*|\d)(undefined|NaN)\b(?! behavio)|\b(undefined|NaN)(?:%|px|ms\b|\s*/\s*\d)", text)
            if m:
                sn = snippet(text, m.start(), m.end())
                add("undefined-nan", find_line(src_text, m.group(0).strip()), f"bare `{m.group(0).strip()}` in visible text: …{sn}…")


# ---------------------------------------------------------------- MDX source checks

def strip_mdx(src: str) -> str:
    """katex_scan.strip_nonmath plus import/export lines and HTML comments (offsets kept)."""
    def blank(m):
        return re.sub(r"[^\n]", " ", m.group(0))
    s = katex_scan.strip_nonmath(src)
    s = re.sub(r"^(import|export)\s.*$", blank, s, flags=re.M)
    s = re.sub(r"<!--.*?-->", blank, s, flags=re.S)
    s = re.sub(r"\{/\*.*?\*/\}", blank, s, flags=re.S)
    return s


TEXT_GROUP = re.compile(r"\\(?:text|textrm|textbf|textit|mbox)\s*\{")
TEXT_OK_CMDS = {"\\", ",", " ", ";", "!", ":", "_", "&", "%", "#", "$", "{", "}", "textbf", "textit", "text", "ldots",
                "dots", "quad", "qquad", "emph", "'", "`", '"', "^", "~", "textasciitilde", "textendash", "textemdash",
                "textquotesingle", "textellipsis"}
CODE_MATH = re.compile(r"`([^`\n]+)`")
CODE_TEX = re.compile(r"\\(?:frac|dfrac|le|leq|ge|geq|neq|sum|prod|cdot|ldots|dots|times|sqrt|binom|lfloor|rfloor|lceil|"
                      r"rceil|mathrm|mathbb|operatorname|infty|alpha|beta|lambda|sigma|varepsilon|equiv|pmod|bmod|oplus|"
                      r"mid|in|to|log|max|min)(?![A-Za-z])")


def text_groups(math):
    for m in TEXT_GROUP.finditer(math):
        depth, j = 1, m.end()
        while j < len(math) and depth:
            if math[j] == "\\":
                j += 2
                continue
            if math[j] == "{":
                depth += 1
            elif math[j] == "}":
                depth -= 1
            j += 1
        yield math[m.end():j - 1]


def para_bracket_balanced(s: str, off: int) -> bool:
    """True if all math spans of the paragraph around `off` together pair their brackets (math split around code)."""
    a = s.rfind("\n\n", 0, off)
    b = s.find("\n\n", off)
    para = s[a + 1 if a >= 0 else 0: b if b >= 0 else len(s)]
    o = c = 0
    for _, m in katex_scan.math_spans(para):
        m = re.sub(r"\\[{}]|\\(?:left|right|big|Big|bigg|Bigg)[lr]?\s*[()\[\]]", "", m)
        o += m.count("(") + m.count("[")
        c += m.count(")") + m.count("]")
    return o == c


def check_mdx(findings, stats):
    for p in sorted(DOCS.rglob("*.md*")):
        if p.suffix not in (".md", ".mdx"):
            continue
        raw = unicodedata.normalize("NFC", p.read_text())
        rel = str(p.relative_to(REPO))
        docrel = str(p.relative_to(DOCS))
        authoring = docrel.startswith(("docs/authoring/", "vi/docs/authoring/"))
        s = strip_mdx(raw)
        stats["mdx_files"] += 1

        def add(rule, off_or_line, msg, sev="review", sug="", is_line=False):
            line = off_or_line if is_line else s.count("\n", 0, off_or_line) + 1
            findings.append({"file": rel, "line": line, "check": f"render/{rule}", "severity": sev,
                             "message": msg, "suggestion": sug})
            stats[rule] += 1

        # odd-dollar per paragraph
        no_display = re.sub(r"\$\$.*?\$\$", lambda m: re.sub(r"[^\n]", " ", m.group(0)), s, flags=re.S)
        pos = 0
        for para in re.split(r"(\n[ \t]*\n)", no_display):
            if "$" in para:
                ds = [m.start() for m in re.finditer(r"(?<!\\)\$", para)]
                # JSX template literals `${` are not math
                ds = [d for d in ds if not para.startswith("${", d)]
                lone = len(ds) == 1 and re.match(r"\$(\s|$|[).,;|])", para[ds[0]:])
                if len(ds) % 2 and not lone:
                    first = para[ds[-1]:ds[-1] + 40].strip()
                    add("odd-dollar", pos + ds[0], f"odd number ({len(ds)}) of `$` in paragraph; last near: {first!r}")
            pos += len(para)

        # math inside a table cell that holds `|`: GFM splits the cell at the pipe, the `$` pair breaks
        off = 0
        for ln_no, ln in enumerate(s.split("\n"), 1):
            if ln.lstrip().startswith("|") and "$" in ln:
                cells = re.split(r"(?<!\\)\|", ln)
                for cell in cells:
                    ds = [m.start() for m in re.finditer(r"(?<!\\)\$", cell.replace("$$", "  "))]
                    lone = len(ds) == 1 and re.match(r"\$\s", cell[ds[0]:])  # literal sentinel `+ $`
                    if len(ds) % 2 and not lone:
                        add("table-pipe-math", ln_no, f"odd `$` in table cell (a `|` inside math splits the cell; use \\lvert \\rvert, \\vert or \\mid): {cell.strip()[:100]!r}",
                            is_line=True)
                        break

        for off, math in katex_scan.math_spans(s):
            core = re.sub(r"\\[{}]", "", math)
            core = re.sub(r"\\(?:[lr]brace|[lr]angle|[lr]vert|[lr]Vert)", "", core)
            if core.count("{") != core.count("}"):
                add("math-braces", off, f"unbalanced braces ({core.count('{')} open, {core.count('}')} close) in ${math.strip()[:120]}$")
            br = re.sub(r"\\(?:left|right|big|Big|bigg|Bigg)[lr]?\s*[()\[\]]", "", core)
            o = br.count("(") + br.count("[")
            c = br.count(")") + br.count("]")
            if o != c and not para_bracket_balanced(s, off):
                add("math-brackets", off, f"brackets do not pair ({o} open, {c} close) in ${math.strip()[:120]}$")
            for grp in text_groups(math):
                cmds = re.findall(r"\\([A-Za-z]+|.)", grp)
                bad = [c for c in cmds if c not in TEXT_OK_CMDS]
                if bad or re.search(r"(?<!\\)[\^_]", grp):
                    add("text-holds-math", off, f"\\text{{{grp[:80]}}} holds math ({', '.join(bad) or '^ or _'}) in ${math.strip()[:100]}$")
                    break
            bare, _ = katex_scan.outside_text(math)
            bad = sorted({ch for ch in bare if ord(ch) > 127 and ch not in katex_scan.MATH_OK and not 0x391 <= ord(ch) <= 0x3C9})
            if bad:
                rep = {"≤": r"\le ", "≥": r"\ge ", "≠": r"\ne ", "×": r"\times ", "·": r"\cdot ", "→": r"\to ", "…": r"\dots "}
                if all(ch in rep for ch in bad):
                    fixed = math
                    for ch in bad:
                        fixed = re.sub(re.escape(ch) + r"\s?", lambda _m, ch=ch: rep[ch], fixed)
                    add("non-ascii-math", off, f"Unicode symbol {''.join(bad)!r} in math, use the TeX command: ${math.strip()[:120]}$",
                        sev="fix", sug=f"${fixed}$")
                else:
                    add("non-ascii-math", off, f"non-ASCII letter {''.join(bad)!r} in math outside \\text{{}} (KaTeX warns, renders badly): "
                        f"${math.strip()[:120]}$")

        if not authoring:
            # code spans in prose only (fenced code removed, inline code kept)
            def blank(m):
                return re.sub(r"[^\n]", " ", m.group(0))
            s2 = re.sub(r"\A---\n.*?\n---\n", blank, raw, flags=re.S)
            s2 = re.sub(r"^(\s*)(```|~~~).*?^\s*\2[^\n]*$", blank, s2, flags=re.S | re.M)
            for m in CODE_MATH.finditer(s2):
                body = m.group(1)
                if re.fullmatch(r"\s*\$[^$]+\$\s*", body) or re.search(r"(^|\s)\$[^$\s][^$]*\$(\s|$)", body) or CODE_TEX.search(body):
                    if "\\n" in body and not CODE_TEX.search(body.replace("\\n", "")):
                        continue
                    add("math-in-code", m.start(), f"inline code looks like math: `{body[:100]}`",
                        sug=f"${body.strip().strip('$')}$" if body.strip().startswith("$") else "")


def main():
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0], formatter_class=argparse.RawDescriptionHelpFormatter,
                                 epilog=__doc__)
    ap.add_argument("--out", default=str(DEFAULT_OUT))
    ap.add_argument("--no-dist", action="store_true")
    ap.add_argument("--no-mdx", action="store_true")
    ap.add_argument("--stats", action="store_true", help="print counts per rule to stderr")
    a = ap.parse_args()
    ALL_SOURCES.extend(sorted(DOCS.rglob("*.md*")))
    findings, stats = [], Counter()
    if not a.no_dist:
        check_dist(findings, stats)
    if not a.no_mdx:
        check_mdx(findings, stats)
    # a dist `$O(` that comes from a table cell split by `|` is the same bug as the MDX table-pipe-math finding
    mdx_dollar = {f["file"] for f in findings if f["check"] in ("render/table-pipe-math", "render/odd-dollar")}
    findings = [f for f in findings if not (f["check"] == "render/stray-dollar" and f["file"] in mdx_dollar)]
    findings.sort(key=lambda f: (f["file"], f["line"], f["check"], f["message"]))
    out = Path(a.out)
    out.parent.mkdir(parents=True, exist_ok=True)
    with out.open("w") as fh:
        for f in findings:
            fh.write(json.dumps(f, ensure_ascii=False) + "\n")
    print(f"{len(findings)} findings -> {out}", file=sys.stderr)
    for k, v in sorted(stats.items()):
        print(f"  {k}: {v}", file=sys.stderr)


if __name__ == "__main__":
    main()
