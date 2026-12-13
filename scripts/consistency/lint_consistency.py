#!/usr/bin/env python3
"""Consistency lint: wording, labels, notation, numbers, quotes, headings, terms, VI address, index conventions.

Rules live in scripts/consistency/rules.json (see its $comment). Each finding is one JSON line in
level4-reports/merged/findings/consistency.jsonl with the shared fields
{file, line, check: "consistency/<rule id>", severity: fix|review, message, suggestion}.

Usage:
    python3 scripts/consistency/lint_consistency.py                  # all pages, write findings, print counts per rule
    python3 scripts/consistency/lint_consistency.py PATH...          # only these MDX files / folders
    python3 scripts/consistency/lint_consistency.py --rules a,b      # only some rule ids
    python3 scripts/consistency/lint_consistency.py --sample 20      # also print up to 20 random hits per rule (seeded)
    python3 scripts/consistency/lint_consistency.py --out FILE       # findings file (default: the merged findings folder)
    python3 scripts/consistency/lint_consistency.py --no-choices     # skip rules marked "choice": true
    python3 scripts/consistency/lint_consistency.py --fix FILE...    # apply only severity "fix" rules to these files (in place)
    python3 scripts/consistency/lint_consistency.py --fix --dry-run FILE...   # show the diff, change nothing

The fix mode edits only prose, math or headings at the exact offsets the rule matched, after checking that the
source text at that offset is what the rule saw. Code, front matter and component props are never touched
(except by rules whose view is "raw", which only match whole heading lines).
Deterministic: files in sorted order, findings sorted by file, line, rule.
"""
from __future__ import annotations

import argparse
import difflib
import json
import random
import re
import sys
from collections import Counter, defaultdict
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import common  # noqa: E402

ROOT = common.ROOT
RULES = Path(__file__).resolve().parent / "rules.json"
DEFAULT_OUT = ROOT.parent / "level4-reports" / "merged" / "findings" / "consistency.jsonl"
SMALL = {"a", "an", "the", "and", "or", "nor", "but", "for", "of", "in", "on", "at", "to", "by", "vs", "vs.", "with", "as",
         "from", "into", "per", "via", "if", "than", "over", "onto", "up"}


# --------------------------------------------------------------------------------------------------------------
# contexts

def spans(rx: str, s: str, flags=re.S):
    return [(m.start(), m.end()) for m in re.finditer(rx, s, flags)]


def section_span(p, names: tuple[str, ...]):
    """(start, end) offsets of the H2 section whose title is one of names (prefix match)."""
    lines = p.raw.split("\n")
    pos, start, out = 0, None, []
    offs = []
    for ln in lines:
        offs.append(pos)
        pos += len(ln) + 1
    for lv, title, line in common.headings(p.raw):
        if lv != 2:
            continue
        if start is not None:
            out.append((start, offs[line - 1]))
            start = None
        if any(title == n or title.startswith(n + ":") for n in names):
            start = offs[line - 1]
    if start is not None:
        out.append((start, len(p.raw)))
    return out


def contexts(p):
    if hasattr(p, "_ctx"):
        return p._ctx
    ctx = {
        "teachernote": spans(r"<TeacherNote>.*?</TeacherNote>", p.nomath),
        "aside": spans(r"<Aside\b.*?</Aside>", p.nomath),
        "references": section_span(p, ("References And Next Steps", "Tài liệu tham khảo và bước tiếp theo")),
        "statement-summary": section_span(p, ("Statement Summary", "Tóm tắt đề")),
        "use-when": spans(r"(?m)^- \*\*(?:Use when|Dùng khi):\*\*.*$", p.raw),
    }
    ctx["non-teachernote"] = None  # handled as negation of teachernote
    ctx["non-table"] = None
    object.__setattr__(p, "_ctx", ctx)
    return ctx


def in_context(p, name: str | None, off: int) -> bool:
    if not name:
        return True
    ctx = contexts(p)
    if name == "non-teachernote":
        return not any(a <= off < b for a, b in ctx["teachernote"])
    if name == "non-heading-non-linktext":
        line = p.line_text(p.line_of(off))
        if line.startswith("#"):
            return False
        # inside [link text](...)?
        start = p.raw.rfind("\n", 0, off) + 1
        seg = p.raw[start:off]
        if seg.count("[") > seg.count("]"):
            return False
        return True
    if name == "non-table":
        return not p.line_text(p.line_of(off)).lstrip().startswith("|")
    return any(a <= off < b for a, b in ctx[name])


