#!/usr/bin/env python3
"""Link text = target page title (topic-review-standard, "Site Frame": "Link text equals the target page title (or an
alias listed in the check), in EN and VI").

Reads every MDX page (EN + VI), finds each Markdown link `[text](href)` in prose (not in code, front matter, imports or
JSX props) whose href is an internal page, and compares the text with the target page's front-matter `title`. A link
whose text is an accepted alias (scripts/consistency/link_text_aliases.json: explicit aliases per target, and derived
short forms: the title before a trailing ' (…)' or the first ' / ', a note's problem name without its id) passes.

Kinds (the rule id is `link-text/<kind>`):
  case    text equals the title up to case, Markdown marks (`*_), punctuation and spacing ("prefix sums")
  short   text is a shortened title ("Fenwick" for "Fenwick Tree")
  extra   text holds the title plus words ("the Fenwick Tree page", "Two-SAT hot sheet")
  other   anything else
  anchor  a link to a heading of another page (`page/#id`): passes when the text is the page title, the heading text
          or "<title>: <heading>"; otherwise reported for review (never fixed)
`case`, `short`, `extra` and `other` have severity "fix" for `case` and "review" for the others; the suggestion is the
title.

Usage:
    python3 scripts/consistency/check_link_text.py                # all pages -> findings/link-text.jsonl, counts per kind
    python3 scripts/consistency/check_link_text.py --stdout       # print findings instead
    python3 scripts/consistency/check_link_text.py --out FILE
    python3 scripts/consistency/check_link_text.py PATH...        # only these files / folders
    python3 scripts/consistency/check_link_text.py --fix [--fix-kinds case,short,extra,other]
                                                                  # rewrite link text to the title (default: case only)
"""
from __future__ import annotations

import argparse
import json
import posixpath
import re
import sys
import unicodedata
from collections import Counter
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from common import DOCS, ROOT, blank, jsx_tag_spans, strip_code, strip_front_matter, strip_imports_exports  # noqa: E402

DEFAULT_OUT = ROOT.parent / "level4-reports/merged/findings/link-text.jsonl"
ALIASES = Path(__file__).resolve().parent / "link_text_aliases.json"
BASE = "/competitive-programming-cpp/"
LINK = re.compile(r"(?<![!\\])\[((?:[^\[\]\n]|\[[^\[\]\n]*\])+)\]\(([^)\s]+)\)")
INLINE_CODE = re.compile(r"``[^\n]*?``|`[^`\n]*`")
SEVERITY = {"case": "fix", "short": "review", "extra": "review", "other": "review", "anchor": "review"}


def finding(rel, line, kind, msg, sev, sugg=""):
    return {"file": rel, "line": line, "check": f"link-text/{kind}", "severity": sev, "message": msg, "suggestion": sugg}


def fm_title(src: str) -> str | None:
    m = re.match(r"^---\r?\n(.*?)\r?\n---", src, re.S)
    if not m:
        return None
    t = re.search(r"(?m)^title:\s*(.*)$", m.group(1))
    if not t:
        return None
    v = t.group(1).strip()
    if len(v) >= 2 and v[0] == v[-1] and v[0] in "\"'":
        v = v[1:-1].replace('\\"', '"')
    return unicodedata.normalize("NFC", v)


def page_url(path: Path) -> str:
    rel = path.relative_to(DOCS).with_suffix("").as_posix()
    if rel == "index":
        return "/"
    if rel.endswith("/index"):
        rel = rel[: -len("/index")]
    return "/" + rel + "/"


def url_to_file(url: str) -> Path | None:
    u = url.strip("/")
    for cand in ((DOCS / "index.mdx",) if not u else (DOCS / f"{u}.mdx", DOCS / u / "index.mdx")):
        if cand.exists():
            return cand
    return None


def resolve(page: Path, href: str) -> tuple[Path | None, str]:
    """Internal href -> (target file, anchor). (None, '') for external, in-page or file links."""
    if re.match(r"^[a-z][a-z0-9+.-]*:", href, re.I) or href.startswith(("#", "//")):
        return None, ""
    path, _, anchor = href.partition("#")
    path = path.split("?")[0]
    if not path or re.search(r"\.[a-z0-9]{1,5}$", path, re.I):
        return None, ""
    if path.startswith(BASE):
        url = "/" + path[len(BASE):]
    elif path.startswith("/"):
        return None, ""
    else:
        url = posixpath.normpath(posixpath.join(page_url(page), path))
    return url_to_file(url), anchor


