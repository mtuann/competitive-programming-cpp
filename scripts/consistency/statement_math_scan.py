"""Find formulas written as plain text in the saved statements (statements/<judge>/<id>/statement.md).

Most statements write math as $...$, but some (old SPOJ, VN SPOJ, HDU, POJ, USACO pages) type it as plain text:
"1 <= N <= 1000", "C1, C2, .., CN", "10^9", "N-1", "Ci x Fi". This scan flags such text outside $...$, `code`
and fenced code blocks, so it can be converted (html2md.py post-pass, or a texfix.json next to the statement).

Rules (one hit per match):
  cmp    comparison with <=, >=, <, >, ≤, ≥, ≠, != between numbers / short names / formulas  ("1 <= N", "$a_i$ ≤ x")
  pow    a power typed with ^                                                                 ("10^9", "2^31", "n^2")
  seq    a sequence of indexed names                                                          ("C1, C2, ..., CN")
  index  an indexed name written as text                                                      ("A[i]", "a_i", "Ci" next to math)
  arith  short arithmetic between names / numbers                                             ("N-1", "n*m", "Ci x Fi", "3·$10^5$")
A hit that touches a $...$ formula ("1 ≤ $n$", "$n$ - 1") is "mixed": it renders, but half of it is plain text.
A hit with no formula in it is "plain". The summary counts both; --plain limits the listings to plain hits.

Usage:
  python3 -I scripts/consistency/statement_math_scan.py                 # per-judge counts + top files
  python3 -I scripts/consistency/statement_math_scan.py --files         # every file with its counts
  python3 -I scripts/consistency/statement_math_scan.py --hits [RULE]   # every hit: path:line rule snippet
  python3 -I scripts/consistency/statement_math_scan.py --root DIR      # scan another copy of statements/
  python3 -I scripts/consistency/statement_math_scan.py --jsonl FILE    # also write the hits as findings JSONL
The statements are untrusted data: they are only read as text.
"""
import argparse
import collections
import pathlib
import re
import sys

REPO = pathlib.Path(__file__).resolve().parents[2]
MATH = ""    # placeholder for a $...$ formula (counts as a term)
CODE = ""    # placeholder for `code`, links and pictures (never a term)

NUM = r"-?\d+(?:[.,]\d+)*(?:\^\d+)?"
NAME = r"[A-Za-z][A-Za-z0-9_']{0,3}(?:\[[^\]\s]{1,8}\])*"
TERM = rf"(?:{NUM}|{NAME}|{MATH}|\|{NAME}\|)"
OP = r"(?:<=|>=|=<|=>|≤|≥|≠|!=|(?<![<-])<(?![-=<])|(?<![->=])>(?![=>]))"

RULES = {
    "cmp": re.compile(rf"(?<![\w])(?:{TERM})[ ]?{OP}[ ]?(?:{TERM})(?![\w(])"),
    "pow": re.compile(r"(?<![\w^])(?:\d+|[A-Za-z])\^\(?-?\d+\)?(?![\w^])|(?<![\w^])\d+\^[A-Za-z](?!\w)"),
    "seq": re.compile(r"(?<![\w$])([A-Za-z]{1,2})_?(?:\d|[a-z]),[ ]?\1_?(?:\d|[a-z]),[ ]?(?:[.…·]{2,3}|…|\\dots)[ ,]*\1_?\[?[A-Za-z0-9+\-]{1,4}\]?(?!\w)"),
    "index": re.compile(r"(?<![\w$\[])[A-Za-z]{1,2}\[[a-z0-9+\-]{1,5}\](?:\[[a-z0-9+\-]{1,5}\])?|(?<![\w$\\])[A-Za-z]{1,2}_\{?[A-Za-z0-9]{1,3}\}?(?!\w)"),
    "arith": re.compile(rf"(?<![\w\-/.])(?:[A-Za-z]|{MATH})[ ]?[-+][ ]?\d+(?![\w/.\-])|(?<![\w\-/.])[a-z][ ]?[-+][ ]?[a-z](?![\w/.\-])"
                        r"|(?<![\w*])[A-Za-z]\*[A-Za-z](?![\w*])|(?<![\w/])[A-Za-z]/\d+(?![\w/])|(?<!\w)[A-Z][a-z]? [x×*] [A-Z][a-z]?(?!\w)"
                        rf"|(?<![\w.])\d+(?:[.,]\d+)?[ ]?[·×*][ ]?{MATH}|{MATH}[ ]?[·×*][ ]?\d+(?![\w.])"),
}


