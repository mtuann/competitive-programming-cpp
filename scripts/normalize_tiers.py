#!/usr/bin/env python3
"""Normalize the practice-ladder tiers of AtCoder, Luogu and Kattis problems (roadmap, Finishing Pass).

Ladders are `<ProblemList title="Easy" | "Medium" | "Hard" problems={[ ... ]} />` blocks (VI titles
"Dễ" / "Trung bình" / "Khó", from web/src/lib/page-structure.json). Codeforces problems follow the teacher's
rating rule (< 1400 Easy, 1400-1900 Medium, > 1900 Hard). This script places the problems of three other
judges by an outside difficulty number. All bands live in web/src/lib/page-structure.json `tierRule` (read through
scripts/tier_rule.py); they are:

- AtCoder: the AtCoder Problems difficulty estimate, clipped the way AtCoder Problems shows it
  (d < 400 becomes round(400 / exp((400 - d) / 400))), from
  https://kenkoooo.com/atcoder/resources/problem-models.json.
  < 1000 Easy, 1000-1599 Medium, >= 1600 Hard. No estimate (old problems, no model): left as is and listed.
- Luogu: the problem's difficulty label (the `difficulty` number in the problem page's lentille-context JSON).
  Bands as decided: 入门 and 普及− Easy; 普及/提高− and 普及+/提高 Medium; 提高+/省选− and harder Hard; 暂无评定 (unrated)
  left as is and listed. Luogu now uses nine labels (its /_lfe/config `ProblemDifficulty`, checked 2026-12-04):
  0 暂无评定, 1 入门, 2 普及−, 3 普及, 4 普及+/提高−, 5 提高, 6 提高+/省选−, 7 省选/NOI−, 8 NOI/NOI+/CTS; the old 普及/提高− and
  普及+/提高 cover the new 普及, 普及+/提高− and 提高, so 1-2 are Easy, 3-5 Medium, 6-8 Hard.
- Kattis: the difficulty score on the problem page. < 3.0 Easy, 3.0-4.9 Medium, >= 5.0 Hard. When Kattis shows a
  range ("2.3 - 4.5") the midpoint is used.
An entry whose url is a repo note (relative link) is looked up by the note's "Original URL" line.

Every other judge (Codeforces, CSES, Library Checker, VNOJ, USACO, ...) is never touched.

How a move is made (English page, then the same move on its Vietnamese twin, matched by url):
- the entry line moves unchanged (note and fields kept) from its list to the list of its band;
- inside the target list it goes after the last entry of the same judge, or at the end when there is none;
  entries keep their relative order;
- a missing tier list is created in the page's own pattern, between its neighbors in Easy, Medium, Hard order;
- a move that would leave its list empty is not made (an empty ProblemList renders an empty box and the
  standard wants three tiers): it is reported as "blocked";
- the twin's `translation.sourceHash` is refreshed (translation_status.body_hash) only when the twin was up to date
  before the move and the same move applied cleanly there.
Notes that name a tier ("warm-up", "Easy by feel", "Medium on Kattis", ...) are not rewritten: a moved entry whose
note names another tier is reported.

Data is cached under .cache/tiers/ (git-ignored); after one online run the script works offline (--offline).
Requests use the User-Agent below and wait about one second between requests to one host.

Usage:
    python3 scripts/normalize_tiers.py --dry-run            # table of moves, nothing written
    python3 scripts/normalize_tiers.py                      # apply
    python3 scripts/normalize_tiers.py --check              # exit 1 if a page has a problem outside its band
    python3 scripts/normalize_tiers.py --only topics/graphs --skip practice/paths
Paths for --only / --skip are relative to web/src/content/docs (or the repo root, or absolute) and match by prefix;
the Vietnamese twin follows its English page.
"""

from __future__ import annotations

import argparse
import json
import math
import posixpath
import re
import sys
import time
import urllib.request
from dataclasses import dataclass, field
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from tier_rule import tier as rule_tier  # noqa: E402  (bands: page-structure.json tierRule)
from translation_status import body_hash, split_front_matter, stored_hash  # noqa: E402

ROOT = Path(__file__).resolve().parents[1]
DOCS = ROOT / "web" / "src" / "content" / "docs"
CACHE = ROOT / ".cache" / "tiers"
STRUCTURE = ROOT / "web" / "src" / "lib" / "page-structure.json"
USER_AGENT = "Mozilla/5.0 (compatible; cp-archive-builder/1.0)"
DELAY_SECONDS = 1.0
MODELS_URL = "https://kenkoooo.com/atcoder/resources/problem-models.json"