def norm(s: str) -> str:
    s = unicodedata.normalize("NFC", s).lower()
    s = re.sub(r"[`*_]", "", s)
    s = re.sub(r"[^\w]+", " ", s)
    return s.strip()


def slugify(s: str) -> str:
    """github-slugger, close enough for headings: lowercase, drop punctuation, spaces -> '-'."""
    s = re.sub(r"[`*]|(?<!\w)_|_(?!\w)|\$[^$]*\$", lambda m: "" if m.group(0)[0] != "$" else m.group(0), s)
    s = unicodedata.normalize("NFC", s).lower()
    s = re.sub(r"[^\w\- ]", "", s)
    return s.replace(" ", "-")


_cache: dict[Path, tuple[str | None, dict[str, str]]] = {}


def target_info(path: Path) -> tuple[str | None, dict[str, str]]:
    if path not in _cache:
        src = path.read_text(encoding="utf-8")
        heads = {}
        body = strip_code(strip_front_matter(src))
        for ln in body.split("\n"):
            m = re.match(r"^#{2,6}\s+(.+?)\s*#*\s*$", ln)
            if m:
                text = re.sub(r"\s*\{#([^}]+)\}\s*$", "", m.group(1))
                custom = re.search(r"\{#([^}]+)\}\s*$", m.group(1))
                heads[custom.group(1) if custom else slugify(text)] = text
        _cache[path] = (fm_title(src), heads)
    return _cache[path]


def load_aliases() -> tuple[dict[str, set[str]], dict]:
    """(target route without vi/, e.g. topics/graphs/two-sat -> accepted texts), derived-form switches."""
    if not ALIASES.exists():
        return {}, {}
    data = json.loads(ALIASES.read_text())
    return {k.strip("/"): set(v) for k, v in data.get("aliases", {}).items()}, data.get("derived", {})


def derived_forms(title: str, route: str, derived: dict) -> set[str]:
    out = set()
    if derived.get("beforeParen"):
        m = re.match(r"^(.+?)\s+\([^()]*\)$", title)
        if m:
            out.add(m.group(1))
    if derived.get("beforeSlash") and " / " in title:
        out.add(title.split(" / ")[0])
    if derived.get("noteName") and len(route.split("/")) >= 5 and route.startswith("practice/ladders/"):
        t = re.sub(r"^[\w.-]+\s+-\s+", "", title)
        out.add(t)
        out.add(re.sub(r"\s+\([^()]*\)$", "", t))
    out.discard(title)
    return out


def route_of(path: Path) -> str:
    r = page_url(path).strip("/")
    return r[3:] if r.startswith("vi/") else ("" if r == "vi" else r)


def scan_view(raw: str) -> str:
    s = strip_imports_exports(strip_code(strip_front_matter(raw)))
    chars = list(s)
    for a, b in jsx_tag_spans(s):
        for k in range(a, b):
            if chars[k] != "\n":
                chars[k] = " "
    s = "".join(chars)
    s = re.sub(r"<!--.*?-->", lambda m: blank(m.group(0)), s, flags=re.S)
    return s


def classify(text: str, title: str) -> str | None:
    if text == title:
        return None
    nt, nT = norm(text), norm(title)
    if not nt:
        return "other"
    if nt == nT:
        return "case"
    if re.search(rf"(?<!\w){re.escape(nt)}(?!\w)", nT):
        return "short"
    if re.search(rf"(?<!\w){re.escape(nT)}(?!\w)", nt):
        return "extra"
    return "other"


