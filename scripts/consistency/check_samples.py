#!/usr/bin/env python3
"""Sample check (A3): compare the samples shown on site pages and in solution kits with the saved statements.

Where samples are taken from
  notes (practice/**):  the "Sample:" / "Samples:" lines and "| Sample input | Sample output |" tables in Statement Summary,
                        "**Sample input:**" / "**Sample output:**" code blocks; the problem is the note's "Original URL".
  topic pages:          "| Sample input | Sample output |" tables and "**Sample input:**" / "**Sample output:**" code
                        blocks; the problem is the nearest judge link above the sample.
  solution kits:        solutions/**/<name>.tests/*.in + .out when the note's "Samples: `<name>.tests/` - ..." line says
                        they are the statement's (official, CSES, both, ...) samples.
The statement is found through the judge URL (URL patterns of scripts/statement_cache/build_index.py) and the folder
statements/<judge>/<id>/; samples are read from statement.md (and pdf.md): code blocks after the first
"Sample / Example / 输入 #1 / 入力例" label, each labeled input or output by the nearest "input"/"output" word above it
(SPOJ style "Input: ... Output:" inside one block is split).

Comparison is token by token (whitespace ignored). A page sample matches when its input equals one statement sample's
input (or is a contiguous part of it, e.g. one test case of several) and its output equals (or is a contiguous part of)
that sample's output; numbers that differ by less than 1e-6 count as equal.

Findings (findings/samples.jsonl), all severity "review":
  samples/mismatch          page or summary sample is not any statement sample (both versions in the message)
  samples/output-mismatch   input matches a statement sample but the output differs
  samples/kit-mismatch      the note says the kit holds the statement sample(s) but no <n>.in matches one
  samples/kit-output        a kit <n>.in matches a statement sample but <n>.out differs (special judge? check)
Not reported: samples written as a description ((x, y) points, `1 2 ... 10`, arrows, JSX values), two-token fragments
found inside a statement sample, outputs that are a permutation of the statement's (any order accepted), kit outputs
that differ when the note mentions a checker / any valid answer. Extraction failures are counted per judge and printed
(--stats), not written as findings.

Usage: python3 -I scripts/consistency/check_samples.py [--out FILE] [--stats] [--unextracted FILE] [--matches FILE]
statements/ is untrusted data: it is only read as text (run with python3 -I).
"""
import argparse
import json
import re
import sys
from collections import Counter, defaultdict
from pathlib import Path

REPO = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(REPO / "scripts" / "statement_cache"))
from build_index import PATS  # noqa: E402
sys.path.insert(0, str(Path(__file__).resolve().parent))
from common import FINDINGS  # noqa: E402

DOCS = REPO / "web" / "src" / "content" / "docs"
STMT = REPO / "statements"
DEFAULT_OUT = FINDINGS / "samples.jsonl"

# ------------------------------------------------------------------ statements

START = re.compile(r"(?i)(sample|example|样例|樣例|输入\s*#|输出\s*#|入力例|出力例|\bví dụ\b|\bexamples?\b)")
OUT_W = re.compile(r"(?i)(output|输出|輸出|出力|kết quả|sortie|\bout\b)")
IN_W = re.compile(r"(?i)(input|输入|輸入|入力|dữ liệu|entrée|\bin\b)")
STOP = re.compile(r"(?im)^#+\s*(problem info|note|notes|说明|提示|scoring|subtask)")


def find_dir(judge, pid):
    for j in ([judge, "vnoj-saved"] if judge == "vnoj" else [judge]):
        d = STMT / j / pid
        if d.is_dir():
            return d
        base = STMT / j
        if base.is_dir():
            for x in base.iterdir():
                if x.name.lower() == pid.lower():
                    return x
    return None


def url_problems(text):
    """[(offset, judge, id)] for every judge URL in text."""
    out = []
    for judge, pat in PATS:
        for m in re.finditer(pat, text):
            out.append((m.start(), judge, "".join(m.groups())))
    out.sort()
    return out


