#!/usr/bin/env python3
"""Find $...$ / $$...$$ math spans in MDX with non-ASCII characters.

Category A (bad): non-ASCII outside \\text{...}/\\mathrm{...}/... -> KaTeX warns and renders badly.
Category B (--text): Vietnamese letters (U+1EA0-U+1EFF) inside \\text{} -> KaTeX strict still warns
(unsupported codepoint) but renders fine.
Usage: katex_scan.py [--text] [--summary] ROOT
"""
import re
import sys
import unicodedata
from pathlib import Path

TEXT_CMDS = ("text", "textrm", "textbf", "textit", "textsf", "texttt", "textnormal", "mbox", "hbox")

# KaTeX renders these in math mode without a warning and they have no simpler ASCII form.
MATH_OK = set("°−")


def strip_nonmath(src: str) -> str:
    """Blank out front matter, fenced code, inline code (keep offsets/line numbers)."""
    def blank(m):
        return re.sub(r"[^\n]", " ", m.group(0))
    src = re.sub(r"\A---\n.*?\n---\n", blank, src, flags=re.S)
    src = re.sub(r"^(\s*)(```|~~~).*?^\s*\2[^\n]*$", blank, src, flags=re.S | re.M)
    src = re.sub(r"`[^`\n]*`", blank, src)
    return src


def math_spans(src: str):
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
            # inline: up to next unescaped $ on same paragraph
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


def outside_text(math: str) -> tuple[str, str]:
    """Return (math with text-command groups removed, concatenated text-group contents)."""
    out, inside = [], []
    i = 0
    pat = re.compile(r"\\(" + "|".join(TEXT_CMDS) + r")\s*\{")
    while i < len(math):
        m = pat.match(math, i)
        if m:
            depth, j = 1, m.end()
            while j < len(math) and depth:
                if math[j] == "{":
                    depth += 1
                elif math[j] == "}":
                    depth -= 1
                j += 1
            inside.append(math[m.end():j - 1])
            out.append(" ")
            i = j
            continue
        out.append(math[i])
        i += 1
    return "".join(out), "".join(inside)


def main():
    args = sys.argv[1:]
    text_mode = "--text" in args
    summary = "--summary" in args
    roots = [a for a in args if not a.startswith("--")]
    total, files = 0, {}
    for root in roots:
        for p in sorted(Path(root).rglob("*.mdx")):
            raw = unicodedata.normalize("NFC", p.read_text())
            src = strip_nonmath(raw)
            for off, math in math_spans(src):
                bare, inside = outside_text(math)
                if text_mode:
                    bad = sorted({ch for ch in inside if 0x1EA0 <= ord(ch) <= 0x1EFF})
                else:
                    bad = sorted({ch for ch in bare if ord(ch) > 127 and ch not in MATH_OK and not 0x391 <= ord(ch) <= 0x3C9})
                if bad:
                    line = src.count("\n", 0, off) + 1
                    total += 1
                    files[str(p)] = files.get(str(p), 0) + 1
                    if not summary:
                        print(f"{p}:{line}: {''.join(bad)!r}: ${math.strip()[:160]}$")
    if summary:
        for f, c in sorted(files.items(), key=lambda x: -x[1]):
            print(f"{c:4d} {f}")
    print(f"TOTAL {total} spans in {len(files)} files", file=sys.stderr)


if __name__ == "__main__":
    main()
