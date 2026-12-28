#!/usr/bin/env python3
"""A5: check that the prose of a page agrees with the code files it shows.

Rules (EN and VI pages under web/src/content/docs/):

  path        every <CodeFromFile path=...> / <SolutionCode path=...> file exists (templates/, solutions/, scripts/)
  mark        every line of its mark="..." ranges is inside the file
  line-range  a "line N" / "lines X–Y" ("dòng" in VI) reference that follows a shown file in the same H2 section
              points inside that file
  line-mark   (off by default, --rules line-mark) a bold label "**Lines X–Y:**" right after a block with a mark
              lies inside the marked lines; authors often explain unmarked lines on purpose, so it is noisy
  line-content
              a bold label whose head names a function the file defines ("**Lines 47–55, `f`:**") overlaps the
              lines of that function (a label for part of its body is fine; one outside it has stale numbers)
  ident       a backticked call `name(...)` on a page that shows or links template / solution files names a
              function that exists in one of those files (C++ keywords, std functions, math such as O(n) skipped)
  glance-template
              the At A Glance "**Template:**" item names functions that exist in the linked template

Complexity claims are not checked (agents do them).

Findings: one JSON object per line in findings/code_text.jsonl of the reports folder (common.REPORTS).

Usage:
    python3 scripts/consistency/check_code_text.py                 # all pages, default output
    python3 scripts/consistency/check_code_text.py --only topics/data-structures/segment-tree.mdx
    python3 scripts/consistency/check_code_text.py --rules ident --stdout
    python3 scripts/consistency/check_code_text.py --summary
    python3 scripts/consistency/check_code_text.py --no-vi         # English pages only
"""
from __future__ import annotations

import argparse
import json
import re
import sys
from collections import Counter
from functools import lru_cache
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from common import FINDINGS  # noqa: E402

ROOT = Path(__file__).resolve().parents[2]
DOCS = ROOT / "web" / "src" / "content" / "docs"
DEFAULT_OUT = FINDINGS / "code_text.jsonl"
CHECK = "code_text"
RULES = ["path", "mark", "line-range", "line-mark", "line-content", "ident", "glance-template"]
DEFAULT_RULES = [r for r in RULES if r != "line-mark"]  # line-mark: authors often explain unmarked lines on purpose

FM_RE = re.compile(r"\A---\r?\n.*?\r?\n---\r?\n", re.S)
FENCE_RE = re.compile(r"^([ \t]*)(`{3,}|~{3,})([^\n]*)\n(.*?)^[ \t]*\2[ \t]*$", re.S | re.M)
CODE_TAG_RE = re.compile(r"<(CodeFromFile|SolutionCode)\b([^>]*?)/?>", re.S)
GITHUB_RE = re.compile(r"github\.com/mtuann/competitive-programming-cpp/blob/[^/\s)]+/((?:templates|solutions)/[^\s)#'\"]+\.cpp)")
LINE_REF_RE = re.compile(
    r"(\*\*)?\b(?P<word>[Ll]ines?|[Dd]òng)\s+(?P<nums>\d+(?:\s*[–-]\s*\d+)?(?:\s*(?:,|and|và|or|hoặc)\s*\d+(?:\s*[–-]\s*\d+)?)*)"
    r"(?![\d.,]\d)(?P<after>[^\n]{0,3})")

