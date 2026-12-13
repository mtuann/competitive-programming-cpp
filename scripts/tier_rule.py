#!/usr/bin/env python3
"""The one rating -> tier rule, read from web/src/lib/page-structure.json `tierRule`.

Imported by scripts/normalize_tiers.py, scripts/generate_problem_catalog.py (normalize_difficulty) and
scripts/consistency/check_tiers.py. Run alone to print the bands.

    tier("Codeforces", 1500)  -> "Medium"
    tier("Luogu", 0)          -> None   (unrated)
    tier("CSES", 1500)        -> None   (no band: set by hand)

Usage:
    python3 scripts/tier_rule.py            # print the bands
"""
from __future__ import annotations

import json
import sys
from functools import lru_cache
from pathlib import Path

STRUCTURE = Path(__file__).resolve().parents[1] / "web" / "src" / "lib" / "page-structure.json"
TIERS = ("Easy", "Medium", "Hard")


@lru_cache(maxsize=1)
def bands() -> dict[str, dict]:
    return json.loads(STRUCTURE.read_text(encoding="utf-8"))["tierRule"]["bands"]


def tier(judge: str, value: float | int | None) -> str | None:
    """Easy / Medium / Hard for a judge's difficulty number, or None (no band for that judge, no value, unrated)."""
    b = bands().get(judge)
    if b is None or value is None:
        return None
    if "unrated" in b and value == b["unrated"]:
        return None
    if value < b["mediumFrom"]:
        return "Easy"
    if value < b["hardFrom"]:
        return "Medium"
    return "Hard"


def main() -> int:
    for judge, b in bands().items():
        print(f"{judge:12} Easy < {b['mediumFrom']} <= Medium < {b['hardFrom']} <= Hard   ({b.get('scale', '')})")
    return 0


if __name__ == "__main__":
    sys.exit(main())