TIERS = ["Easy", "Medium", "Hard"]
JUDGES = ("AtCoder", "Luogu", "Kattis")
LUOGU_LABELS = {0: "暂无评定", 1: "入门", 2: "普及−", 3: "普及", 4: "普及+/提高−", 5: "提高", 6: "提高+/省选−", 7: "省选/NOI−", 8: "NOI/NOI+/CTS"}


def vi_tiers() -> list[str]:
    data = json.loads(STRUCTURE.read_text(encoding="utf-8"))

    def find(node):
        if isinstance(node, dict):
            if "tiers" in node and isinstance(node["tiers"], dict):
                return node["tiers"]
            for v in node.values():
                r = find(v)
                if r:
                    return r
        return None

    return find(data)["vi"]


VI_TIERS = vi_tiers()

# --------------------------------------------------------------------------- fetching


_last_request: dict[str, float] = {}


def fetch(url: str) -> bytes:
    host = url.split("/")[2]
    wait = _last_request.get(host, 0) + DELAY_SECONDS - time.time()
    if wait > 0:
        time.sleep(wait)
    req = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
    try:
        with urllib.request.urlopen(req, timeout=30) as r:
            return r.read()
    finally:
        _last_request[host] = time.time()


class Lookup:
    def __init__(self, offline: bool, refresh: bool):
        self.offline = offline
        self.refresh = refresh
        self.models: dict | None = None
        self.errors: list[str] = []

    # each returns (tier or None, shown difficulty text)

    def atcoder(self, task: str) -> tuple[str | None, str]:
        if self.models is None:
            path = CACHE / "problem-models.json"
            if (self.refresh or not path.exists()) and not self.offline:
                CACHE.mkdir(parents=True, exist_ok=True)
                path.write_bytes(fetch(MODELS_URL))
            self.models = json.loads(path.read_text(encoding="utf-8")) if path.exists() else {}
        m = self.models.get(task) or {}
        d = m.get("difficulty")
        if d is None:
            return None, "no estimate"
        if d < 400:
            d = 400 / math.exp((400 - d) / 400)
        d = round(d)
        tier = rule_tier("AtCoder", d)
        return tier, f"{d}" + (" (experimental)" if m.get("is_experimental") else "")

    def _cached(self, judge: str, key: str, url: str, parse) -> dict | None:
        path = CACHE / judge / f"{key}.json"
        if path.exists() and not self.refresh:
            return json.loads(path.read_text(encoding="utf-8"))
        if self.offline:
            return None
        try:
            data = parse(fetch(url).decode("utf-8", "replace"))
        except Exception as e:  # noqa: BLE001 (report, do not guess)
            self.errors.append(f"{judge} {key}: {url}: {e}")
            return None
        if data is None:
            self.errors.append(f"{judge} {key}: {url}: difficulty not found in the page")
            return None
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(json.dumps(data, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
        return data

    def luogu(self, pid: str) -> tuple[str | None, str]:
        def parse(html: str):
            m = re.search(r'<script[^>]*id="lentille-context"[^>]*>(.*?)</script>', html, re.S)
            if not m:
                return None
            p = json.loads(m.group(1)).get("data", {}).get("problem") or {}
            if p.get("pid") != pid or "difficulty" not in p:
                return None
            return {"pid": pid, "name": p.get("name") or p.get("title"), "difficulty": p["difficulty"]}

        data = self._cached("luogu", pid, f"https://www.luogu.com.cn/problem/{pid}", parse)
        if data is None:
            return None, "not fetched"
        d = int(data["difficulty"])
        label = LUOGU_LABELS.get(d, str(d))
        if d <= 0:
            return None, label
        return rule_tier("Luogu", d), label

    def kattis(self, pid: str) -> tuple[str | None, str]:
        def parse(html: str):
            m = re.search(r'class="[^"]*difficulty_number[^"]*"[^>]*>\s*([^<]*?)\s*<', html)
            if not m:
                return None
            nums = [float(x) for x in re.findall(r"\d+(?:\.\d+)?", m.group(1))]
            return {"id": pid, "shown": m.group(1).strip(), "values": nums} if nums else None

        data = self._cached("kattis", pid, f"https://open.kattis.com/problems/{pid}", parse)
        if data is None:
            return None, "not fetched"
        vals = data["values"]
        score = sum(vals[:2]) / len(vals[:2])
        tier = rule_tier("Kattis", score)
        shown = data["shown"] + (f" (midpoint {score:.2f})" if len(vals) > 1 else "")
        return tier, shown

    def tier_of(self, judge: str, url: str, rel: str = "") -> tuple[str | None, str]:
        if not url.startswith("http"):
            # repo note: use its "Original URL" line
            note = DOCS / (posixpath.normpath(posixpath.join(rel[: -len(".mdx")], url)).strip("/") + ".mdx")
            m = re.search(r"Original URL:\s*\[?(https?://[^\]\s)]+)", note.read_text(encoding="utf-8")) if note.exists() else None
            if not m:
                return None, "repo note without an Original URL"
            url = m.group(1)
        if judge == "AtCoder":
            m = re.search(r"atcoder\.jp/contests/[^/]+/tasks/([A-Za-z0-9_]+)", url)
            return self.atcoder(m.group(1)) if m else (None, "url not parsed")
        if judge == "Luogu":
            m = re.search(r"luogu\.com\.cn/problem/([A-Za-z0-9_]+)", url)
            return self.luogu(m.group(1)) if m else (None, "url not parsed")
        if judge == "Kattis":
            m = re.search(r"kattis\.com/problems/([a-z0-9]+)", url)
            return self.kattis(m.group(1)) if m else (None, "url not parsed")
        return None, ""


# --------------------------------------------------------------------------- parsing

ENTRY = re.compile(r"\{\s*judge:\s*'([^']*)',.*?url:\s*'([^']*)'")
NOTE = re.compile(r"note:\s*'((?:[^'\\]|\\.)*)'")


@dataclass
class Block:
    title: str
    start: int  # index of the `<ProblemList` line
    open_: int  # index of the `problems={[` line
    close: int  # index of the `]}` line
    end: int  # index of the `/>` line
    entries: list[int] = field(default_factory=list)  # line indices


def parse_blocks(lines: list[str]) -> list[Block]:
    blocks = []
    i = 0
    while i < len(lines):
        if lines[i].strip() == "<ProblemList":
            start = i
            title = open_ = close = None
            j = i + 1
            while j < len(lines) and lines[j].strip() != "/>":
                s = lines[j].strip()
                if m := re.fullmatch(r'title="([^"]*)"', s):
                    title = m.group(1)
                elif s == "problems={[":
                    open_ = j
                elif s == "]}":
                    close = j
                j += 1
            if title and open_ is not None and close is not None and j < len(lines):
                b = Block(title, start, open_, close, j)
                b.entries = [k for k in range(open_ + 1, close) if ENTRY.search(lines[k])]
                blocks.append(b)
            i = j
        i += 1
    return blocks


def entry_info(line: str) -> tuple[str, str, str]:
    m = ENTRY.search(line)
    n = NOTE.search(line)
    return m.group(1), m.group(2), (n.group(1) if n else "")


@dataclass
class Move:
    url: str
    judge: str
    name: str
    src: str
    dst: str
    shown: str
    note: str
    blocked: bool = False


def apply_moves(lines: list[str], moves: list[Move], titles: list[str]) -> tuple[list[str], list[str]]:
    """Apply moves (tiers given as English names) to a page using `titles` as its tier titles.
    Returns new lines and a list of problems (urls) that could not be found."""
    name_of = dict(zip(TIERS, titles))
    missing = []
    blocks = {b.title: b for b in parse_blocks(lines)}
    taken: dict[str, list[str]] = {t: [] for t in TIERS}  # moved lines per destination, in page order
    remove: set[int] = set()
    for mv in moves:
        b = blocks.get(name_of[mv.src])
        hit = None
        if b:
            for k in b.entries:
                if k not in remove and entry_info(lines[k])[1] == mv.url:
                    hit = k
                    break
        if hit is None:
            missing.append(mv.url)
            continue
        remove.add(hit)
        taken[mv.dst].append(lines[hit])

    out = list(lines)
    # insert into destination blocks (process from the bottom so indices stay valid)
    inserts: list[tuple[int, list[str]]] = []
    new_blocks: dict[str, list[str]] = {}
    for tier in TIERS:
        moved = taken[tier]
        if not moved:
            continue
        b = blocks.get(name_of[tier])
        if b is None:
            new_blocks[tier] = moved
            continue
        # group moved lines by judge; each judge group goes after the last same-judge entry
        by_pos: dict[int, list[str]] = {}
        for ln in moved:
            judge = entry_info(ln)[0]
            same = [k for k in b.entries if k not in remove and entry_info(lines[k])[0] == judge]
            pos = (same[-1] + 1) if same else b.close
            by_pos.setdefault(pos, []).append(ln)
        inserts.extend(by_pos.items())
    for pos, block_lines in sorted(inserts, key=lambda x: -x[0]):
        out[pos:pos] = block_lines
    # removals: map old indices to new ones after the inserts
    shift_points = sorted((pos, len(ls)) for pos, ls in inserts)

    def new_index(k: int) -> int:
        return k + sum(n for p, n in shift_points if p <= k)

    for k in sorted(remove, reverse=True):
        del out[new_index(k)]

    for tier, moved in new_blocks.items():
        cur = {b.title: b for b in parse_blocks(out)}
        ref = next(iter(cur.values()))
        indent_title = re.match(r"\s*", out[ref.start + 1]).group(0)
        indent_entry = re.match(r"\s*", out[ref.entries[0]]).group(0) if ref.entries else indent_title + "\t"
        text = ["<ProblemList", f'{indent_title}title="{name_of[tier]}"', f"{indent_title}problems={{["]
        text += [indent_entry + ln.strip() for ln in moved]
        text += [f"{indent_title}]}}", "/>"]
        idx = TIERS.index(tier)
        before = [cur[name_of[t]] for t in TIERS[:idx] if name_of[t] in cur]
        after = [cur[name_of[t]] for t in TIERS[idx + 1 :] if name_of[t] in cur]
        if before:
            pos = before[-1].end + 1
            out[pos:pos] = [""] + text
        else:
            pos = after[0].start
            out[pos:pos] = text + [""]
    return out, missing


# --------------------------------------------------------------------------- notes

TIER_WORDS = re.compile(r"\b(easy|medium|hard|harder|warm-?up|starter|first problem)\b", re.I)


def note_conflict(note: str, tier: str) -> str | None:
    words = {w.lower().replace("warmup", "warm-up") for w in TIER_WORDS.findall(note)}
    bad = []
    for w in sorted(words):
        if w in ("easy", "warm-up", "starter", "first problem") and tier != "Easy":
            bad.append(w)
        elif w == "medium" and tier != "Medium":
            bad.append(w)
        elif w in ("hard", "harder") and tier != "Hard":
            bad.append(w)
    return ", ".join(bad) or None


# --------------------------------------------------------------------------- main


def resolve(p: str) -> str:
    path = Path(p)
    if path.is_absolute():
        try:
            return path.resolve().relative_to(DOCS).as_posix()
        except ValueError:
            return path.as_posix()
    s = path.as_posix()
    for prefix in ("web/src/content/docs/",):
        if s.startswith(prefix):
            s = s[len(prefix) :]
    return s.lstrip("./")


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--dry-run", action="store_true", help="report the moves, write nothing")
    ap.add_argument("--check", action="store_true", help="exit 1 if a problem is outside its band (writes nothing)")
    ap.add_argument("--only", nargs="+", default=[], metavar="PATH")
    ap.add_argument("--skip", nargs="+", default=[], metavar="PATH")
    ap.add_argument("--offline", action="store_true", help="use the cache only")
    ap.add_argument("--refresh", action="store_true", help="refetch cached data")
    ap.add_argument("--list", action="store_true", help="also list every looked-up problem")
    args = ap.parse_args()
    only = [resolve(p) for p in args.only]
    skip = [resolve(p) for p in args.skip]
    write = not (args.dry_run or args.check)

    lookup = Lookup(args.offline, args.refresh)
    pages = sorted(p for p in DOCS.rglob("*.mdx") if p.relative_to(DOCS).parts[0] != "vi")
    stats = {j: {"looked up": 0, "moved": 0, "unchanged": 0, "no data": 0, "blocked": 0} for j in JUDGES}
    all_moves: list[tuple[str, Move]] = []
    no_data: list[tuple[str, str, str, str, str]] = []
    listing: list[tuple[str, str, str, str, str]] = []
    vi_problems: list[str] = []
    changed: list[str] = []

    for page in pages:
        rel = page.relative_to(DOCS).as_posix()
        if only and not any(rel.startswith(o) for o in only):
            continue
        if any(rel.startswith(s) for s in skip):
            continue
        text = page.read_text(encoding="utf-8")
        if "<ProblemList" not in text:
            continue
        lines = text.split("\n")
        blocks = [b for b in parse_blocks(lines) if b.title in TIERS]
        moves: list[Move] = []
        for b in blocks:
            for k in b.entries:
                judge, url, note = entry_info(lines[k])
                if judge not in JUDGES:
                    continue
                name = re.search(r"name:\s*'((?:[^'\\]|\\.)*)'", lines[k]).group(1)
                tier, shown = lookup.tier_of(judge, url, rel)
                listing.append((rel, judge, name, b.title, f"{shown} -> {tier or '-'}"))
                if tier is None:
                    stats[judge]["no data"] += 1
                    no_data.append((rel, judge, name, url, shown))
                    continue
                stats[judge]["looked up"] += 1
                if tier == b.title:
                    stats[judge]["unchanged"] += 1
                else:
                    moves.append(Move(url, judge, name, b.title, tier, shown, note))
        # block moves that would empty a list
        for b in blocks:
            out_of_b = [m for m in moves if m.src == b.title]
            into_b = [m for m in moves if m.dst == b.title]
            if out_of_b and len(out_of_b) == len(b.entries) and not into_b:
                for m in out_of_b:
                    m.blocked = True
        for m in moves:
            stats[m.judge]["blocked" if m.blocked else "moved"] += 1
            all_moves.append((rel, m))
        real = [m for m in moves if not m.blocked]
        if not real or not write:
            continue
        old_hash = body_hash(text)
        new_lines, missing = apply_moves(lines, real, TIERS)
        if missing:
            print(f"error: {rel}: entries not found while applying: {missing}", file=sys.stderr)
            return 2
        new_text = "\n".join(new_lines)
        page.write_text(new_text, encoding="utf-8")
        changed.append(rel)
        twin = DOCS / "vi" / rel
        if not twin.exists():
            continue
        vtext = twin.read_text(encoding="utf-8")
        vlines, vmissing = apply_moves(vtext.split("\n"), real, VI_TIERS)
        if vmissing:
            vi_problems.append(f"vi/{rel}: not moved, entries not found in the expected VI list: {vmissing}")
            continue
        vtext2 = "\n".join(vlines)
        fm, _ = split_front_matter(vtext2)
        if stored_hash(fm) == old_hash:
            new_hash = body_hash(new_text)
            vtext2 = re.sub(r"^(\s*sourceHash:\s*['\"]?)" + old_hash, r"\g<1>" + new_hash, vtext2, count=1, flags=re.M)
        else:
            vi_problems.append(f"vi/{rel}: twin was already outdated, sourceHash left as is")
        twin.write_text(vtext2, encoding="utf-8")
        changed.append(f"vi/{rel}")

    # ---- report
    print("| Page | Judge | Problem | From | To | Difficulty |")
    print("|---|---|---|---|---|---|")
    for rel, m in all_moves:
        flag = " (blocked: would empty the list)" if m.blocked else ""
        print(f"| {rel} | {m.judge} | {m.name} | {m.src} | {m.dst}{flag} | {m.shown} |")
    print()
    print("| Judge | looked up | moved | unchanged | blocked | no data |")
    print("|---|---|---|---|---|---|")
    for j, s in stats.items():
        print(f"| {j} | {s['looked up']} | {s['moved']} | {s['unchanged']} | {s['blocked']} | {s['no data']} |")
    if no_data:
        print("\nLeft as is, no difficulty:")
        for rel, judge, name, url, why in no_data:
            print(f"- {rel}: {judge} {name} ({url}): {why}")
    conflicts = [(rel, m, c) for rel, m in all_moves if not m.blocked and (c := note_conflict(m.note, m.dst))]
    if conflicts:
        print("\nNotes that name another tier after the move:")
        for rel, m, c in conflicts:
            print(f"- {rel}: {m.judge} {m.name} ({m.src} -> {m.dst}), note says '{c}': {m.note}")
    if lookup.errors:
        print("\nFetch errors:")
        for e in lookup.errors:
            print(f"- {e}")
    if vi_problems:
        print("\nVietnamese twins:")
        for p in vi_problems:
            print(f"- {p}")
    if args.list:
        print("\nAll looked-up problems:")
        for row in listing:
            print("- " + " | ".join(row))
    if changed:
        print(f"\nChanged {len(changed)} files:")
        for c in changed:
            print(f"- {c}")
    pending = sum(1 for _, m in all_moves if not m.blocked)
    if args.check and pending:
        print(f"\ncheck: {pending} problems outside their band", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