CPP_WORDS = set("""
if for while switch return sizeof alignof decltype static_cast const_cast reinterpret_cast dynamic_cast catch
int long double float char bool void auto unsigned signed short size_t main operator new delete template typename
sort stable_sort max min abs swap lower_bound upper_bound equal_range binary_search unique reverse fill fill_n iota
accumulate partial_sum gcd lcm __gcd __lg __builtin_popcount __builtin_popcountll __builtin_clz __builtin_clzll
__builtin_ctz __builtin_ctzll __builtin_ffs __builtin_parity popcount countl_zero countr_zero bit_width bit_ceil
bit_floor push_back emplace_back pop_back push pop top front back insert erase find count size empty clear begin end
rbegin rend resize assign reserve at emplace first second make_pair make_tuple tie get printf scanf puts getchar
putchar cin cout cerr endl tie sync_with_stdio fread fwrite fopen freopen fclose exit assert memset memcpy strlen
sqrt sqrtl cbrt pow powl exp log log2 log10 floor ceil round llround lround fabs fmod atan2 sin cos tan acos asin atan
hypot hypotl rand srand mt19937 mt19937_64 uniform_int_distribution chrono steady_clock now time_since_epoch random_device
shuffle next_permutation prev_permutation nth_element partial_sort max_element min_element minmax_element count_if
find_if all_of any_of none_of transform copy move forward to_string stoi stoll stol stod substr compare append
length c_str getline set map unordered_map multiset vector array deque queue priority_queue stack bitset pair tuple
string string_view complex numeric_limits function lambda greater less hash bitset_count reset flip test any none
order_of_key find_by_order tree gp_hash_table cc_hash_table rope __int128 numeric_limits epsilon infinity
O Theta Omega o poly polylog f g h dp E Pr P T F
max_load_factor load_factor bucket_size bucket_count rehash starts_with ends_with make_heap push_heap pop_heap
sort_heap is_heap shrink_to_fit has_single_bit _Find_first _Find_next set_int_max_str_digits emplace_hint
lower_bound upper_bound try_emplace insert_or_assign contains extract merge splice mod prod
""".split())


def blank(s: str) -> str:
    return re.sub(r"[^\n]", " ", s)


@lru_cache(maxsize=None)
def file_lines(path: str) -> list[str] | None:
    p = ROOT / path
    if not p.is_file():
        return None
    return p.read_text(encoding="utf-8", errors="replace").rstrip("\n").split("\n")


@lru_cache(maxsize=None)
def file_idents(path: str) -> frozenset[str]:
    lines = file_lines(path) or []
    return frozenset(re.findall(r"[A-Za-z_]\w*", "\n".join(lines)))


DEF_RE = re.compile(r"^\s*(?:template\s*<[^>]*>\s*)?(?:(?:static|inline|constexpr|virtual|explicit|friend)\s+)*"
                    r"(?:[\w:<>,*&]+\s+)+[*&]?(?P<name>[A-Za-z_]\w*)\s*\([^;]*$")
TYPE_RE = re.compile(r"^\s*(?:template\s*<[^>]*>\s*)?(?:struct|class)\s+(?P<name>[A-Za-z_]\w*)")


@lru_cache(maxsize=None)
def file_defs(path: str) -> frozenset[str]:
    """Names of functions, structs and classes defined in the file (a definition line, not a call)."""
    names = set()
    for line in file_lines(path) or []:
        code = re.sub(r"//.*", "", line)
        for rx in (DEF_RE, TYPE_RE):
            m = rx.match(code)
            if m and m.group("name") not in CPP_WORDS and m.group("name") not in ("return", "else", "new"):
                names.add(m.group("name"))
    return frozenset(names)


@lru_cache(maxsize=None)
def repo_idents() -> frozenset[str]:
    """Every identifier in templates/**, solutions/** (.cpp, .h)."""
    names = set()
    for top in ("templates", "solutions"):
        for f in (ROOT / top).rglob("*"):
            if f.suffix in (".cpp", ".h", ".hpp") and f.is_file():
                names.update(re.findall(r"[A-Za-z_]\w*", f.read_text(encoding="utf-8", errors="replace")))
    return frozenset(names)


@lru_cache(maxsize=None)
def repo_files_named(base: str) -> tuple[str, ...]:
    return tuple(sorted(f.relative_to(ROOT).as_posix() for top in ("templates", "solutions") for f in (ROOT / top).rglob(base)))


def parse_ranges(s: str) -> list[tuple[int, int]]:
    out = []
    for part in re.split(r"\s*(?:,|and|và|or|hoặc)\s*", s.strip()):
        m = re.fullmatch(r"(\d+)(?:\s*[–-]\s*(\d+))?", part.strip())
        if m:
            a = int(m.group(1))
            b = int(m.group(2) or a)
            out.append((min(a, b), max(a, b)))
    return out