# --------------------------------------------------------------------------------------------------------------
# replacements

def make_replacement(rule: dict, m: re.Match) -> str | None:
    rep = rule.get("replace")
    if rep is None:
        return None
    s = m.group(0)
    if rep.startswith("MAP:"):
        pairs = [kv.split("=", 1) for kv in rep[4:].split(";") if kv]
        for k, v in pairs:
            s = s.replace(k, v)
        return s
    if rep == "GROUPS":
        return s.replace(",", " ")
    if rep == "BASE":
        out = re.sub(r"\bzero-", "0-", s)
        out = re.sub(r"\bone-", "1-", out)
        return out.replace("-indexed", "-based")
    if rep == "SEGTREE":
        return "segment trees" if s.endswith("s") else "segment tree"
    if rep == "NONWORD":
        return re.sub(r"^([Nn])on-?", lambda k: k.group(1) + ("on" if re.search(r"(zero|trivial)$", s) else "on-"), s)
    if rep == "CORNER":
        return ("E" if s[0] == "C" else "e") + "dge case" + ("s" if s.endswith("s") else "")
    try:
        return m.expand(rep)
    except (re.error, IndexError):
        return None


# --------------------------------------------------------------------------------------------------------------
# named checks: each yields (offset or None, line, message, suggestion, severity override, fix (a, b, new) or None)

def check_heading_case(p, rule):
    for lv, text, line in common.headings(p.raw):
        if lv not in (2, 3):
            continue
        t = re.sub(r"`[^`]*`|\$[^$]*\$|\[[^\]]*\]\([^)]*\)|\([^)]*\)", " ", text)
        words = [w for w in re.split(r"[\s/:,–—]+", t) if re.match(r"[A-Za-z]", w)]
        if len(words) < 3:
            continue
        rest = [w for w in words[1:] if w.lower() not in SMALL]
        lower = [w for w in rest if w[0].islower() and not re.search(r"[A-Z_\d]|\(|\.", w[1:]) and "-" not in w]
        if len(lower) < 2 or len(lower) < len(rest) / 2:
            continue
        sug = title_case(text)
        if sug != text:
            yield None, line, f"H{lv} is in sentence case; EN headings are Title Case", ("#" * lv) + " " + sug, None, None


def check_heading_math(p, rule):
    """$math$ in a heading: the anchor id and the table of contents repeat the KaTeX text three times
    (#distinct-substrings-in-on2on2on2, "O(n2)O(n^2)O(n2)"); write it in plain text / Unicode: O(n²), O(n log n), ⌈N / k⌉."""
    for lv, text, line in common.headings(p.raw):
        if re.search(r"(?<!\\)\$[^$]+\$", text):
            yield None, line, "math in a heading (anchor id and table of contents repeat it)", "plain text or Unicode, e.g. O(n²)", None, None


def title_case(text: str) -> str:
    parts = re.split(r"(`[^`]*`|\$[^$]*\$|\[[^\]]*\]\([^)]*\)|\s+)", text)
    out, first = [], True
    words_idx = [i for i, x in enumerate(parts) if x and not x.isspace() and not x.startswith(("`", "$", "["))]
    last = words_idx[-1] if words_idx else -1
    for i, x in enumerate(parts):
        if not x or x.isspace() or x.startswith(("`", "$", "[")):
            out.append(x)
            if x and not x.isspace():
                first = False
            continue
        lw = x.lower()
        if (len(x) == 1 and x.isalpha() and lw != "a") or re.search(r"[\[\](){}_=<>≤≥^|\\]|\d", x) or lw in CODEWORDS:
            out.append(x)
            first = False
            continue
        if not first and i != last and lw in SMALL and not out[-1].rstrip().endswith(":"):
            out.append(lw)
        else:
            out.append("-".join(seg[:1].upper() + seg[1:] if seg[:1].isalpha() and seg[:1].islower() else seg for seg in x.split("-")))
        first = False
    return "".join(out)


CODEWORDS = {"mod", "dp", "popcount", "tin", "tout", "lca", "gcd", "lcm", "xor", "min", "max", "log", "sqrt", "std::sort", "vs"}