def prose_lines(text):
    """Yield (line number, line with formulas/code replaced by placeholders); skips fenced code and $$ lines."""
    in_code, disp = False, None
    for n, line in enumerate(text.split("\n"), 1):
        s = line.strip()
        if s.startswith("```"):
            in_code = not in_code
            continue
        if in_code:
            continue
        if disp:                                       # inside a display block over several lines
            if (disp == "$$" and s.count("$$") % 2) or (disp == "\\[" and "\\]" in s):
                disp = None
            continue
        if s.startswith("$$") or s.startswith("\\["):
            if s.startswith("$$") and s.count("$$") % 2:
                disp = "$$"
            elif s.startswith("\\[") and "\\]" not in s:
                disp = "\\["
            continue
        if re.match(r"#{2,3} Problem info", line):
            break                                      # judge side panel (limits), not statement text
        if s.startswith(("<!--", "#", "*Figure:", "*Hình:")):   # source line, headings, figure notes from images.json
            continue
        line = re.sub(r"`[^`\n]+`", CODE, line)
        line = re.sub(r"!?\[[^\]\n]*\]\([^)\s]*\)", CODE, line)
        line = re.sub(r"https?://\S+", CODE, line)
        line = re.sub(r"(?<!\\)\$[^$\n]+?(?<!\\)\$", MATH, line)
        line = re.sub(r"\\\[.*?\\\]|\\\(.*?\\\)", MATH, line)
        yield n, line


def show(line):
    return line.replace(MATH, "$…$").replace(CODE, "`…`")


def scan_text(text):
    hits = []
    for n, line in prose_lines(text):
        for rule, rx in RULES.items():
            for m in rx.finditer(line):
                hits.append((n, rule, show(m.group(0)), show(line)))
    return hits


def main():
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    ap.add_argument("--root", default=str(REPO / "statements"), help="statements folder (default: repo statements/)")
    ap.add_argument("--files", action="store_true", help="list every file with its counts")
    ap.add_argument("--hits", nargs="?", const="all", metavar="RULE", help="list every hit (optionally one rule)")
    ap.add_argument("--plain", action="store_true", help="only hits without a $...$ formula in them")
    ap.add_argument("--jsonl", metavar="FILE", help="also write every hit as a finding (shared findings format; the "
                    "sheets read level4-reports/merged/findings/statements.jsonl)")
    a = ap.parse_args()
    out = []
    root = pathlib.Path(a.root)
    per_file, per_judge = {}, collections.defaultdict(collections.Counter)
    files_judge = collections.Counter()
    for f in sorted(root.glob("*/*/statement.md")):
        if f.parts[-3] == "vnoj-saved":
            continue
        hits = scan_text(f.read_text(errors="replace"))
        if a.plain:
            hits = [h for h in hits if "$…$" not in h[2]]
        rel = f.relative_to(root).as_posix()
        for n, rule, snip, _ in hits:
            out.append({"file": "statements/" + rel, "line": n, "check": "statement-math/" + rule, "severity": "review",
                        "message": snip, "suggestion": ""})
        if a.hits:
            for n, rule, snip, _ in hits:
                if a.hits in ("all", rule):
                    print(f"{rel}:{n}\t{rule}\t{snip}")
        if hits:
            c = collections.Counter(r for _, r, _, _ in hits)
            per_file[rel] = c
            per_judge[f.parts[-3]].update(c)
            files_judge[f.parts[-3]] += 1
    if a.jsonl:
        pathlib.Path(a.jsonl).write_text("".join(__import__("json").dumps(x, ensure_ascii=False) + "\n" for x in out))
    if a.hits:
        return
    if a.files:
        for rel, c in sorted(per_file.items(), key=lambda kv: (-sum(kv[1].values()), kv[0])):
            print(f"{sum(c.values()):4d}  {rel}  " + " ".join(f"{r}={c[r]}" for r in RULES if c[r]))
        return
    print("plain hits only (no $...$ inside)" if a.plain else "all hits (plain + mixed; --plain for plain only)")
    print(f"{'judge':12s} files  " + "  ".join(f"{r:>5s}" for r in RULES) + "  total")
    tot = collections.Counter()
    for j in sorted(per_judge, key=lambda j: -sum(per_judge[j].values())):
        c = per_judge[j]
        tot.update(c)
        print(f"{j:12s} {files_judge[j]:5d}  " + "  ".join(f"{c[r]:5d}" for r in RULES) + f"  {sum(c.values()):5d}")
    print(f"{'ALL':12s} {len(per_file):5d}  " + "  ".join(f"{tot[r]:5d}" for r in RULES) + f"  {sum(tot.values()):5d}")


if __name__ == "__main__":
    sys.exit(main())