def ranges_set(rs) -> set[int]:
    return {i for a, b in rs for i in range(a, b + 1)}


class Page:
    def __init__(self, path: Path):
        self.path = path
        self.rel = path.relative_to(ROOT).as_posix()
        self.vi = path.relative_to(DOCS).parts[0] == "vi"
        raw = path.read_text(encoding="utf-8").replace("\r\n", "\n")
        self.raw = raw
        fm = FM_RE.match(raw)
        self.front = fm.group(0) if fm else ""
        text = FM_RE.sub(lambda m: blank(m.group(0)), raw, count=1)
        text = re.sub(r"\{/\*.*?\*/\}", lambda m: blank(m.group(0)), text, flags=re.S)
        self.fence_spans = [(m.start(), m.end()) for m in FENCE_RE.finditer(text)]
        self.text = FENCE_RE.sub(lambda m: blank(m.group(0)), text)
        self.line_starts = [0] + [i + 1 for i, c in enumerate(raw) if c == "\n"]
        self.h2 = [m.start() for m in re.finditer(r"^##[ \t]", self.text, re.M)]
        self.blocks = []  # (offset, end, tag, path, mark)
        for m in CODE_TAG_RE.finditer(self.text):
            attrs = m.group(2)
            pm = re.search(r"\bpath\s*=\s*(?:\"([^\"]*)\"|'([^']*)'|\{\s*['\"]([^'\"]*)['\"]\s*\})", attrs)
            mm = re.search(r"\bmark\s*=\s*(?:\"([^\"]*)\"|'([^']*)')", attrs)
            path_ = next((g for g in (pm.groups() if pm else ()) if g), None)
            mark = next((g for g in (mm.groups() if mm else ()) if g is not None), None)
            self.blocks.append((m.start(), m.end(), m.group(1), path_, mark))
        self.linked = set(GITHUB_RE.findall(raw))
        self.front_templates = set(re.findall(r"^\s*-\s*((?:templates|solutions)/\S+\.cpp)\s*$", self.front, re.M))

    def line(self, off: int) -> int:
        lo, hi = 0, len(self.line_starts) - 1
        while lo < hi:
            mid = (lo + hi + 1) // 2
            if self.line_starts[mid] <= off:
                lo = mid
            else:
                hi = mid - 1
        return lo + 1

    def section(self, off: int) -> int:
        return sum(1 for h in self.h2 if h <= off)

    def files(self) -> set[str]:
        shown = {b[3] for b in self.blocks if b[3]}
        return {f for f in shown | self.linked | self.front_templates if file_lines(f) is not None}


def call_names(span: str) -> list[str]:
    """Function names called in an inline-code span: `count_le(x)` -> count_le; `sa.step()` -> step;
    `Annealer sa(t0, t1)` -> Annealer (a declaration names the type)."""
    names = []
    for m in re.finditer(r"(?:(?P<type>[A-Za-z_][A-Za-z0-9_:<>]*)\s+)?(?P<pre>[.>:]{0,2})(?<!\w)(?P<name>[A-Za-z_][A-Za-z0-9_]*)\s*\(", span):
        name, pre, typ = m.group("name"), m.group("pre"), m.group("type")
        if typ and not pre and typ not in CPP_WORDS and re.fullmatch(r"[A-Z]\w*", typ) and m.start() == 0:
            names.append(typ.split("<")[0])
            continue
        names.append(name)
    return names