def blocks(md):
    """[(preceding_text, block_text)] for fenced code blocks."""
    res, prev_end = [], 0
    for m in re.finditer(r"^```[^\n]*\n(.*?)^```", md, re.S | re.M):
        res.append((md[prev_end:m.start()], m.group(1), m.start()))
        prev_end = m.end()
    return res


def extract_samples(md):
    """List of (in_tokens, out_tokens or None). Returns (samples, reason_if_empty)."""
    if not md.strip():
        return [], "empty statement"
    st = None
    for m in START.finditer(md):
        ls = md.rfind("\n", 0, m.start()) + 1
        le = md.find("\n", m.start())
        line = md[ls:le if le >= 0 else len(md)].strip()
        if line.startswith("#") or line.startswith("**") or len(line) <= 40:
            st = m
            break
    if not st:
        # some judges put "Input"/"Output" labels without a Sample heading; accept labeled blocks after the Output
        # format section only
        return [], "no sample/example label"
    stop = STOP.search(md, st.start())
    # code blocks: keep those starting after the label line
    lab_line_start = md.rfind("\n", 0, st.start()) + 1
    items = []  # (kind, tokens)
    last_kind = None
    for pre, body, pos in blocks(md):
        if pos < lab_line_start:
            continue
        pre = md[max(pos - len(pre), lab_line_start):pos]
        if pre.startswith(md[lab_line_start:st.end()]) and not items:
            pre = pre[st.end() - lab_line_start:]  # the "Sample" label word itself says nothing about in/out
        if stop and pos > stop.start():
            break
        lc = re.search(r"(?s)^\s*Input:\s*(\S.*?)\s*Output:\s*(.*?)\s*(?:Explanation:|$)", body)
        if lc and "\n" not in lc.group(1).strip():  # LeetCode: "Input: n = 2, k = 6  Output: 6"
            def vals(x):
                x = re.sub(r"\b[A-Za-z_]\w*\s*=", " ", x)
                return re.sub(r"[\[\],\"]", " ", x).split()
            items.append(("in", vals(lc.group(1))))
            items.append(("out", vals(lc.group(2))))
            last_kind = "out"
            continue
        if re.search(r"(?im)^\s*input:?\s*$", body) and re.search(r"(?im)^\s*output:?\s*$", body):
            parts = re.split(r"(?im)^\s*(input|output):?\s*$", body)
            k = None
            for p in parts:
                if p.lower() in ("input", "output"):
                    k = "in" if p.lower() == "input" else "out"
                elif k:
                    items.append((k, p.split()))
            last_kind = "out"
            continue
        o = [m.start() for m in OUT_W.finditer(pre)]
        i = [m.start() for m in IN_W.finditer(pre)]
        if not o and not i:
            kind = "out" if last_kind == "in" else ("in" if last_kind in (None, "out") else None)
            if not pre.strip() and last_kind == "in":
                kind = "out"
            elif pre.strip():
                kind = None if len(pre.strip()) > 300 else kind
        else:
            kind = "out" if (o and (not i or o[-1] > i[-1])) else "in"
        if kind is None:
            continue
        items.append((kind, body.split()))
        last_kind = kind
    samples = []
    k = 0
    while k < len(items):
        if items[k][0] == "in":
            if k + 1 < len(items) and items[k + 1][0] == "out":
                samples.append((items[k][1], items[k + 1][1]))
                k += 2
                continue
            samples.append((items[k][1], None))
        k += 1
    samples = [(a, b if b else None) for a, b in samples if a]
    if not samples:
        return [], "sample label but no labeled input/output code blocks"
    return samples, ""


_stmt_cache = {}


def statement_samples(judge, pid):
    key = (judge, pid.lower())
    if key in _stmt_cache:
        return _stmt_cache[key]
    d = find_dir(judge, pid)
    if not d:
        res = (None, [], "statement not saved")
    else:
        samples, reason = [], "no statement.md"
        for name in ("statement.md", "pdf.md"):
            f = d / name
            if f.exists():
                s, r = extract_samples(f.read_text(errors="replace"))
                if s:
                    samples, reason = s, ""
                    break
                reason = r if name == "statement.md" or reason == "no statement.md" else reason
        res = (d, samples, reason)
    _stmt_cache[key] = res
    return res