SAFE_O = re.compile(r"O\(([A-Za-z0-9 +\-*/^()·_.,|{}]|\\(?:alpha|sigma|Sigma))+\)")
SUPER = {"²": "^2", "³": "^3", "⁴": "^4", "⁵": "^5", "⁶": "^6"}
GREEK = {"α": "\\alpha ", "σ": "\\sigma ", "Σ": "\\Sigma ", "Δ": "\\Delta ", "ε": "\\varepsilon "}


def bigo_to_math(code: str) -> str | None:
    """`O(n log n)` -> $O(n \\log n)$ when the content is simple; None otherwise."""
    inner = code
    for k, v in SUPER.items():
        inner = inner.replace(k, v)
    for k, v in GREEK.items():
        inner = inner.replace(k, v)
    inner = re.sub(r"sqrt\s*\(([A-Za-z0-9 +\-*/]+)\)", r"\\sqrt{\1}", inner)
    inner = re.sub(r"√\s*\(([A-Za-z0-9 +\-*/]+)\)|√\s*([A-Za-z0-9]+)", lambda m: "\\sqrt{" + (m.group(1) or m.group(2)) + "}", inner)
    probe = re.sub(r"\\(alpha|sigma|Sigma|Delta|varepsilon|sqrt)\b|\blog\b|\bmin\b|\bmax\b", "", inner)
    if not SAFE_O.fullmatch(re.sub(r"\\(alpha|sigma|Sigma|Delta|varepsilon|sqrt)\b", "", inner)):
        return None
    # multi-letter identifiers (other than log / min / max) such as depth or MAX are ambiguous in math
    if any(len(w) > 2 for w in re.findall(r"[A-Za-z]{2,}", probe)):
        return None
    inner = re.sub(r"\blog\b\s*", r"\\log ", inner)
    inner = re.sub(r"\b(min|max)\b", r"\\\1", inner)
    inner = re.sub(r"\s*[·*]\s*", r" \\cdot ", inner)
    inner = re.sub(r"\^(\d{2,}|[A-Za-z]{2,})", r"^{\1}", inner)
    inner = re.sub(r"\\log  +", r"\\log ", inner)
    inner = re.sub(r"\\log \^", r"\\log^", inner)
    inner = re.sub(r" +\)", ")", inner)
    return f"${inner.strip()}$"


def check_bigo_code(p, rule):
    raw = common.strip_imports_exports(common.strip_code(common.strip_front_matter(p.raw)))
    for m in re.finditer(r"(?<!`)`([^`\n]+)`(?!`)", raw):
        c = m.group(1)
        if not re.fullmatch(r"\s*O\(.*\)\s*", c) or p.in_jsx(m.start()) or p.raw[m.start():m.end()] != m.group(0):
            continue
        new = bigo_to_math(c.strip()) if "|" not in c else None  # a pipe inside a table cell or \| would change meaning in math
        line = p.line_of(m.start())
        if new:
            yield m.start(), line, f"big-O in inline code `{c}`", new, None, (m.start(), m.end(), new)
        else:
            yield m.start(), line, f"big-O in inline code `{c}` (no safe automatic conversion)", "$O(...)$", "review", None


def check_mixed_name_macro(p, rule):
    seen = defaultdict(lambda: defaultdict(list))
    for off, body, disp in p.math:
        for m in re.finditer(r"\\(operatorname\*?|mathrm|text|mathit|texttt)\{([A-Za-z]{2,15})\}", body):
            seen[m.group(2)][m.group(1).rstrip("*")].append(off)
    for name, by in sorted(seen.items()):
        if len(by) > 1:
            macros = sorted(by, key=lambda k: -len(by[k]))
            minority = macros[1:]
            off = min(o for k in minority for o in by[k])
            yield off, p.line_of(off), f"'{name}' is set with " + ", ".join(f"\\{k} ({len(by[k])}x)" for k in macros) + " on this page", \
                f"\\{macros[0]}{{{name}}} everywhere", None, None


def check_bare_url(p, rule):
    raw = common.strip_inline_code(common.strip_imports_exports(common.strip_code(common.strip_front_matter(p.raw))))
    for m in re.finditer(r"(?<![(\[<\"'=/])https?://[^\s)\]>'\"]+", raw):
        if p.in_jsx(m.start()):
            continue
        line = p.line_text(p.line_of(m.start()))
        if re.search(r"\]\(\s*$", raw[max(0, m.start() - 3):m.start()]) or "url:" in line or "href=" in line:
            continue
        # [https://x](https://x) metadata links have the URL as text inside []: skip ([ before)
        if raw[max(0, m.start() - 1):m.start()] == "[":
            continue
        yield m.start(), p.line_of(m.start()), "bare URL in text", "[descriptive text](" + m.group(0) + ")", None, None


