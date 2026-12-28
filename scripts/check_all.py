#!/usr/bin/env python3
"""Run every fast repo check in one command: the list CI runs (pages.yml, web-check.yml) and contributors run by hand.

    python3 scripts/check_all.py               # about half a minute
    python3 scripts/check_all.py --cpp         # also compile and test the C++ files changed since main
    python3 scripts/check_all.py --skip catalog

Prints one OK / FAIL line per check, with the output of the failed ones, and exits with status 1 if any failed. A later
check still runs after a failure. The checks of the site itself (`npm run check:mdx`, `npm run check`, `npx vitest run`,
`npm run build` in web/) need Node and are not part of this script.

Note: `catalog` regenerates the catalogs in data/ and fails when that changes a file that is not committed yet.
"""
from __future__ import annotations

import argparse
import os
import subprocess
import sys
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]

# name, arguments of python3, what it protects
CHECKS = [
    ("topics", ["scripts/lint_topics.py", "--strict"], "levels, prerequisites, structure of the topic pages"),
    ("sidebar", ["scripts/build_sidebar.py", "--check"], "the generated sidebar groups"),
    ("catalog", ["scripts/generate_problem_catalog.py", "--check"], "problem data, generated catalogs, ladder summaries"),
    ("notes", ["scripts/lint_notes.py", "--strict"], "metadata, sections and hints of the solved notes"),
    ("ladders", ["scripts/consistency/build_ladders.py", "--check"], "ladder pages match their topics"),
    ("hubs", ["scripts/consistency/check_hubs.py", "--stdout"], "hub pages only route"),
    ("areas", ["scripts/consistency/areas.py"], "levels.json places every topic in an area"),
    ("tests", ["-m", "unittest", "discover", "-s", "tests", "-p", "test_*.py"], "unit tests of the scripts"),
]


def run(name: str, args: list[str]) -> bool:
    start = time.perf_counter()
    p = subprocess.run([sys.executable, *args], cwd=ROOT, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True)
    print(f"{'OK  ' if p.returncode == 0 else 'FAIL'} {name:<8} {time.perf_counter() - start:5.1f} s  python3 {' '.join(args)}", flush=True)
    if p.returncode != 0:
        print("    " + p.stdout.strip().replace("\n", "\n    "), flush=True)
    return p.returncode == 0


def cpp_args(base: str) -> list[str] | None:
    """Arguments of run_cpp_tests.py for the committed changes since `base`; None when there is nothing to test."""
    merge_base = subprocess.run(["git", "merge-base", base, "HEAD"], cwd=ROOT, capture_output=True, text=True).stdout.strip()
    p = subprocess.run([sys.executable, "scripts/cpp_changed_targets.py", merge_base or "0", "HEAD"], cwd=ROOT, capture_output=True, text=True)
    targets = p.stdout.split()
    if p.returncode != 0 or targets == ["FULL"]:
        targets = ["templates", "solutions"]
    return ["scripts/run_cpp_tests.py", *targets] if targets else None


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--skip", nargs="+", default=[], choices=[c[0] for c in CHECKS], help="checks to leave out")
    ap.add_argument("--cpp", action="store_true", help="also run scripts/run_cpp_tests.py on the C++ files changed since --base")
    ap.add_argument("--base", default="origin/main", help="git revision the --cpp changes are counted from (default origin/main)")
    a = ap.parse_args()
    failed = [name for name, args, _ in CHECKS if name not in a.skip and not run(name, args)]
    if a.cpp:
        args = cpp_args(a.base)
        if args is None:
            print("OK   cpp      no committed C++ change")
        elif not run("cpp", args):
            failed.append("cpp")
    print(f"{len(failed)} failed: {', '.join(failed)}" if failed else "all checks passed")
    if failed and os.environ.get("GITHUB_ACTIONS"):
        print(f"::error title=check_all failed::{', '.join(failed)}")
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main())