# ------------------------------------------------------------------ comparison

def tok_eq(a, b):
    if a == b:
        return True
    if not re.search(r"[.eE]", a + b):
        return False  # integers and words compare exactly
    try:
        x, y = float(a), float(b)
        return abs(x - y) <= 1e-6 * max(1.0, abs(y))
    except ValueError:
        return False


def seq_eq(a, b):
    return len(a) == len(b) and all(tok_eq(x, y) for x, y in zip(a, b))


def contains(big, small):
    if not small or len(small) > len(big):
        return False
    for i in range(len(big) - len(small) + 1):
        if all(tok_eq(big[i + j], small[j]) for j in range(len(small))):
            return True
    return False


def norm_page(tokens):
    """Page-side cleanup: drop ' / ' line separators and 'n =' labels, strip commas after numbers."""
    out = []
    i = 0
    while i < len(tokens):
        t = tokens[i]
        if t == "/":
            i += 1
            continue
        if i + 1 < len(tokens) and tokens[i + 1] == "=" and re.fullmatch(r"[A-Za-z_]\w*", t):
            i += 2
            continue
        m = re.fullmatch(r"[A-Za-z_]\w*=(.+)", t)
        if m:
            t = m.group(1)
        t = re.sub(r"(?<=\d),$", "", t)
        if t:
            out.append(t)
        i += 1
    return out


def subseq(big, small):
    """small is a subsequence of big (order kept)."""
    j = 0
    for x in big:
        if j < len(small) and tok_eq(x, small[j]):
            j += 1
    return j == len(small)


def is_description(tokens):
    for k, t in enumerate(tokens):
        if re.search(r"\(.*,|\[.*,|→|->|\{\w*\.?\w*\}?|^\{", t):
            return True
        if t in ("...", "…", "⋯") and 0 < k < len(tokens) - 1 and re.fullmatch(r"-?\d+,?", tokens[k - 1]):
            return True
    return False