def check_fence_lang(p, rule):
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
        tag = m.group(2)
        if tag not in ("cpp", "text", "bash", "md", "mdx", "yaml", "json", "python", "ts", "js", "sh", "diff"):
            yield None, i, f"code fence tag '{tag or '(none)'}'", "```cpp (C++) / ```text (input, output) / ```bash (commands)", None, None


PLAIN_PROPS = ("note", "caption", "label", "title")


def check_plain_prop_markdown(p, rule):
    for a, b in p.jsx:
        seg = p.raw[a:b]
        for q in re.finditer(r"\b(\w+)\s*[:=]\s*(['\"])((?:(?!\2).)*)\2", seg):
            key, val = q.group(1), q.group(3)
            if key not in PLAIN_PROPS:
                continue
            bad = re.search(r"`[^`]+`|\*\*[^*]+\*\*|\[[^\]]+\]\([^)]+\)|\$[^$\s][^$]*\$", val)
            if bad:
                off = a + q.start()
                yield off, p.line_of(off), f"'{bad.group(0)[:40]}' in the plain-text prop {key}= is shown literally", \
                    "plain text (no Markdown) in this prop", None, None


def check_page_template_convention(p, rule):
    fm = common.front_matter(p.raw)
    if not re.search(r"^pageType:", fm, re.M):
        return
    lines = p.raw.split("\n")
    idx = next((i for i, l in enumerate(lines) if l.startswith("- **Template:**")), None)
    if idx is None:
        return
    block = [lines[idx]]
    for l in lines[idx + 1:]:
        if l.startswith("- ") or l.startswith("#") or not l.strip():
            break
        block.append(l)
    text = "\n".join(block)
    if re.search(r"\*\*Convention\b", text):
        return
    if re.search(r"(0-based|1-based|\b[01]\s?\.\.|\[1, ?n\]|\[0, ?n|a\[1|a\[0|\[l, ?r[\])]|half-open|inclusive|bit 0|vertices|nodes 1|dp\[0|items? 1|judge's protocol|no arrays?\b|no array indices|residues|values are|indexed by)", text, re.I):
        return
    if re.match(r"- \*\*Template:\*\* (none|no template)", text, re.I):
        return
    yield None, idx + 1, "the At A Glance Template line does not state the index base / range type", \
        "add a nested '  - **Convention:** ...' bullet (or say 'no arrays')", None, None


def check_borrowed_convention(p, rule):
    for m in re.finditer(r"(?im)^\s*- \*\*(?:Template|Convention|Quy ước):\*\*.*?(same convention as|cùng quy ước (?:với|như)|giống quy ước (?:của|ở))", p.raw):
        off = m.start(1)
        yield off, p.line_of(off), "the convention is borrowed from another page", "state the convention on this page", None, None


def check_vi_convention_twin(p, rule):
    if p.lang != "vi":
        return
    en = ROOT / p.rel.replace("web/src/content/docs/vi/", "web/src/content/docs/", 1)
    if not en.exists():
        return
    en_has = bool(re.search(r"(?m)^\s+- \*\*Convention[^*\n]*:\*\*", en.read_text(encoding="utf-8")))
    vi_has = bool(re.search(r"(?m)^\s+- \*\*Quy ước[^*\n]*:\*\*", p.raw))
    if en_has != vi_has:
        yield None, 0, ("EN has a nested **Convention:** bullet, VI has no **Quy ước:**" if en_has else
                        "VI has **Quy ước:**, EN has no nested **Convention:** bullet"), "**Quy ước:** mirrors **Convention:**", None, None


ASSUMES = re.compile(r"^\s*//\s*Assumes\b", re.M)


def check_listed_template_assumes(p, rule):
    fm = common.front_matter(p.raw)
    for t in re.findall(r"^\s+-\s+(templates/\S+\.cpp)\s*$", fm, re.M):
        f = ROOT / t
        if not f.exists():
            yield None, 0, f"front matter lists {t}, which does not exist", "", None, None
            continue
        head = "\n".join(f.read_text(encoding="utf-8", errors="replace").split("\n")[:30])
        if not ASSUMES.search(head):
            yield None, 0, f"{t} has no `// Assumes:` header line", "// Assumes: <index base>, <range type>", None, None


