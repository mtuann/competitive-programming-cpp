#!/usr/bin/env python3
"""Shared helpers for the consistency survey and lint (scripts/consistency/).

Not a command: imported by survey.py and lint_consistency.py.

- REPORTS, FINDINGS: where the checks write by default (environment variable CP_REPORTS, else build/reports);
- iter_pages(): every MDX page under web/src/content/docs with its language (en / vi) and page type;
- page_type(): topic, area, note, ladder, hotsheet, cheatsheet, notebook, docs, contest, practice, home;
- Page: the raw text plus three blanked views that keep offsets and line numbers:
    prose  - front matter, fenced code, inline code, import/export blocks, HTML comments, URLs of
             markdown links and bare URLs blanked; math spans are kept;
    nomath - prose with math spans blanked too (plain text only);
    math   - list of (offset, body, display) math spans found in prose.
"""
from __future__ import annotations

import os
import re
import unicodedata
from dataclasses import dataclass, field
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
# Where the checks write their findings: build/ is git-ignored; CP_REPORTS puts them in another folder.
REPORTS = Path(os.environ.get("CP_REPORTS") or ROOT / "build" / "reports")
FINDINGS = REPORTS / "findings"
DOCS = ROOT / "web" / "src" / "content" / "docs"


def blank(s: str) -> str:
    """Replace every character except newline by a space (keeps offsets)."""
    return re.sub(r"[^\n]", " ", s)


def _blank_match(m: re.Match) -> str:
    return blank(m.group(0))


def page_type(rel: str) -> str:
    """Page type from the path relative to DOCS (without the vi/ prefix)."""
    parts = rel[:-4].split("/") if rel.endswith(".mdx") else rel.split("/")
    if parts[-1] == "index" and len(parts) > 1:
        parts = parts[:-1]
    top = parts[0]
    if top == "topics":
        return "topic" if len(parts) >= 3 else "area"
    if top == "practice":
        if len(parts) >= 2 and parts[1] == "ladders":
            if len(parts) >= 5:
                return "note"
            return "ladder"
        return "practice"
    if top == "notebook":
        if parts[-1].endswith("-hot-sheet"):
            return "hotsheet"
        if parts[-1].endswith("-cheatsheet"):
            return "cheatsheet"
        return "notebook"
    if top == "docs":
        return "docs"
    if top == "contests":
        return "contest"
    return "home"


def strip_front_matter(src: str) -> str:
    return re.sub(r"\A---\r?\n.*?\r?\n---[^\n]*\n", _blank_match, src, count=1, flags=re.S)


def front_matter(src: str) -> str:
    m = re.match(r"^---\r?\n(.*?)\r?\n---", src, re.S)
    return m.group(1) if m else ""


def strip_code(src: str) -> str:
    """Blank fenced code blocks (``` or ~~~, any indent)."""
    out, fence = [], None
    for line in src.split("\n"):
        m = re.match(r"^\s*(```+|~~~+)", line)
        if fence:
            out.append(blank(line))
            if m and m.group(1)[0] == fence[0] and len(m.group(1)) >= len(fence) and not line.strip()[len(m.group(1)):].strip():
                fence = None
            continue
        if m:
            fence = m.group(1)
            out.append(blank(line))
            continue
        out.append(line)
    return "\n".join(out)


def strip_imports_exports(src: str) -> str:
    """Blank `import ...` lines and `export ...` blocks (multi-line ones until brackets balance)."""
    lines = src.split("\n")
    out, depth, in_export = [], 0, False
    for line in lines:
        if in_export:
            depth += line.count("{") + line.count("[") + line.count("(") - line.count("}") - line.count("]") - line.count(")")
            out.append(blank(line))
            if depth <= 0:
                in_export = False
            continue
        if re.match(r"^import\s", line):
            out.append(blank(line))
            continue
        if re.match(r"^export\s", line):
            depth = line.count("{") + line.count("[") + line.count("(") - line.count("}") - line.count("]") - line.count(")")
            out.append(blank(line))
            in_export = depth > 0
            continue
        out.append(line)
    return "\n".join(out)


def strip_inline_code(src: str) -> str:
    # double-backtick spans first, then single
    src = re.sub(r"``[^\n]*?``", _blank_match, src)
    return re.sub(r"`[^`\n]*`", _blank_match, src)


def strip_urls(src: str) -> str:
    src = re.sub(r"\]\([^)\s]*\)", lambda m: "]" + blank(m.group(0)[1:]), src)  # link targets
    src = re.sub(r"https?://[^\s'\"<>)\]]+", _blank_match, src)
    src = re.sub(r"<!--.*?-->", _blank_match, src, flags=re.S)
    return src


def math_spans(src: str):
    """(offset, body, display) of $...$ and $$...$$ spans (same scanner as scripts/katex_scan.py)."""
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
                yield i, src[i + 2:j], True
                i = j + 2
                continue
            j = i + 1
            while j < n and src[j] != "$" and not src.startswith("\n\n", j):
                if src[j] == "\\":
                    j += 1
                j += 1
            if j < n and src[j] == "$":
                yield i, src[i + 1:j], False
                i = j + 1
                continue
        i += 1


