#!/usr/bin/env python3
"""Test kit runner for Codeforces 1520F1 Guess the K-th Zero (Easy version), an interactive problem.

scripts/run_cpp_tests.py compares output files, which cannot work here: the solution's output depends
on the judge's replies. This script plays the judge instead. It builds

    guessthekthzero.cpp                            the solution (with sanitizers, like run_cpp_tests.py)
    templates/advanced/local-interactor.cpp        the judge: holds the hidden array, answers "? l r",
                                                   allows 20 queries, checks "! x"
    guessthekthzero.gen.cpp                        `./gen <seed> [small|edge|max]` prints a judge test

and joins the solution and the interactor with two pipes for every test:

    guessthekthzero.tests/*.txt    fixed tests ("n k", then the hidden 0/1 string)
    edge cases 1, 2, ...           until the generator exits with code 3
    small seeds 1..--rounds        (default 100)
    max seeds 1..--max             (default 0) with an -O2 build, timed against --time-limit (1 s)

A test passes when the interactor accepts (exit 0: right position within 20 queries) and the
solution exits 0 without sanitizer errors. The most queries used in any test is printed.

Usage:
    python3 solutions/advanced/interactive-problems/guessthekthzero.run.py
    python3 solutions/advanced/interactive-problems/guessthekthzero.run.py --max 3
"""

from __future__ import annotations

import argparse
import os
import re
import shutil
import subprocess
import sys
import tempfile
import time
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[2]
SOLUTION = HERE / "guessthekthzero.cpp"
GENERATOR = HERE / "guessthekthzero.gen.cpp"
INTERACTOR = ROOT / "templates" / "advanced" / "local-interactor.cpp"
TESTS = HERE / "guessthekthzero.tests"
SANITIZE = ["-std=c++17", "-O1", "-g", "-fsanitize=address,undefined", "-fno-sanitize-recover=undefined", "-fno-omit-frame-pointer"]
FAST = ["-std=c++17", "-O2"]


def build(cxx: str, flags: list[str], src: Path, out: Path) -> None:
    proc = subprocess.run([cxx, *flags, str(src), "-o", str(out)], capture_output=True, text=True, check=False)
    if proc.returncode != 0:
        sys.exit(f"compile failed: {src.relative_to(ROOT)}\n{proc.stderr[-1500:]}")


def interact(sol: Path, judge: Path, test: Path, timeout: float) -> tuple[str | None, int, float]:
    """Run one test. Returns (failure or None, queries used, seconds)."""
    sol_to_judge_r, sol_to_judge_w = os.pipe()
    judge_to_sol_r, judge_to_sol_w = os.pipe()
    start = time.perf_counter()
    s = subprocess.Popen([str(sol)], stdin=judge_to_sol_r, stdout=sol_to_judge_w, stderr=subprocess.PIPE)
    j = subprocess.Popen([str(judge), str(test)], stdin=sol_to_judge_r, stdout=judge_to_sol_w, stderr=subprocess.PIPE)
    for fd in (sol_to_judge_r, sol_to_judge_w, judge_to_sol_r, judge_to_sol_w):
        os.close(fd)
    try:
        j_err = j.communicate(timeout=timeout)[1].decode(errors="replace")
        s_err = s.communicate(timeout=timeout)[1].decode(errors="replace")
    except subprocess.TimeoutExpired:
        s.kill(), j.kill()
        s.communicate(), j.communicate()
        return f"no verdict after {timeout:.0f} s (deadlock: a query not flushed?)", 0, timeout
    elapsed = time.perf_counter() - start
    m = re.search(r"(\d+) queries", j_err)
    queries = int(m.group(1)) if m else 0
    if j.returncode != 0:
        return f"interactor exit {j.returncode} (1 wrong answer, 2 protocol error): {j_err.strip()[-400:]}", queries, elapsed
    if s.returncode != 0 or "runtime error" in s_err:
        return f"solution exit {s.returncode}: {s_err.strip()[-600:]}", queries, elapsed
    return None, queries, elapsed


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--rounds", type=int, default=100, help="small random seeds (default 100)")
    parser.add_argument("--max", type=int, default=0, metavar="N", help="also run N max-size seeds with an -O2 build, timed")
    parser.add_argument("--time-limit", type=float, default=1.0, help="seconds per max run (default 1, the judge's limit)")
    args = parser.parse_args()
    cxx = os.environ.get("CXX", "g++")

    work = Path(tempfile.mkdtemp(prefix="interactive-"))
    try:
        sol, fast, judge, gen = (work / name for name in ("sol", "sol-O2", "interactor", "gen"))
        build(cxx, SANITIZE, SOLUTION, sol)
        build(cxx, FAST, INTERACTOR, judge)
        build(cxx, FAST, GENERATOR, gen)
        if args.max:
            build(cxx, FAST, SOLUTION, fast)

        cases: list[tuple[str, Path, Path, str]] = []  # (label, binary, test file, reproduce hint)
        for t in sorted(TESTS.glob("*.txt")):
            cases.append((f"fixed {t.name}", sol, t, f"{t.relative_to(ROOT)}"))
        modes = [("edge", k) for k in range(1, 1001)] + [("small", k) for k in range(1, args.rounds + 1)]
        modes += [("max", k) for k in range(1, args.max + 1)]
        most, edges, times, edges_done = 0, 0, [], False
        for label, binary, test, hint in cases:
            fail, q, _ = interact(binary, judge, test, 20)
            most = max(most, q)
            if fail:
                print(f"FAIL {label} ({hint}): {fail}")
                return 1
        for mode, seed in modes:
            if mode == "edge" and edges_done:
                continue
            test = work / f"{mode}{seed}.txt"
            with test.open("wb") as f:
                g = subprocess.run([str(gen), str(seed), mode], stdout=f, check=False)
            if mode == "edge" and g.returncode == 3:
                edges_done = True
                continue
            if g.returncode != 0:
                print(f"FAIL generator {seed} {mode}: exit {g.returncode}")
                return 1
            edges += mode == "edge"
            fail, q, elapsed = interact(fast if mode == "max" else sol, judge, test, 20)
            most = max(most, q)
            if mode == "max":
                times.append(elapsed)
                if not fail and elapsed > args.time_limit:
                    fail = f"time {elapsed:.2f} s > limit {args.time_limit} s"
            if fail:
                rel = GENERATOR.relative_to(ROOT)
                print(f"FAIL {mode} seed {seed}: {fail}\n"
                      f"reproduce: g++ -std=c++17 -O2 -o gen {rel} && ./gen {seed} {mode} > test.txt, then\n"
                      f"           mkfifo pipe; ./sol < pipe | ./interactor test.txt -v > pipe")
                return 1
            test.unlink()
        summary = f"ok: {len(cases)} fixed, {edges} edge, {args.rounds} small"
        if times:
            summary += f", {len(times)} max (-O2: " + ", ".join(f"{t:.2f}" for t in times) + " s)"
        print(summary + f"; most queries used: {most} of 20")
        return 0
    finally:
        shutil.rmtree(work, ignore_errors=True)


if __name__ == "__main__":
    sys.exit(main())