def check_page(path: Path, aliases: tuple[dict[str, set[str]], dict]):
    explicit, derived = aliases
    raw = unicodedata.normalize("NFC", path.read_text(encoding="utf-8"))
    view = scan_view(raw)
    rel = path.relative_to(ROOT).as_posix()
    code_spans = [(m.start(), m.end()) for m in INLINE_CODE.finditer(view)]
    out, edits = [], []
    for m in LINK.finditer(view):
        if any(a <= m.start() < b for a, b in code_spans):
            continue
        text, href = m.group(1).strip(), m.group(2)
        tgt, anchor = resolve(path, href)
        if tgt is None or tgt == path:
            continue
        title, heads = target_info(tgt)
        if not title:
            continue
        line = view.count("\n", 0, m.start()) + 1
        route = route_of(tgt)
        acc = explicit.get(route, set()) | derived_forms(title, route, derived)
        if text in acc:
            continue
        # ContestArchive task rows (contests/<x>/#<archive>-<year>-<n>) are row ids, not headings: the text names the task
        if anchor and route.startswith("contests/") and not heads.get(anchor) and re.fullmatch(r"[a-z0-9-]+-\d{4}(-[a-z0-9]+)+", anchor):
            continue
        # a link whose text is the site address itself, shown on purpose
        if re.fullmatch(r"(https?://)?[\w.-]+\.[a-z]{2,}(/[\w./-]*)?", text):
            continue
        near = next((t for t in sorted(acc) if norm(t) == norm(text)), None)
        if anchor:
            heading = heads.get(anchor)
            okset = {norm(title)} | ({norm(heading), norm(f"{title}: {heading}")} if heading else set())
            if norm(text) in okset:
                continue
            what = f"heading {heading!r}" if heading else f"anchor #{anchor} (no such heading found)"
            out.append(finding(rel, line, "anchor", f"link text {text!r} → {tgt.relative_to(DOCS).as_posix()} {what}, title {title!r}",
                               SEVERITY["anchor"], ""))
            continue
        kind, want = ("case", near) if near else (classify(text, title), title)
        if kind is None:
            continue
        out.append(finding(rel, line, kind, f"link text {text!r} is not the title of {tgt.relative_to(DOCS).as_posix()}",
                           SEVERITY[kind], want))
        edits.append((m.start(1), m.end(1), want, kind))
    return out, edits, raw


def apply_edits(raw: str, edits, kinds: set[str]) -> tuple[str, int]:
    n = 0
    # the scan view keeps offsets of raw, so edits apply to raw directly (from the end)
    for a, b, title, kind in sorted(edits, reverse=True):
        if kind in kinds:
            raw = raw[:a] + title + raw[b:]
            n += 1
    return raw, n


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    ap.add_argument("paths", nargs="*", help="files or folders (default: every page)")
    ap.add_argument("--stdout", action="store_true", help="print findings instead of writing --out")
    ap.add_argument("--out", default=str(DEFAULT_OUT))
    ap.add_argument("--fix", action="store_true", help="rewrite the link text to the target title")
    ap.add_argument("--fix-kinds", default="case", help="kinds --fix rewrites (comma list; default: case)")
    a = ap.parse_args()
    aliases = load_aliases()
    files: list[Path] = []
    for p in a.paths or [str(DOCS)]:
        pp = Path(p).resolve()
        files += sorted(pp.rglob("*.mdx")) if pp.is_dir() else [pp]
    findings, fixed = [], 0
    kinds = {k.strip() for k in a.fix_kinds.split(",") if k.strip()} - {"anchor"}
    for f in files:
        fs, edits, raw = check_page(f, aliases)
        findings += fs
        if a.fix and edits:
            new, n = apply_edits(raw, edits, kinds)
            if n:
                f.write_text(new, encoding="utf-8")
                fixed += n
    findings.sort(key=lambda x: (x["file"], x["line"], x["check"]))
    if a.stdout:
        for x in findings:
            print(json.dumps(x, ensure_ascii=False))
    else:
        Path(a.out).parent.mkdir(parents=True, exist_ok=True)
        Path(a.out).write_text("".join(json.dumps(x, ensure_ascii=False) + "\n" for x in findings))
    c = Counter(x["check"] for x in findings)
    for k, v in sorted(c.items()):
        print(f"  {k}: {v}", file=sys.stderr)
    print(f"{len(findings)} findings in {len({x['file'] for x in findings})} files" + (f"; {fixed} link texts rewritten" if a.fix else ""),
          file=sys.stderr)
    return 0


if __name__ == "__main__":
    sys.exit(main())