def jsx_tag_spans(src: str):
    """(start, end) of JSX / HTML tags `<Name ...>` / `</Name>` / `<Name ... />`, multi-line, braces and quotes aware.
    The text between an opening and a closing tag (children) is not part of a span."""
    i, n = 0, len(src)
    while i < n:
        j = src.find("<", i)
        if j == -1 or j + 1 >= n:
            return
        if not re.match(r"</?[A-Za-z]", src[j:j + 3]):
            i = j + 1
            continue
        k, depth, quote = j + 1, 0, None
        while k < n:
            c = src[k]
            if quote:
                if c == "\\":
                    k += 2
                    continue
                if c == quote:
                    quote = None
            elif c in "'\"`" and depth > 0 or (c in "\"'" and depth == 0 and src[k - 1] == "="):
                quote = c
            elif c == "{":
                depth += 1
            elif c == "}":
                depth -= 1
            elif c == ">" and depth <= 0:
                break
            elif c == "\n" and depth == 0 and src.startswith("\n\n", k):
                break  # not a tag after all
            k += 1
        yield j, min(k + 1, n)
        i = k + 1


@dataclass
class Page:
    path: Path
    rel: str          # repo-relative path
    lang: str         # en / vi
    ptype: str
    raw: str
    prose: str = ""
    nomath: str = ""
    math: list = field(default_factory=list)
    _line_starts: list = field(default_factory=list)

    def __post_init__(self):
        s = strip_front_matter(self.raw)
        s = strip_code(s)
        s = strip_imports_exports(s)
        s = strip_inline_code(s)
        s = strip_urls(s)
        self.prose = s
        self.math = list(math_spans(s))
        chars = list(s)
        for off, body, disp in self.math:
            end = off + len(body) + (4 if disp else 2)
            for k in range(off, end):
                if chars[k] != "\n":
                    chars[k] = " "
        self.nomath = "".join(chars)
        # text: nomath without JSX / HTML tags and their props (component props are plain strings, not Markdown)
        self.jsx = list(jsx_tag_spans(self.nomath))
        tchars = list(self.nomath)
        for a, b in self.jsx:
            for k in range(a, b):
                if tchars[k] != "\n":
                    tchars[k] = " "
        self.text_expr = "".join(tchars)  # still has MDX {expressions}
        # MDX {expressions} in prose are JavaScript, not text: blank them (balanced, not escaped \{)
        k, n = 0, len(tchars)
        while k < n:
            if tchars[k] == "{" and (k == 0 or tchars[k - 1] != "\\"):
                depth, j = 1, k + 1
                while j < n and depth:
                    if tchars[j] == "{" and tchars[j - 1] != "\\":
                        depth += 1
                    elif tchars[j] == "}" and tchars[j - 1] != "\\":
                        depth -= 1
                    j += 1
                if depth == 0:
                    for t in range(k, j):
                        if tchars[t] != "\n":
                            tchars[t] = " "
                    k = j
                    continue
            k += 1
        self.text = "".join(tchars)
        # math only where Markdown renders it (not inside JSX props)
        self.math = [m for m in self.math if not self.in_jsx(m[0])]
        starts, pos = [0], 0
        for line in self.raw.split("\n"):
            pos += len(line) + 1
            starts.append(pos)
        self._line_starts = starts

    def in_jsx(self, offset: int) -> bool:
        import bisect
        k = bisect.bisect_right(self._jsx_starts, offset) - 1
        return k >= 0 and offset < self.jsx[k][1]

    @property
    def _jsx_starts(self):
        if not hasattr(self, "_js"):
            object.__setattr__(self, "_js", [a for a, _ in self.jsx])
        return self._js

    def line_of(self, offset: int) -> int:
        import bisect
        return bisect.bisect_right(self._line_starts, offset)

    def line_text(self, lineno: int) -> str:
        if not hasattr(self, "_lines"):
            object.__setattr__(self, "_lines", self.raw.split("\n"))
        return self._lines[lineno - 1] if 0 < lineno <= len(self._lines) else ""


def load_page(path: Path) -> Page:
    rel_docs = path.relative_to(DOCS).as_posix()
    lang = "vi" if rel_docs.startswith("vi/") else "en"
    base = rel_docs[3:] if lang == "vi" else rel_docs
    raw = unicodedata.normalize("NFC", path.read_text(encoding="utf-8"))
    return Page(path=path, rel=path.relative_to(ROOT).as_posix(), lang=lang, ptype=page_type(base), raw=raw)


def iter_pages(paths: list[str] | None = None):
    if paths:
        files = []
        for p in paths:
            pp = Path(p)
            if not pp.is_absolute():
                pp = (Path.cwd() / pp).resolve()
            if pp.is_dir():
                files += sorted(pp.rglob("*.mdx"))
            else:
                files.append(pp)
    else:
        files = sorted(DOCS.rglob("*.mdx"))
    for f in files:
        yield load_page(f)


def headings(raw: str) -> list[tuple[int, str, int]]:
    """(level, text, 1-based line) of ATX headings outside code."""
    body = strip_code(strip_front_matter(raw))
    res = []
    for i, line in enumerate(body.split("\n"), 1):
        m = re.match(r"^(#{1,6})\s+(.+?)\s*#*\s*$", line)
        if m:
            res.append((len(m.group(1)), m.group(2).strip(), i))
    return res