CHECKS = {
    "heading_case": check_heading_case,
    "heading_math": check_heading_math,
    "bigo_code": check_bigo_code,
    "mixed_name_macro": check_mixed_name_macro,
    "bare_url": check_bare_url,
    "fence_lang": check_fence_lang,
    "plain_prop_markdown": check_plain_prop_markdown,
    "page_template_convention": check_page_template_convention,
    "borrowed_convention": check_borrowed_convention,
    "vi_convention_twin": check_vi_convention_twin,
    "listed_template_assumes": check_listed_template_assumes,
}


def template_findings(rule):
    for f in sorted((ROOT / "templates").rglob("*.cpp")):
        if re.search(r"\.(test|gen|brute|check)\.cpp$", f.name):
            continue
        head = "\n".join(f.read_text(encoding="utf-8", errors="replace").split("\n")[:30])
        if not ASSUMES.search(head):
            yield {"file": f.relative_to(ROOT).as_posix(), "line": 1, "check": f"consistency/{rule['id']}", "severity": rule["severity"],
                   "message": "template header has no `// Assumes:` line (index base and range type)", "suggestion": "// Assumes: ..."}


# --------------------------------------------------------------------------------------------------------------

def applies(rule, p) -> bool:
    sc = rule["scope"]
    if sc["lang"] != "both" and sc["lang"] != p.lang:
        return False
    return "*" in sc["types"] or p.ptype in sc["types"]


def math_view_matches(p, rx):
    """(absolute offset, match) for matches inside math bodies outside \\text{}."""
    for off, body, disp in p.math:
        start = off + (2 if disp else 1)
        masked = mask_text_groups(body)
        for m in rx.finditer(masked):
            yield start, m


def mask_text_groups(math: str) -> str:
    out, i = [], 0
    pat = re.compile(r"\\(text|textrm|textbf|textit|mbox|texttt|textsf|textnormal|operatorname\*?|mathrm|mathit)\s*\{")
    while i < len(math):
        m = pat.match(math, i)
        if m and m.group(1).startswith("text") or (m and m.group(1) == "mbox"):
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


def lint_page(p, rules):
    """Yield (rule, finding dict, fix tuple or None)."""
    for rule in rules:
        if not applies(rule, p) or "template" in rule["scope"]["types"]:
            continue
        if "check" in rule:
            for off, line, msg, sug, sev, fix in CHECKS[rule["check"]](p, rule):
                yield rule, {"file": p.rel, "line": line, "check": f"consistency/{rule['id']}", "severity": sev or rule["severity"],
                             "message": msg, "suggestion": sug}, (fix if (sev or rule["severity"]) == "fix" else None)
            continue
        flags = re.I if "i" in rule.get("flags", "") else 0
        rx = re.compile(rule["pattern"], flags)
        ex = re.compile(rule["exclude"]) if rule.get("exclude") else None
        view = rule["view"]
        if view == "math":
            matches = list(math_view_matches(p, rx))
            src = None
        else:
            src = {"text": p.text, "text_expr": p.text_expr, "raw": raw_view(p)}[view]
            matches = [(0, m) for m in rx.finditer(src)]
        for base, m in matches:
            a, b = base + m.start(), base + m.end()
            if not in_context(p, rule.get("context"), a):
                continue
            line = p.line_of(a)
            if ex:
                ctx = p.raw[max(0, a - 15):b + 15]
                if any(e.start() <= (a - max(0, a - 15)) < e.end() or e.start() < (b - max(0, a - 15)) <= e.end() for e in ex.finditer(ctx)):
                    continue
            new = make_replacement(rule, m)
            fix = None
            if rule["severity"] == "fix" and new is not None and p.raw[a:b] == m.group(0):
                fix = (a, b, new)
            yield rule, {"file": p.rel, "line": line, "check": f"consistency/{rule['id']}", "severity": rule["severity"],
                         "message": f"{rule['description']}: '{m.group(0).strip()[:60]}'",
                         "suggestion": new if new is not None else rule["preferred"]}, fix


def raw_view(p):
    if not hasattr(p, "_rawview"):
        object.__setattr__(p, "_rawview", common.strip_code(common.strip_front_matter(p.raw)))
    return p._rawview


