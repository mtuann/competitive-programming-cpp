#!/usr/bin/env python3
"""Tier drift report (report only, no fixes): the topic page's `## Practice Ladder` (ProblemList Easy / Medium / Hard)
is the only tier source (frame 2026-12-13). This compares the other copies with it, and rated entries with the one
rating rule (web/src/lib/page-structure.json `tierRule`, scripts/tier_rule.py).

Rules (`tiers/<rule>`):
  note-difficulty   a problem note's `Difficulty:` differs from the tier of its problem on the topic page
  note-missing      a note whose problem is on no topic ProblemList (so it has no tier source)
  pool-difficulty   data/external-problem-pools.json `difficulty` differs from the topic tier of the same URL
                    (easy-medium fits Easy or Medium, medium-hard Medium or Hard, very-hard Hard; theory is skipped)
  rating-tier       a ProblemList entry with `rating` (Codeforces) sits in another tier than the rule gives
                    (a motivating problem the rule puts in Medium may lead the Easy list and is skipped; a Hard one stays Hard)

Tiers are per topic: a note is compared with the topic whose path ends with its ladder folder name, a pool entry
with the topic whose path ends with its pool key's last part (pool entries of problems the topic does not list are
skipped). A problem is matched by its URL (a note by its Original URL or by a ProblemList link to the note itself).
EN pages only (VI mirrors EN).

Usage:
    python3 scripts/consistency/check_tiers.py              # -> findings/tiers.jsonl, counts per rule
    python3 scripts/consistency/check_tiers.py --stdout
    python3 scripts/consistency/check_tiers.py --out FILE
"""
from __future__ import annotations

import argparse
import json
import posixpath
import re
import sys
from collections import Counter, defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "scripts"))
from tier_rule import tier as rule_tier  # noqa: E402
sys.path.insert(0, str(Path(__file__).resolve().parent))
from common import FINDINGS  # noqa: E402

DOCS = ROOT / "web/src/content/docs"
POOLS = ROOT / "data/external-problem-pools.json"
DEFAULT_OUT = FINDINGS / "tiers.jsonl"
PL = re.compile(r'<ProblemList\s+title="(Easy|Medium|Hard)"\s+problems=\{\[(.*?)\]\}\s*/>', re.S)
ENTRY = re.compile(r"\{[^{}]*?\burl:\s*'([^']+)'[^{}]*\}")
RATING = re.compile(r"\brating:\s*(\d+)")
JUDGE = re.compile(r"\bjudge:\s*'([^']+)'")
POOL_OK = {"easy": {"Easy"}, "easy-medium": {"Easy", "Medium"}, "medium": {"Medium"}, "medium-hard": {"Medium", "Hard"},
           "hard": {"Hard"}, "very-hard": {"Hard"}}


def finding(rel, line, rule, msg, sev="review", sugg=""):
    return {"file": rel, "line": line, "check": f"tiers/{rule}", "severity": sev, "message": msg, "suggestion": sugg}


def norm_url(u: str) -> str:
    u = u.strip().split("#")[0].rstrip("/")
    u = re.sub(r"^https?://(www\.)?", "", u)
    return u.lower()


def page_url(path: Path) -> str:
    rel = path.relative_to(DOCS).with_suffix("").as_posix()
    return "/" + (rel[: -len("/index")] if rel.endswith("/index") else rel) + "/"


def topic_lists():
    """url key -> list of (topic route, tier, file, line, rating, judge)."""
    out = defaultdict(list)
    for f in sorted((DOCS / "topics").rglob("*.mdx")):
        src = f.read_text(encoding="utf-8")
        route = f.relative_to(DOCS).with_suffix("").as_posix()
        for m in PL.finditer(src):
            tier = m.group(1)
            for e in ENTRY.finditer(m.group(2)):
                url = e.group(1)
                if not url.startswith("http"):  # relative link to a note
                    url = "site:" + posixpath.normpath(posixpath.join(page_url(f), url.split("#")[0])).strip("/")
                line = src.count("\n", 0, m.start(2) + e.start()) + 1
                r = RATING.search(e.group(0))
                j = JUDGE.search(e.group(0))
                out[norm_url(url)].append((route, tier, f, line, int(r.group(1)) if r else None, j.group(1) if j else ""))
    return out