def check_page(p: Page, rules: set[str]):
    out = []

    def add(rule, off, msg, sev="review", sugg=""):
        out.append({"file": p.rel, "line": p.line(off) if off is not None else 0, "check": f"{CHECK}/{rule}",
                    "severity": sev, "message": msg, "suggestion": sugg})

    # path / mark
    for off, end, tag, path, mark in p.blocks:
        if not path:
            continue
        lines = file_lines(path)
        if lines is None:
            if "path" in rules:
                add("path", off, f"{tag} path does not exist: {path}", sev="review")
            continue
        if mark and "mark" in rules:
            rs = parse_ranges(mark.replace(",", " , "))
            bad = [f"{a}-{b}" if a != b else str(a) for a, b in rs if b > len(lines) or a < 1]
            if bad:
                add("mark", off, f"{tag} {path}: mark {', '.join(bad)} outside the file ({len(lines)} lines)")

    # line references
    if rules & {"line-range", "line-mark", "line-content"}:
        code_marks = sorted([(b[0], b[1], b[3], b[4]) for b in p.blocks] + [(a, e, None, None) for a, e in p.fence_spans])
        for m in LINE_REF_RE.finditer(p.text):
            o = m.start()
            prev = [c for c in code_marks if c[1] <= o]
            nxt = [c for c in code_marks if c[0] > o]
            ref_line = p.line(o)
            ctx = p.raw[p.line_starts[ref_line - 1]: p.raw.find("\n", o) if p.raw.find("\n", o) != -1 else len(p.raw)]
            ctx_ids = [w for sp in re.findall(r"`([^`]+)`", ctx) for w in re.findall(r"[A-Za-z_]\w*", sp)
                       if len(w) >= 3 and w not in CPP_WORDS]
            # "lines 44–65 of [lis.cpp](#the-template)": the file is named right after the numbers
            named = re.match(r"\s*(?:of|in|của|trong)\s+(?:the\s+)?\[?`?([\w.-]+\.cpp)", p.raw[m.end("nums"):m.end("nums") + 80])
            named_f = [f for f in p.files() if named and Path(f).name == named.group(1)]
            if named_f:
                c_off, c_end, path, mark = o, -10 ** 9, named_f[0], None
            elif nxt and nxt[0][2] and p.line(nxt[0][0]) - ref_line <= 3 and re.search(r":\s*$", ctx):
                c_off, c_end, path, mark = nxt[0]  # "The solution's lines 52–64 are ...:" then the block
            elif prev and prev[-1][2] and p.section(prev[-1][0]) == p.section(o):
                c_off, c_end, path, mark = prev[-1]
            else:
                continue  # after a fenced snippet, or no shown file in this section
            if ctx_ids and not any(w in file_idents(path) for w in ctx_ids):
                # the sentence names functions of another file of the page (the template, not the solution)
                alt = [f for f in sorted(p.files()) if any(w in file_idents(f) for w in ctx_ids)]
                if len(alt) == 1:
                    path, mark, c_end = alt[0], None, -10 ** 9
                elif alt:
                    continue
            lines = file_lines(path)
            if lines is None:
                continue
            ctx_line = p.raw[p.line_starts[p.line(o) - 1]: p.raw.find("\n", o) if p.raw.find("\n", o) != -1 else len(p.raw)]
            # "line 3 of the input / sample / test", "the first line": not code
            if re.search(r"(input|output|sample|test|stdin|mẫu|dữ liệu vào|đầu vào|kết quả ra)\b", p.raw[o:o + 60], re.I) and \
                    not re.search(r"\b(of the template|của template|of the code|trong code)\b", p.raw[o:o + 60]):
                continue
            rs = parse_ranges(m.group("nums"))
            if not rs:
                continue
            nums_txt = m.group("nums")
            hi = max(b for _, b in rs)
            if hi > len(lines):
                if "line-range" in rules:
                    add("line-range", o, f"'{m.group('word')} {nums_txt}' after {path} ({len(lines)} lines): past the end of the file")
                continue
            bold = bool(m.group(1)) and ctx_line.lstrip().lstrip("-*0123456789. ").startswith(m.group("word")) or \
                bool(re.match(r"\s*[-*]?\s*\*\*" + re.escape(m.group("word")), ctx_line))
            if not bold:
                continue
            # only labels close to the block (the explanation list right after it)
            if c_end < 0 or p.line(o) - p.line(c_end) > 25:
                continue
            if mark and "line-mark" in rules:
                ms = ranges_set(parse_ranges(mark.replace(",", " , ")))
                outside = sorted(ranges_set(rs) - ms)
                if outside and len(outside) == len(ranges_set(rs)):
                    add("line-mark", o, f"label '{m.group('word')} {nums_txt}' for {path}: not in the marked lines ({mark})")
            if "line-content" in rules:
                rest = ctx_line[ctx_line.find(m.group("nums")) + len(m.group("nums")):]
                # only a label whose head names a defined function: "**Lines 47–55, `f`:**", "**Lines 34–40:** `f`.",
                # "**Lines 49–61 (`f`):**"; the label is then about f and should cover its definition
                head = re.match(r"\s*(?:\*\*)?\s*[,(:]?\s*(?:\*\*)?\s*[,(:]?\s*`([A-Za-z_]\w*)(?:\(\))?`", rest)
                if not head or head.group(1) not in file_defs(path):
                    continue
                f = head.group(1)
                lo_, hi_ = min(a for a, _ in rs), hi
                defs = [i + 1 for i, l in enumerate(lines) if (DEF_RE.match(re.sub(r"//.*", "", l)) or TYPE_RE.match(l))
                        and re.search(r"\b" + re.escape(f) + r"\s*[({]|\b(?:struct|class)\s+" + re.escape(f) + r"\b", l)]
                if not defs or any(lo_ - 1 <= d <= hi_ + 1 for d in defs):
                    continue
                d = defs[0]
                depth, end_ = 0, d
                for i in range(d - 1, len(lines)):
                    code = re.sub(r"//.*", "", lines[i])
                    depth += code.count("{") - code.count("}")
                    if depth <= 0 and "{" in "".join(lines[d - 1:i + 1]):
                        end_ = i + 1
                        break
                inside = d <= lo_ and hi_ <= end_
                if inside:
                    continue  # a label for part of the body ("the loop", "the base case") is normal
                add("line-content", o, f"label '{m.group('word')} {nums_txt}' is about `{f}`, which is defined at lines {d}–{end_}"
                    + (" (the label covers only part of its body: check the numbers)" if inside else " (the label is outside it: stale numbers?)"),
                    sugg=f"{d}–{end_}")

    files = p.files()
    if not files:
        return out
    idents = set().union(*(file_idents(f) for f in files))
    # code shown inline in fenced blocks of the page also defines names (a snippet's helper)
    fence_text = "\n".join(p.raw[a:e] for a, e in p.fence_spans)
    idents |= set(re.findall(r"[A-Za-z_]\w*", fence_text))

    if "ident" in rules:
        seen = set()
        for m in re.finditer(r"(?<!`)`([^`\n]+)`(?!`)", p.text):
            span = m.group(1)
            if not re.search(r"[A-Za-z_]\w*\s*\(", span):
                continue
            if re.match(r"\s*(O|Θ|Ω|o)\s*\(", span) or "$" in span:
                continue
            for name in call_names(span):
                if name in CPP_WORDS or name in idents or len(name) <= 1 or name in seen:
                    continue
                if re.search(r"_[A-Za-z0-9]$|^[a-z]_|^[A-Z]_", name) or len(name) <= 2:
                    continue  # math-like names: v_p, max_T
                ln = p.line(m.start())
                sentence = p.raw[p.line_starts[max(0, ln - 2)]: p.raw.find("\n", m.end()) if p.raw.find("\n", m.end()) != -1 else len(p.raw)]
                # only a name the text attributes to the repo's code: "the template's `f`", "`f` in the
                # solution", "(lines 10–20)", a .cpp file named nearby; a sketch in prose has no such cue
                if not re.search(r"template|solution|the code|this code|\.cpp\b|\b(?:line|lines|dòng)\s+\d|lời giải|của code|trong code", sentence, re.I):
                    continue
                ctx = p.raw[max(0, m.start() - 120): m.end() + 40]
                if re.search(r"AtCoder Library|ACL|\bKACTL\b|cp-algorithms|std::|library's|thư viện", ctx, re.I):
                    continue  # another library's API, named on purpose
                named = [n for n in re.findall(r"([\w.-]+\.cpp)\b", sentence)]
                named_files = [f for n in named for f in repo_files_named(n)]
                if named_files:
                    if any(name in file_idents(f) for f in named_files):
                        continue
                    where = ", ".join(sorted({Path(f).name for f in named_files}))
                elif name in repo_idents():
                    continue  # a name of another template / solution (a linked topic's API)
                else:
                    where = ", ".join(sorted(Path(f).name for f in files))[:200]
                seen.add(name)
                add("ident", m.start(), f"`{name}(...)` is attributed to the code but is not defined in {where}")

    if "glance-template" in rules:
        gm = re.search(r"^(\s*)[-*]\s+\*\*Template:\*\*(.*(?:\n(?!\1[-*] |\1  [-*] \*\*|\s*\n|#).*)*)", p.text, re.M)
        if gm:
            item = gm.group(2)
            links_ = re.findall(r"\[`?([^\]`]+\.cpp)`?\]\(([^)]*)\)", item)
            if links_:
                cands, unresolved = [], []
                for base, href in links_:
                    target = GITHUB_RE.search(href)
                    got = [target.group(1)] if target else [f for f in files | p.front_templates if Path(f).name == base]
                    got = got or list(repo_files_named(base))
                    (cands.extend(got) if got else unresolved.append(base))
                for base in unresolved:
                    add("glance-template", gm.start(), f"At A Glance Template links {base}, which is not in templates/ or solutions/")
                if cands:
                    tid = set().union(*(file_idents(f) for f in cands if file_lines(f) is not None))
                    missing = []
                    for span in re.findall(r"`([^`]+)`", item):
                        for name in call_names(span):
                            if name not in tid and name not in CPP_WORDS and name not in missing:
                                missing.append(name)
                    if missing:
                        add("glance-template", gm.start(), f"At A Glance Template names {', '.join('`' + x + '`' for x in missing)}"
                            f" but {', '.join(sorted(set(cands)))} has no such name")
    return out


