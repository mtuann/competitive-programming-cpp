#!/usr/bin/env python3
"""Merge a topic-mapping batch into data/contests/<series>.json.

A batch is a JSON file {"mappings": {problem_id: [topic record, ...]}, ...} as written by the mapping agents
(other keys such as "notes" and "gaps" are ignored here). An optional "no_topic" {problem_id: reason} gives the reason
a task stays without a topic; a task that gets topics loses its reason. A topic record is
{"slug", "source", "ref", "quote", "checked", "date"}; see contests/index.mdx for the rules.

Tasks already checked by the teacher are never overwritten. Every other task in the batch takes the batch's list
(an empty list clears it). Slugs that are not topic pages are rejected.

Usage:
    python3 scripts/contests/apply_topics.py ioi batch.json [--dry-run]
"""
from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
SOURCES = {"editorial", "archive-editorial", "guide", "repo", "vnoi-wiki", "vnoi-tags", "vnoj-editorial"}


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("series")
    ap.add_argument("batch", type=Path)
    ap.add_argument("--dry-run", action="store_true")
    args = ap.parse_args()

    path = ROOT / "data" / "contests" / f"{args.series}.json"
    data = json.loads(path.read_text(encoding="utf-8"))
    slugs = set(json.loads((ROOT / "data" / "topic-resources.json").read_text(encoding="utf-8")))
    raw = json.loads(args.batch.read_text(encoding="utf-8"))
    batch, reasons = raw["mappings"], raw.get("no_topic", {})
    by_id = {p["id"]: p for p in data["problems"]}

    errors, changed, kept = [], 0, 0
    for pid, topics in batch.items():
        if pid not in by_id:
            errors.append(f"{pid}: not in {path.name}")
            continue
        if len(topics) > 3:
            errors.append(f"{pid}: more than three topics")
        for t in topics:
            if t.get("slug") not in slugs:
                errors.append(f"{pid}: unknown slug {t.get('slug')!r}")
            if t.get("source") not in SOURCES:
                errors.append(f"{pid}: bad source {t.get('source')!r}")
            if t.get("source") in ("editorial", "archive-editorial", "vnoj-editorial") and not (t.get("ref") and t.get("quote")):
                errors.append(f"{pid}: editorial topic without ref/quote")
    for pid, reason in reasons.items():
        if pid not in by_id or batch.get(pid) or not isinstance(reason, str) or not reason:
            errors.append(f"{pid}: no_topic needs a known task with no topics and a reason")
    if errors:
        print("\n".join(errors), file=sys.stderr)
        return 1

    for pid, topics in batch.items():
        p = by_id[pid]
        if any(t.get("checked") == "teacher" for t in p.get("topics", [])):
            kept += 1
            continue
        keys = ("slug", "source", "ref", "quote", "checked", "date")
        new = [{k: t[k] for k in keys if t.get(k)} for t in topics]
        if new != p.get("topics", []):
            p["topics"] = new
            changed += 1
        if new:
            p.pop("no_topic", None)
    for pid, reason in reasons.items():
        if not by_id[pid].get("topics"):
            by_id[pid]["no_topic"] = reason
    print(f"{args.series}: {changed} tasks changed, {kept} kept (teacher-checked), "
          f"{sum(1 for p in data['problems'] if p.get('topics'))}/{len(data['problems'])} with a topic")
    if not args.dry_run:
        path.write_text(json.dumps(data, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    return 0


if __name__ == "__main__":
    sys.exit(main())