def pick(cands, leaf: str):
    """The entry of the topic whose last path part is `leaf` (tiers are per topic), else None."""
    for c in cands:
        if c[0].split("/")[-1] == leaf:
            return c
    return None


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    ap.add_argument("--stdout", action="store_true", help="print findings instead of writing --out")
    ap.add_argument("--out", default=str(DEFAULT_OUT))
    a = ap.parse_args()
    lists = topic_lists()
    out = []
    # rating vs tier
    for key, cands in lists.items():
        for route, tier, f, line, rating, judge in cands:
            if rating is not None:
                want = rule_tier("Codeforces" if judge in ("", "Codeforces", "Codeforces Gym") else judge, rating)
                motivating = "note: 'the motivating problem" in f.read_text(encoding="utf-8").split("\n")[line - 1]
                if motivating and tier == "Easy" and want == "Medium":
                    continue  # a Medium motivating problem may lead the Easy list (teacher decision 2026-12-13)
                if want and want != tier:
                    out.append(finding(f.relative_to(ROOT).as_posix(), line, "rating-tier",
                                       f"{judge or 'rated'} entry rated {rating} is in {tier}; the rule gives {want}", sugg=want))
    # notes
    for f in sorted((DOCS / "practice/ladders").rglob("*.mdx")):
        parts = f.relative_to(DOCS / "practice/ladders").with_suffix("").parts
        if len(parts) < 3:
            continue
        src = f.read_text(encoding="utf-8")
        d = re.search(r"(?m)^- Difficulty:\s*`([^`]+)`", src)
        if not d:
            continue
        line = src.count("\n", 0, d.start()) + 1
        u = re.search(r"(?m)^- Original URL:\s*\[?(https?://[^\]\s)]+)", src)
        keys = ([norm_url(u.group(1))] if u else []) + [norm_url("site:" + f.relative_to(DOCS).with_suffix("").as_posix())]
        cands = [c for k in keys for c in lists.get(k, [])]
        rel = f.relative_to(ROOT).as_posix()
        own = pick(cands, parts[-2]) if cands else None
        if own is None:
            where = f" (listed on {', '.join(sorted({c[0] for c in cands}))})" if cands else ""
            out.append(finding(rel, line, "note-missing", f"the note's problem is not on the ProblemList of topic '{parts[-2]}'{where}"))
            continue
        route, tier, tf, tline, _, _ = own
        if d.group(1).strip().lower() != tier.lower():
            out.append(finding(rel, line, "note-difficulty",
                               f"Difficulty `{d.group(1)}` but {route} lists it in {tier} (line {tline})", sugg=f"`{tier.lower()}`"))
    # pools
    if POOLS.exists():
        pools = json.loads(POOLS.read_text(encoding="utf-8"))
        raw = POOLS.read_text(encoding="utf-8").split("\n")
        for slug, rows in pools.items():
            rows = rows if isinstance(rows, list) else rows.get("problems", [])
            for p in rows:
                diff = (p.get("difficulty") or "").lower()
                if diff not in POOL_OK:
                    continue
                cands = lists.get(norm_url(p.get("url", "")), [])
                own = pick(cands, slug.split("/")[-1]) if cands else None
                if own is None:
                    continue
                route, tier, *_ = own
                if tier not in POOL_OK[diff]:
                    ln = next((i + 1 for i, s in enumerate(raw) if p.get("url", "\0") in s), 0)
                    out.append(finding("data/external-problem-pools.json", ln, "pool-difficulty",
                                       f"{slug}: {p.get('title')!r} difficulty {diff!r} but {route} lists it in {tier}",
                                       sugg=tier.lower()))
    out.sort(key=lambda x: (x["file"], x["line"], x["check"]))
    if a.stdout:
        for x in out:
            print(json.dumps(x, ensure_ascii=False))
    else:
        Path(a.out).parent.mkdir(parents=True, exist_ok=True)
        Path(a.out).write_text("".join(json.dumps(x, ensure_ascii=False) + "\n" for x in out))
    c = Counter(x["check"] for x in out)
    for k, v in sorted(c.items()):
        print(f"  {k}: {v}", file=sys.stderr)
    print(f"{len(out)} findings", file=sys.stderr)
    return 0


if __name__ == "__main__":
    sys.exit(main())