def pages(only, vi: bool):
    for p in sorted(DOCS.rglob("*.md*")):
        rel = p.relative_to(DOCS)
        if p.suffix not in (".md", ".mdx") or p.stem == "404":
            continue
        if not vi and rel.parts[0] == "vi":
            continue
        key = rel.as_posix()
        if only and not any(key == o or key == "vi/" + o or key.startswith(o.rstrip("/") + "/") for o in only):
            continue
        yield p


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--only", nargs="*", help="paths relative to web/src/content/docs (file or folder; the VI twin is included)")
    ap.add_argument("--rules", default=",".join(DEFAULT_RULES), help="comma-separated subset of: " + ", ".join(RULES))
    ap.add_argument("--no-vi", action="store_true", help="skip the Vietnamese pages")
    ap.add_argument("--out", default=str(DEFAULT_OUT))
    ap.add_argument("--stdout", action="store_true")
    ap.add_argument("--summary", action="store_true")
    args = ap.parse_args()
    rules = {r.strip() for r in args.rules.split(",") if r.strip()}
    if rules - set(RULES):
        ap.error("unknown rules: " + ", ".join(sorted(rules - set(RULES))))
    findings, n = [], 0
    for path in pages(args.only, not args.no_vi):
        n += 1
        findings.extend(check_page(Page(path), rules))
    findings.sort(key=lambda f: (f["file"], f["line"], f["check"], f["message"]))
    lines = [json.dumps(f, ensure_ascii=False) for f in findings]
    if args.stdout:
        print("\n".join(lines))
    elif not args.summary:
        Path(args.out).parent.mkdir(parents=True, exist_ok=True)
        Path(args.out).write_text("\n".join(lines) + ("\n" if lines else ""), encoding="utf-8")
    c = Counter(f["check"] for f in findings)
    pg = Counter(k for k, _ in {(f["check"], f["file"]) for f in findings})
    print(f"{n} pages, {len(findings)} findings", file=sys.stderr)
    for k in sorted(c):
        print(f"  {k}: {c[k]} findings on {pg[k]} pages", file=sys.stderr)
    return 0


if __name__ == "__main__":
    sys.exit(main())