def load_rules(ids=None, no_choices=False):
    rules = json.loads(RULES.read_text(encoding="utf-8"))["rules"]
    if ids:
        want = set(ids)
        unknown = want - {r["id"] for r in rules}
        if unknown:
            sys.exit(f"unknown rule ids: {', '.join(sorted(unknown))}")
        rules = [r for r in rules if r["id"] in want]
    if no_choices:
        rules = [r for r in rules if not r.get("choice")]
    return rules


def apply_fixes(raw: str, fixes) -> str:
    fixes = sorted(set(fixes), key=lambda f: (f[0], f[1]))
    out, pos = [], 0
    for a, b, new in fixes:
        if a < pos:  # overlapping: keep the first
            continue
        out.append(raw[pos:a])
        out.append(new)
        pos = b
    out.append(raw[pos:])
    return "".join(out)


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__.split("\n\n")[0], formatter_class=argparse.RawDescriptionHelpFormatter, epilog=__doc__)
    ap.add_argument("paths", nargs="*", help="MDX files or folders (default: every page)")
    ap.add_argument("--rules", help="comma-separated rule ids")
    ap.add_argument("--out", default=str(DEFAULT_OUT), help="findings JSONL (default: %(default)s)")
    ap.add_argument("--sample", type=int, default=0, help="print up to N random hits per rule (seed 7)")
    ap.add_argument("--no-choices", action="store_true", help="skip rules marked choice")
    ap.add_argument("--fix", action="store_true", help="apply severity-fix rules to the given files (requires paths)")
    ap.add_argument("--dry-run", action="store_true", help="with --fix: print the diff only")
    args = ap.parse_args()
    rules = load_rules(args.rules.split(",") if args.rules else None, args.no_choices)

    if args.fix:
        if not args.paths:
            sys.exit("--fix needs explicit files")
        fix_rules = [r for r in rules if r["severity"] == "fix"]
        total = 0
        for p in common.iter_pages(args.paths):
            fixes = [fx for _, _, fx in lint_page(p, fix_rules) if fx]
            if not fixes:
                continue
            new = apply_fixes(p.raw, fixes)
            total += len(fixes)
            if args.dry_run:
                sys.stdout.writelines(difflib.unified_diff(p.raw.splitlines(True), new.splitlines(True), p.rel, p.rel + " (fixed)"))
            else:
                p.path.write_text(new, encoding="utf-8")
                print(f"{p.rel}: {len(fixes)} fix(es)")
        print(f"{'would apply' if args.dry_run else 'applied'} {total} fix(es)")
        return 0

    findings = []
    for p in common.iter_pages(args.paths or None):
        for rule, f, _ in lint_page(p, rules):
            findings.append(f)
    if not args.paths:
        for rule in rules:
            if "template" in rule["scope"]["types"]:
                findings.extend(template_findings(rule))
    findings.sort(key=lambda f: (f["file"], f["line"], f["check"], f["message"]))
    out = Path(args.out)
    out.parent.mkdir(parents=True, exist_ok=True)
    with out.open("w", encoding="utf-8") as fh:
        for f in findings:
            fh.write(json.dumps(f, ensure_ascii=False) + "\n")
    by = Counter((f["check"], f["severity"]) for f in findings)
    pages = defaultdict(set)
    for f in findings:
        pages[f["check"]].add(f["file"])
    print(f"{len(findings)} findings -> {out}")
    print(f"{'rule':52s} {'sev':6s} {'hits':>6s} {'files':>6s}")
    for r in rules:
        cid = f"consistency/{r['id']}"
        for sev in ("fix", "review"):
            if by.get((cid, sev)):
                print(f"{r['id']:52s} {sev:6s} {by[(cid, sev)]:6d} {len(pages[cid]):6d}{'  (choice)' if r.get('choice') else ''}")
    if args.sample:
        rnd = random.Random(7)
        groups = defaultdict(list)
        for f in findings:
            groups[f["check"]].append(f)
        for cid in sorted(groups):
            hits = groups[cid]
            print(f"\n== {cid} ({len(hits)})")
            for f in rnd.sample(hits, min(args.sample, len(hits))):
                src = ROOT / f["file"]
                line = src.read_text(encoding="utf-8").split("\n")[f["line"] - 1].strip() if f["line"] else ""
                print(f"  {f['file']}:{f['line']}  {f['message'][:90]}  ->  {f['suggestion'][:60]}\n      | {line[:170]}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