def compare(page_in, page_out, samples, is_page=True):
    """-> (status, sample_index). status: match | partial | output-mismatch | mismatch | skipped."""
    if is_page and is_description(page_in + page_out):
        return "skipped", -1  # points written as (x, y), 1 2 ... 10, arrows, JSX values: a description, not raw I/O
    if is_page:
        page_in, page_out = norm_page(page_in), norm_page(page_out)
    for i, (si, so) in enumerate(samples):
        if seq_eq(page_in, si):
            if (not page_out or so is None or seq_eq(page_out, so) or seq_eq(page_out, so[:len(page_out)])
                    or (len(page_out) >= 3 and contains(so, page_out))):
                return "match", i
            if sorted(page_out) == sorted(so):
                return "permuted", i  # same output tokens in another order (any order accepted?)
            return "output-mismatch", i
    for i, (si, so) in enumerate(samples):
        if len(page_in) >= 1 and contains(si, page_in) and (len(page_in) >= 3 or len(si) <= 6):
            if not page_out or so is None or contains(so, page_out):
                return "partial", i
    # counts left out on the page (t, n, q lines): page input is a subsequence, output exactly equal
    for i, (si, so) in enumerate(samples):
        if so and page_out and seq_eq(page_out, so) and subseq(si, page_in) and len(si) - len(page_in) <= max(4, len(si) // 3):
            return "partial", i
    # page adds a count line the statement does not have (LeetCode arrays): statement input is a subsequence
    for i, (si, so) in enumerate(samples):
        if so and page_out and seq_eq(page_out, so) and subseq(page_in, si) and len(page_in) - len(si) <= 2:
            return "partial", i
    if len(page_in) <= 2 and any(contains(si, page_in) and (not page_out or not so or contains(so, page_out))
                                 for si, so in samples):
        return "skipped", -1  # a fragment such as "root `3` gives `4`"
    return "mismatch", -1


def show(tokens, n=60):
    s = " ".join(tokens)
    return s if len(s) <= n else s[:n] + " …"


# ------------------------------------------------------------------ page samples

CODE = re.compile(r"`([^`\n]+)`")
SEP = re.compile(r"\s(?:gives|give|→|->|outputs|yields|⇒|cho ra|cho|in ra)\s|\s=>\s")


def strip_outside_code(s):
    """Replace code spans by placeholders so separators inside code are ignored. Returns (masked, spans)."""
    spans = []

    def rep(m):
        spans.append(m.group(1))
        return f"\x00{len(spans) - 1}\x01"
    return CODE.sub(rep, s), spans


def code_tokens(masked, spans):
    toks = []
    for m in re.finditer(r"\x00(\d+)\x01", masked):
        toks += spans[int(m.group(1))].split()
    return toks


def prose_words(masked):
    t = re.sub(r"\x00\d+\x01", " ", masked)
    return re.findall(r"[A-Za-zÀ-ỹ]{2,}", t)


SPAN_RUN = re.compile(r"\s*\x00\d+\x01(?:[\s,/]*\x00\d+\x01)*")
BREAK = re.compile(r";|\)|,\s+and\b|\band\b|\bvà\b|\brồi\b|\.\s|:\s")


def parse_sample_line(text):
    """'`4 5` / `1 2 3 2` gives `3`; `1 1` gives `1`' -> [(in_tokens, out_tokens)] (unparseable parts skipped).

    The text is split at the separators (gives, ->, ...). The output of a pair is the run of code spans right after its
    separator (only commas and slashes between them); the input is the code spans after the last clause break
    (; ) "and" ". ") before the separator.
    """
    masked, spans = strip_outside_code(text)
    prev = None
    while prev != masked:  # parenthesized remarks hold traces such as (`AYBABTU` -> `AYTUBAB`), not samples
        prev, masked = masked, re.sub(r"\([^()]*\)", " ", masked)
    pieces = SEP.split(masked)
    res = []
    for k in range(len(pieces) - 1):
        left, right = pieces[k], pieces[k + 1]
        if k > 0:  # drop the previous output run from the left piece
            m0 = SPAN_RUN.match(left)
            left = left[m0.end():] if m0 else left
        br = list(BREAK.finditer(left))
        if br:
            left = left[br[-1].end():]
        if "$" in left or not re.search(r"\x00\d+\x01", left) or len(prose_words(left)) > 6:
            continue
        m = SPAN_RUN.match(right)
        if not m:
            continue
        pin, pout = code_tokens(left, spans), code_tokens(right[:m.end()], spans)
        if pin and pout:
            res.append((pin, pout))
    return res


def table_samples(lines, start):
    """Rows after a '| Sample input | Sample output |' header."""
    res = []
    for ln in lines[start + 2:]:
        if not ln.lstrip().startswith("|"):
            break
        cells = [c for c in re.split(r"(?<!\\)\|", ln.strip())[1:-1]]
        if len(cells) < 2:
            continue
        pi, po = [], []
        prose = 0
        for cell, acc in ((cells[0], pi), (cells[1], po)):
            masked, spans = strip_outside_code(cell.replace("<br />", " ").replace("<br/>", " "))
            acc += code_tokens(masked, spans)
            prose += len(prose_words(masked))
        if pi and prose <= 3:
            res.append((pi, po))
    return res


def block_after(lines, i):
    """Code block content right after line i (skipping blank lines), or None."""
    j = i + 1
    while j < len(lines) and not lines[j].strip():
        j += 1
    if j < len(lines) and lines[j].lstrip().startswith("```"):
        k = j + 1
        buf = []
        while k < len(lines) and not lines[k].lstrip().startswith("```"):
            buf.append(lines[k])
            k += 1
        return "\n".join(buf)
    return None


TABLE_HEAD = re.compile(r"(?i)\s*\|\s*((sample |example )?input( \d)?|input mẫu|(ví dụ )?(dữ liệu )?vào( mẫu| \(mẫu\))?( \d)?)\s*\|"
                        r"\s*((sample |example |one correct )?output( \d)?|output mẫu|(ví dụ |một )?(kết quả )?ra( mẫu| \(mẫu\)| đúng)?( \d)?)\s*\|\s*$")


def page_samples(text, is_note):
    """[(line_no, offset, in_tokens, out_tokens, kind)] samples shown on a page."""
    lines = text.split("\n")
    offs = []
    o = 0
    for ln in lines:
        offs.append(o)
        o += len(ln) + 1
    res = []
    in_fence = False
    summary = not is_note
    for i, ln in enumerate(lines):
        if ln.lstrip().startswith("```"):
            in_fence = not in_fence
            continue
        if in_fence:
            continue
        if is_note and ln.startswith("## "):
            summary = ln.strip().lower() in ("## statement summary", "## tóm tắt đề", "## tóm tắt đề bài")
        if TABLE_HEAD.match(ln):
            for pi, po in table_samples(lines, i):
                res.append((i + 1, offs[i], pi, po, "table"))
            continue
        if re.match(r"\s*\*\*(Sample input|Input mẫu|Ví dụ đầu vào|Ví dụ vào|Dữ liệu vào mẫu|Dữ liệu mẫu)[^*]*:?\*\*\s*$", ln, re.I):
            b = block_after(lines, i)
            if b is None:
                continue
            # find the matching output label below
            for j in range(i + 1, min(i + 40, len(lines))):
                if re.match(r"\s*\*\*(Sample output|Output mẫu|Ví dụ đầu ra|Ví dụ ra|Kết quả ra mẫu|Kết quả mẫu)[^*]*:?\*\*\s*$", lines[j], re.I):
                    bo = block_after(lines, j)
                    res.append((i + 1, offs[i], b.split(), (bo or "").split(), "block"))
                    break
            else:
                res.append((i + 1, offs[i], b.split(), [], "block"))
            continue
        if summary and is_note:
            m = re.match(r"\s*(?:- )?(?:\*\*)?(Samples?|Test mẫu|Ví dụ|Mẫu)(?:\*\*)?:\s*(.*)$", ln)
            if m and ".tests/" not in m.group(2):
                for pi, po in parse_sample_line(m.group(2)):
                    res.append((i + 1, offs[i], pi, po, "line"))
    return res


# ------------------------------------------------------------------ kits

SPECIAL = re.compile(r"(?i)any (valid|correct|optimal|such|order)|special judge|checker|also accepted|reference output|"
                     r"absolute or relative error|chấp nhận")
KIT_CLAIM = re.compile(r"(?i)(statement|official|judge|cses|atcoder|codeforces|kattis|vnoj|luogu|spoj|usaco|oj\.uz|"
                       r"problem'?s|both samples|all \w+ samples|the samples?\b|examples?\b|đề|chính thức)")
KIT_NOCLAIM = re.compile(r"(?i)(worked example of the topic|own|hand-made|handmade|made up|no official|no statement|"
                         r"written for|topic page|invented|tự tạo|repo benchmark)")


def kit_tests(note_text, note_path):
    """-> (tests_dir, claim_text, [(name, in_tokens, out_tokens)]) or None."""
    m = re.search(r"^\s*- (?:Samples|Test mẫu|Mẫu|Ví dụ)[^:\n]*:\s*`([^`]+\.tests)/?`\s*(.*)$", note_text, re.M)
    if not m:
        return None
    name, claim = m.group(1), m.group(2)
    sol = re.search(r"blob/main/(solutions/[^)\s]+?)/[^/)\s]+\.cpp\)", note_text)
    cands = []
    if sol:
        cands.append(REPO / sol.group(1) / name)
    cands += list((REPO / "solutions").rglob(name))
    d = next((c for c in cands if c.is_dir()), None)
    if not d:
        return None
    tests = []
    for f in sorted(d.glob("*.in"), key=lambda p: (len(p.stem), p.stem)):
        out = f.with_suffix(".out")
        tests.append((f.name, f.read_text(errors="replace").split(), out.read_text(errors="replace").split() if out.exists() else []))
    return d, claim, tests


# ------------------------------------------------------------------ main

def main():
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0], formatter_class=argparse.RawDescriptionHelpFormatter,
                                 epilog=__doc__)
    ap.add_argument("--out", default=str(DEFAULT_OUT))
    ap.add_argument("--stats", action="store_true", help="print counts to stderr")
    ap.add_argument("--unextracted", help="write a TSV of statements whose samples could not be read")
    ap.add_argument("--matches", help="write a JSONL of every comparison (for spot checks)")
    a = ap.parse_args()

    findings, stats = [], Counter()
    fail_by_judge = defaultdict(Counter)
    unextracted = {}
    log = []

    def get_samples(judge, pid):
        d, samples, reason = statement_samples(judge, pid)
        if not samples:
            fail_by_judge[judge][reason] += 1
            unextracted[(judge, pid)] = reason
        return d, samples

    for p in sorted(DOCS.rglob("*.mdx")):
        rel = str(p.relative_to(REPO))
        docrel = p.relative_to(DOCS).as_posix()
        if docrel.startswith(("docs/", "vi/docs/")):
            continue
        text = p.read_text()
        is_note = "/ladders/" in docrel and re.search(r"^- (Original URL|URL gốc|Link gốc|Đường dẫn gốc)", text, re.M) is not None
        if not is_note and "/ladders/" in docrel:
            is_note = "## Statement Summary" in text or "## Tóm tắt đề" in text
        urls = url_problems(text)
        note_problem = None
        if is_note:
            m = re.search(r"^- [^:\n]*(URL|gốc)[^:\n]*:\s*(.*)$", text, re.M)
            if m:
                u = url_problems(m.group(2))
                if u:
                    note_problem = u[0][1:]
            if not note_problem and urls:
                note_problem = urls[0][1:]

        for line, off, pin, pout, kind in page_samples(text, is_note):
            stats["page_samples"] += 1
            if is_note:
                # the note's problem first; other judges' copies linked in the note may hold the shown sample
                cands = list(dict.fromkeys(([note_problem] if note_problem else []) + [u[1:] for u in urls]))
            else:
                # topic page: every problem linked in the same "## " section, nearest one above first
                sec_a = text.rfind("\n## ", 0, off)
                sec_b = text.find("\n## ", off)
                sec_b = len(text) if sec_b < 0 else sec_b
                before = [u[1:] for u in urls if sec_a <= u[0] < off][::-1]
                after = [u[1:] for u in urls if off <= u[0] < sec_b]
                if not before:
                    before = [u[1:] for u in urls if u[0] < off][-1:][::-1]
                cands = list(dict.fromkeys(before + after))
            if not cands:
                stats["page_no_problem"] += 1
                continue
            best = None
            rank = {"match": 0, "partial": 1, "permuted": 2, "output-mismatch": 3, "skipped": 4, "mismatch": 5}
            for judge, pid in cands:
                d, samples = get_samples(judge, pid)
                if not samples:
                    continue
                st_, idx_ = compare(pin, pout, samples)
                if best is None or rank[st_] < rank[best[0]]:
                    best = (st_, idx_, judge, pid, samples)
            if best is None:
                stats["page_unextracted"] += 1
                continue
            status, idx, judge, pid, samples = best
            stats[f"page_{status}"] += 1
            log.append({"file": rel, "line": line, "kind": kind, "problem": f"{judge}/{pid}", "status": status,
                        "page_in": show(pin, 200), "page_out": show(pout, 120),
                        "stmt": [[show(si, 200), show(so or [], 120)] for si, so in samples]})
            if status in ("mismatch", "output-mismatch"):
                if status == "mismatch":
                    best = samples[0]
                    msg = (f"{kind} sample is not a sample of {judge}/{pid}: page `{show(pin)}` -> `{show(pout, 40)}`; "
                           f"statement sample 1 `{show(best[0])}` -> `{show(best[1] or [], 40)}` ({len(samples)} sample(s))")
                else:
                    si, so = samples[idx]
                    msg = (f"{kind} sample input = {judge}/{pid} sample {idx + 1}, output differs: page `{show(pout)}`, "
                           f"statement `{show(so or [])}`")
                findings.append({"file": rel, "line": line, "check": f"samples/{status}", "severity": "review",
                                 "message": msg, "suggestion": ""})

        if is_note and note_problem and not docrel.startswith("vi/"):
            kt = kit_tests(text, p)
            if kt:
                d_tests, claim, tests = kt
                claims = bool(KIT_CLAIM.search(claim)) and not KIT_NOCLAIM.search(claim) and not re.search(r"(?i)interact", claim)
                if not claims:
                    stats["kit_not_claimed"] += 1
                    continue
                judge, pid = note_problem
                d, samples = get_samples(judge, pid)
                if not samples:
                    stats["kit_unextracted"] += 1
                    continue
                stats["kits_checked"] += 1
                matched_any = False
                kline = next((i + 1 for i, ln in enumerate(text.split("\n")) if ".tests/`" in ln or ".tests`" in ln), 0)
                for name, ti, to in tests:
                    st, idx = compare(ti, to, samples, is_page=False)
                    if st == "match" and idx >= 0 and seq_eq(ti, samples[idx][0]):
                        matched_any = True
                    if st in ("output-mismatch", "permuted"):
                        matched_any = True
                        if st == "permuted" or SPECIAL.search(text):
                            stats["kit_output_special"] += 1
                            continue
                        so = samples[idx][1] or []
                        findings.append({"file": rel, "line": kline, "check": "samples/kit-output", "severity": "review",
                                         "message": f"{d_tests.relative_to(REPO)}/{name} = {judge}/{pid} sample {idx + 1}, but "
                                                    f"{name[:-3]}.out `{show(to)}` differs from the statement `{show(so)}` "
                                                    "(fine only with a special judge)", "suggestion": ""})
                    log.append({"file": rel, "line": kline, "kind": "kit", "problem": f"{judge}/{pid}", "status": st,
                                "page_in": show(ti, 200), "page_out": show(to, 120), "test": name,
                                "stmt": [[show(si, 200), show(so or [], 120)] for si, so in samples]})
                stats["kit_ok" if matched_any else "kit_mismatch"] += 1
                if not matched_any:
                    t0 = tests[0] if tests else ("-", [], [])
                    findings.append({"file": rel, "line": kline, "check": "samples/kit-mismatch", "severity": "review",
                                     "message": f"note says {d_tests.relative_to(REPO)}/ holds the statement sample ({claim[:60]!r}) "
                                                f"but no .in equals a {judge}/{pid} sample: {t0[0]} `{show(t0[1])}`; statement "
                                                f"sample 1 `{show(samples[0][0])}`", "suggestion": ""})

    findings.sort(key=lambda f: (f["file"], f["line"], f["check"], f["message"]))
    out = Path(a.out)
    out.parent.mkdir(parents=True, exist_ok=True)
    with out.open("w") as fh:
        for f in findings:
            fh.write(json.dumps(f, ensure_ascii=False) + "\n")
    if a.matches:
        with open(a.matches, "w") as fh:
            for r in log:
                fh.write(json.dumps(r, ensure_ascii=False) + "\n")
    if a.unextracted:
        with open(a.unextracted, "w") as fh:
            for (j, pid), r in sorted(unextracted.items()):
                fh.write(f"{j}\t{pid}\t{r}\n")
    print(f"{len(findings)} findings -> {out}", file=sys.stderr)
    if a.stats:
        for k, v in sorted(stats.items()):
            print(f"  {k}: {v}", file=sys.stderr)
        print("  statements without extractable samples (problems used by pages), by judge:", file=sys.stderr)
        for j, c in sorted(fail_by_judge.items(), key=lambda x: -sum(x[1].values())):
            print(f"    {j}: {sum(c.values())} ({'; '.join(f'{r}: {n}' for r, n in c.most_common())})", file=sys.stderr)


if __name__ == "__main__":
    main()
