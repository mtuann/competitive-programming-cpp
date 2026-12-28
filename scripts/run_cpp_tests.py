#!/usr/bin/env python3
"""Compile every C++ file and run sample tests for solutions.

Every file, the test helpers included, is compiled with -Wall -Wextra. A warning is printed as "WARN <file>" and does
not fail the run; with --werror (GCC only) it does.
solutions/**/variants/ holds the second approaches shown on the notes: they are tested like the main solutions.

Layout for tests:

    solutions/<area>/<topic>/<name>.cpp
    solutions/<area>/<topic>/<name>.tests/<k>.in
    solutions/<area>/<topic>/<name>.tests/<k>.out   (optional)

A test with a `.out` file is compared token by token (whitespace-insensitive), or, when the
solution has a `<name>.check.cpp`, judged by `./check <k>.in <solution-output> <k>.out`.
A test without `.out` is "run-only": it must exit 0 without sanitizer errors.
Problems that accept several valid answers need the checker; a run-only test checks nothing.
Templates may have the same `<name>.tests/` folder.

Stress tests for templates (and solutions):

    templates/<area>/<name>.cpp
    templates/<area>/<name>.test.cpp

A `.test.cpp` file includes the code under test with its demo `main` renamed, then checks it
against a brute force on many random inputs and exits non-zero (e.g. via assert) on a mismatch:

    #define main template_demo_main
    #include "fenwick-point-prefix.cpp"
    #undef main
    int main() { /* random checks vs brute force */ }

It is compiled with sanitizers and run like any other test.

Random tests for solutions (C++ generator + brute force):

    solutions/<area>/<topic>/<name>.cpp          the solution
    solutions/<area>/<topic>/<name>.brute.cpp    an obviously-correct slow solution
    solutions/<area>/<topic>/<name>.gen.cpp      `./gen <seed> [small|edge|max]` prints one input:
                                                   small  a random small input (default)
                                                   edge   the <seed>-th fixed edge case; exit code 3
                                                          when there is no such case
                                                   max    an input at the problem's real limits
    solutions/<area>/<topic>/<name>.check.cpp    optional: `./check <in> <sol-out> <brute-out>` exits 0
                                                 when the solution's output is acceptable (for
                                                 problems with several valid answers); <brute-out>
                                                 is empty for max tests
    solutions/<area>/<topic>/<name>.interactor.cpp  interactive problems: `./interactor <test-file>`
                                                 plays the judge, talking to the solution through two
                                                 pipes; exit 0 = accepted. Tests are the judge test
                                                 files in <name>.tests/ (*.txt or *.in), then the
                                                 generator's edge cases and small seeds (no brute force).

The default run compares the solution with the brute force on every edge case, then on small seeds
1..N (`--stress-rounds`, default 100), token by token (or with the checker). The first failing input
is printed with a one-line command that reproduces it. Generated inputs live only in a temp dir.

`--max N` also builds each solution with -O2 and no sanitizers and runs it on max seeds 1..N: a run
fails on a crash, a non-zero exit, empty output, a checker rejection, or a time over `--time-limit`
(default 2 s). The brute force is not run on max inputs. Contest-side equivalent: scripts/stress.sh.

Usage:
    python3 scripts/run_cpp_tests.py                  # everything
    python3 scripts/run_cpp_tests.py solutions/graphs # a subtree or single files
    python3 scripts/run_cpp_tests.py solutions/foundations --max 3
    CXX=g++-16 python3 scripts/run_cpp_tests.py --no-sanitize
    python3 scripts/run_cpp_tests.py --shard 2/6     # every 6th file from the 2nd (a full CI run has 6 shards)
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
from concurrent.futures import ThreadPoolExecutor
from dataclasses import dataclass, field
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DEFAULT_TARGETS = ["templates", "solutions"]
BASE_FLAGS = ["-std=c++17", "-O1", "-Wall", "-Wextra"]
SANITIZE_FLAGS = ["-g", "-fsanitize=address,undefined", "-fno-sanitize-recover=undefined", "-fno-omit-frame-pointer"]
GCC_ONLY_MARKERS = ("ext/pb_ds/",)
RUN_TIMEOUT_SECONDS = 20
HELPER_SUFFIXES = (".brute.cpp", ".gen.cpp", ".check.cpp", ".interactor.cpp")
MAX_FLAGS = ["-std=c++17", "-O2"]
EDGE_CASE_CAP = 1000  # a generator that never exits 3 in edge mode is a bug


@dataclass
class Result:
    source: Path
    status: str = "ok"  # ok | compile-fail | test-fail | skipped
    detail: list[str] = field(default_factory=list)
    warnings: list[str] = field(default_factory=list)  # compiler output of a successful compile
    tests_run: int = 0
    edge_cases: int = 0
    max_times: list[float] = field(default_factory=list)


def compiler_is_clang(cxx: str) -> bool:
    try:
        out = subprocess.run([cxx, "--version"], capture_output=True, text=True, check=False).stdout
    except FileNotFoundError:
        sys.exit(f"compiler not found: {cxx}")
    return "clang" in out.lower()


def collect_sources(targets: list[str]) -> list[Path]:
    sources: list[Path] = []
    for target in targets:
        path = (ROOT / target).resolve()
        if path.is_file() and path.suffix == ".cpp":
            sources.append(path)
        elif path.is_dir():
            # variants/ are second approaches shown on the notes: tested like the main file.
            sources.extend(sorted(p for p in path.rglob("*.cpp") if not p.name.endswith(HELPER_SUFFIXES)))
        else:
            sys.exit(f"not a .cpp file or directory: {target}")
    return sources


def tokens(text: str) -> list[str]:
    return text.split()


def run_binary(binary: Path, data: bytes, timeout: int) -> subprocess.CompletedProcess:
    return subprocess.run([str(binary)], input=data, capture_output=True, timeout=timeout, check=False)


def run_helper(cmd: list[str], what: str, result: Result, timeout: float | None = None, **kwargs) -> subprocess.CompletedProcess | None:
    """Run a generator or a checker. One that does not stop fails its own kit (None), not the whole run."""
    timeout = timeout or RUN_TIMEOUT_SECONDS
    try:
        return subprocess.run(cmd, timeout=timeout, check=False, **kwargs)
    except subprocess.TimeoutExpired:
        result.status = "test-fail"
        result.detail.append(f"{what}: timeout after {timeout} s")
        return None


def helper_paths(source: Path) -> tuple[Path, Path, Path]:
    stem = source.with_suffix("")
    return tuple(stem.with_name(stem.name + suffix) for suffix in (".brute.cpp", ".gen.cpp", ".check.cpp"))  # type: ignore[return-value]


def interactor_path(source: Path) -> Path:
    return source.with_name(source.stem + ".interactor.cpp")


def interact(sol: Path, judge: Path, test: Path, timeout: float) -> tuple[str | None, float]:
    """Join the solution and the interactor with two pipes. Returns (failure or None, seconds)."""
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
        return f"no verdict after {timeout:.0f} s (deadlock: a query not flushed?)", timeout
    elapsed = time.perf_counter() - start
    if j.returncode != 0:
        return f"interactor exit {j.returncode}: {j_err.strip()[-400:]}", elapsed
    if s.returncode != 0 or "runtime error" in s_err:
        return f"solution exit {s.returncode}: {s_err.strip()[-600:]}", elapsed
    return None, elapsed


def interactive_check(source: Path, binary: Path, cxx: str, flags: list[str], workdir: Path, rounds: int, result: Result) -> None:
    """An interactive solution: <name>.interactor.cpp plays the judge (`./interactor <test-file>`, exit 0 =
    accepted). Tests: <name>.tests/*.txt or *.in (judge test files), then <name>.gen.cpp edge cases and
    `rounds` small seeds if the generator exists."""
    base = workdir / str(source.relative_to(ROOT)).replace(os.sep, "__")
    judge, gen = Path(f"{base}.interactor.bin"), Path(f"{base}.gen.bin")
    helper_flags = [f for f in flags if f not in SANITIZE_FLAGS] + ["-O2"]  # same warnings, no sanitizers
    if not compile_helper(cxx, helper_flags, interactor_path(source), judge, result):
        return
    gen_src = helper_paths(source)[1]
    if gen_src.exists() and not compile_helper(cxx, helper_flags, gen_src, gen, result):
        return
    tests_dir = source.with_suffix(".tests")
    fixed = sorted(tests_dir.glob("*.txt")) + sorted(tests_dir.glob("*.in")) if tests_dir.is_dir() else []
    for t in fixed:
        result.tests_run += 1
        fail, _ = interact(binary, judge, t, RUN_TIMEOUT_SECONDS)
        if fail:
            result.status = "test-fail"
            result.detail.append(f"{t.relative_to(ROOT)}: {fail}")
            return
    if not gen.exists():
        return
    modes = [("edge", k) for k in range(1, EDGE_CASE_CAP + 1)] + [("small", k) for k in range(1, rounds + 1)]
    for mode, seed in modes:
        test = Path(f"{base}.{mode}{seed}.txt")
        with test.open("wb") as f:
            g = run_helper([str(gen), str(seed), mode], f"{gen_src.name} {seed} {mode}", result, stdout=f)
        if g is None:
            return
        if mode == "edge" and g.returncode == 3:
            modes = [m for m in modes if m[0] != "edge"]
            continue
        if g.returncode != 0:
            result.status = "test-fail"
            result.detail.append(f"{gen_src.name} {seed} {mode}: exit {g.returncode}")
            return
        result.tests_run += 1
        result.edge_cases += mode == "edge"
        fail, _ = interact(binary, judge, test, RUN_TIMEOUT_SECONDS)
        test.unlink(missing_ok=True)
        if fail:
            result.status = "test-fail"
            result.detail.append(f"{mode} seed {seed} ({reproduce_hint(gen_src, seed, mode)}): {fail}")
            return


def interactive_max(source: Path, cxx: str, workdir: Path, count: int, time_limit: float, result: Result) -> None:
    base = workdir / str(source.relative_to(ROOT)).replace(os.sep, "__")
    judge, gen, fast = Path(f"{base}.interactor.bin"), Path(f"{base}.gen.bin"), Path(f"{base}.O2.bin")
    if not (judge.exists() and gen.exists()) or not compile_helper(cxx, MAX_FLAGS, source, fast, result):
        return
    for seed in range(1, count + 1):
        test = Path(f"{base}.max{seed}.txt")
        with test.open("wb") as f:
            g = run_helper([str(gen), str(seed), "max"], f"{helper_paths(source)[1].name} {seed} max", result, RUN_TIMEOUT_SECONDS * 3, stdout=f)
        if g is None:
            return
        if g.returncode != 0:
            result.status = "test-fail"
            result.detail.append(f"{helper_paths(source)[1].name} {seed} max: exit {g.returncode}")
            return
        fail, elapsed = interact(fast, judge, test, max(time_limit * 5, 10))
        test.unlink(missing_ok=True)
        result.tests_run += 1
        result.max_times.append(elapsed)
        if not fail and elapsed > time_limit:
            fail = f"time {elapsed:.2f} s > limit {time_limit} s"
        if fail:
            result.status = "test-fail"
            result.detail.append(f"max seed {seed} ({reproduce_hint(helper_paths(source)[1], seed, 'max')}): {fail}")
            return


def compile_helper(cxx: str, flags: list[str], src: Path, out: Path, result: Result) -> bool:
    proc = subprocess.run([cxx, *flags, str(src), "-o", str(out)], capture_output=True, text=True, check=False)
    if proc.returncode != 0:
        result.status = "compile-fail"
        result.detail.append(f"{src.name}:\n{proc.stderr.strip()[-1500:]}")
        return False
    if "warning:" in proc.stderr:
        result.warnings.append(f"{src.name}:\n{proc.stderr.strip()[:1500]}")
    return True


def reproduce_hint(gen: Path, seed: int, mode: str) -> str:
    return f"reproduce: g++ -std=c++17 -O2 -o gen {gen.relative_to(ROOT)} && ./gen {seed} {mode} > in.txt"


def stress(source: Path, binary: Path, cxx: str, flags: list[str], workdir: Path, rounds: int, result: Result) -> None:
    """Compare the solution with <name>.brute.cpp on small seeds and on every edge case of <name>.gen.cpp."""
    brute_src, gen_src, check_src = helper_paths(source)
    if not (brute_src.exists() and gen_src.exists()):
        return
    base = workdir / str(source.relative_to(ROOT)).replace(os.sep, "__")
    brute_bin, gen_bin, check_bin = (Path(f"{base}.{kind}.bin") for kind in ("brute", "gen", "check"))
    for src, out in ((brute_src, brute_bin), (gen_src, gen_bin), (check_src, check_bin)):
        if src.exists() and not compile_helper(cxx, flags, src, out, result):
            return

    def one(seed: int, mode: str) -> str | None:
        """Run one generated test. Returns "end" past the last edge case, "fail" on a failure."""
        g = run_helper([str(gen_bin), str(seed), mode], f"{gen_src.name} {seed} {mode}", result, capture_output=True)
        if g is None:
            return "fail"
        if mode == "edge" and g.returncode == 3:
            return "end"
        if g.returncode != 0:
            result.status = "test-fail"
            result.detail.append(f"{gen_src.name} {seed} {mode}: exit {g.returncode}\n{g.stderr.decode(errors='replace')[-800:]}")
            return "fail"
        data = g.stdout
        where = f"{mode} seed {seed} ({reproduce_hint(gen_src, seed, mode)})"
        try:
            sol = run_binary(binary, data, RUN_TIMEOUT_SECONDS)
            ref = run_binary(brute_bin, data, RUN_TIMEOUT_SECONDS)
        except subprocess.TimeoutExpired:
            result.status = "test-fail"
            result.detail.append(f"{where}: timeout\n--- input\n{data.decode(errors='replace')[:600]}")
            return "fail"
        result.tests_run += 1
        problems = []
        for who, p in (("solution", sol), ("brute", ref)):
            err = p.stderr.decode(errors="replace")
            if p.returncode != 0 or "runtime error" in err:
                problems.append(f"{who} exit {p.returncode}: {err.strip()[-600:]}")
        if not problems:
            if check_bin.exists():
                files = []
                for name, content in (("in", data), ("sol", sol.stdout), ("brute", ref.stdout)):
                    f = Path(f"{base}.{mode}{seed}.{name}")
                    f.write_bytes(content)
                    files.append(str(f))
                c = run_helper([str(check_bin), *files], f"{check_src.name}, {where}", result, capture_output=True, text=True)
                if c is None:
                    return "fail"
                if c.returncode != 0:
                    problems.append(f"checker rejected: {(c.stdout + c.stderr).strip()[-600:]}")
            elif tokens(sol.stdout.decode(errors="replace")) != tokens(ref.stdout.decode(errors="replace")):
                problems.append(
                    f"outputs differ\n--- solution\n{sol.stdout.decode(errors='replace')[:400]}\n--- brute\n{ref.stdout.decode(errors='replace')[:400]}"
                )
        if problems:
            result.status = "test-fail"
            result.detail.append(f"{where}:\n" + "\n".join(problems) + f"\n--- input\n{data.decode(errors='replace')[:600]}")
            return "fail"
        return None

    # Edge cases first: they are hand-picked and short, so their failures are the easiest to read.
    for k in range(1, EDGE_CASE_CAP + 2):
        if k > EDGE_CASE_CAP:
            result.status = "test-fail"
            result.detail.append(f"{gen_src.name}: edge mode never exits with code 3")
            return
        outcome = one(k, "edge")
        if outcome == "fail":
            return
        if outcome == "end":
            result.edge_cases = k - 1
            break
    for seed in range(1, rounds + 1):
        if one(seed, "small") == "fail":
            return


def max_check(source: Path, cxx: str, workdir: Path, count: int, time_limit: float, result: Result) -> None:
    """Build the solution with -O2 (no sanitizers) and run it on max-mode inputs, timing each run."""
    _, gen_src, check_src = helper_paths(source)
    base = workdir / str(source.relative_to(ROOT)).replace(os.sep, "__")
    gen_bin, check_bin = Path(f"{base}.gen.bin"), Path(f"{base}.check.bin")
    if not gen_bin.exists() or (check_src.exists() and not check_bin.exists()):
        return  # the default run already failed to build the helpers
    fast_bin = Path(f"{base}.O2.bin")
    if not compile_helper(cxx, MAX_FLAGS, source, fast_bin, result):
        return
    empty = Path(f"{base}.empty")
    empty.write_bytes(b"")
    for seed in range(1, count + 1):
        in_file = Path(f"{base}.max{seed}.in")
        out_file = Path(f"{base}.max{seed}.out")
        with in_file.open("wb") as f:
            g = run_helper([str(gen_bin), str(seed), "max"], f"{gen_src.name} {seed} max", result, RUN_TIMEOUT_SECONDS * 3, stdout=f, stderr=subprocess.PIPE)
        if g is None:
            return
        where = f"max seed {seed} ({reproduce_hint(gen_src, seed, 'max')})"
        if g.returncode != 0:
            result.status = "test-fail"
            result.detail.append(f"{gen_src.name} {seed} max: exit {g.returncode}\n{g.stderr.decode(errors='replace')[-800:]}")
            return
        with in_file.open("rb") as fin, out_file.open("wb") as fout:
            start = time.perf_counter()
            try:
                p = subprocess.run([str(fast_bin)], stdin=fin, stdout=fout, stderr=subprocess.PIPE, timeout=max(time_limit * 5, 10), check=False)
            except subprocess.TimeoutExpired:
                result.status = "test-fail"
                result.detail.append(f"{where}: killed after {max(time_limit * 5, 10):.0f} s (limit {time_limit} s)")
                return
            elapsed = time.perf_counter() - start
        result.tests_run += 1
        result.max_times.append(elapsed)
        problem = None
        if p.returncode != 0:
            problem = f"exit {p.returncode}: {p.stderr.decode(errors='replace').strip()[-600:]}"
        elif not out_file.read_bytes().strip():
            problem = "empty output"
        elif elapsed > time_limit:
            problem = f"time {elapsed:.2f} s > limit {time_limit} s"
        elif check_src.exists():
            c = run_helper([str(check_bin), str(in_file), str(out_file), str(empty)], f"{check_src.name}, {where}", result, RUN_TIMEOUT_SECONDS * 3, capture_output=True, text=True)
            if c is None:
                return
            if c.returncode != 0:
                problem = f"checker rejected: {(c.stdout + c.stderr).strip()[-600:]}"
        in_file.unlink(missing_ok=True)
        out_file.unlink(missing_ok=True)
        if problem:
            result.status = "test-fail"
            result.detail.append(f"{where}: {problem}")
            return


def check_one(source: Path, cxx: str, flags: list[str], clang: bool, workdir: Path, rounds: int = 100) -> Result:
    result = Result(source)
    rel = source.relative_to(ROOT)
    text = source.read_text(encoding="utf-8", errors="replace")
    # A test file that includes a GCC-only template ("pbds-ordered-set.cpp") needs GCC too.
    for local in re.findall(r'#include\s+"([^"]+)"', text):
        included = source.parent / local
        if included.is_file():
            text += included.read_text(encoding="utf-8", errors="replace")
    if clang and any(marker in text for marker in GCC_ONLY_MARKERS):
        result.status = "skipped"
        result.detail.append("needs GCC (policy-based data structures)")
        return result

    binary = workdir / (str(rel).replace(os.sep, "__") + ".bin")
    compile_proc = subprocess.run(
        [cxx, *flags, str(source), "-o", str(binary)],
        capture_output=True,
        text=True,
        check=False,
    )
    if compile_proc.returncode != 0:
        result.status = "compile-fail"
        result.detail.append(compile_proc.stderr.strip()[-2000:])
        return result
    if "warning:" in compile_proc.stderr:
        result.warnings.append(compile_proc.stderr.strip()[:2000])

    if source.name.endswith(".test.cpp"):
        result.tests_run += 1
        try:
            proc = subprocess.run([str(binary)], capture_output=True, timeout=RUN_TIMEOUT_SECONDS * 3, check=False)
        except subprocess.TimeoutExpired:
            result.status = "test-fail"
            result.detail.append(f"stress test timed out after {RUN_TIMEOUT_SECONDS * 3}s")
            return result
        stderr = proc.stderr.decode("utf-8", errors="replace")
        if proc.returncode != 0 or "runtime error" in stderr:
            result.status = "test-fail"
            out = proc.stdout.decode("utf-8", errors="replace")
            result.detail.append(f"stress test: exit {proc.returncode}\n{(out + stderr).strip()[-1500:]}")
        return result

    if interactor_path(source).exists():
        interactive_check(source, binary, cxx, flags, workdir, rounds, result)
        return result

    stress(source, binary, cxx, flags, workdir, rounds, result)
    if result.status != "ok":
        return result

    tests_dir = source.with_suffix(".tests")
    if not tests_dir.is_dir():
        return result

    check_src = helper_paths(source)[2]
    check_bin = workdir / (str(rel).replace(os.sep, "__") + ".check.bin")
    if check_src.exists() and not check_bin.exists() and not compile_helper(cxx, flags, check_src, check_bin, result):
        return result

    for test_in in sorted(tests_dir.glob("*.in")):
        result.tests_run += 1
        expected_path = test_in.with_suffix(".out")
        try:
            proc = subprocess.run(
                [str(binary)],
                stdin=test_in.open("rb"),
                capture_output=True,
                timeout=RUN_TIMEOUT_SECONDS,
                check=False,
            )
        except subprocess.TimeoutExpired:
            result.status = "test-fail"
            result.detail.append(f"{test_in.name}: timeout after {RUN_TIMEOUT_SECONDS}s")
            continue

        stdout = proc.stdout.decode("utf-8", errors="replace")
        stderr = proc.stderr.decode("utf-8", errors="replace")
        if proc.returncode != 0 or "runtime error" in stderr:
            result.status = "test-fail"
            result.detail.append(f"{test_in.name}: exit {proc.returncode}\n{stderr.strip()[-1500:]}")
            continue

        if expected_path.exists() and check_bin.exists():
            # Several answers are valid: the checker judges the output, the .out file is its reference.
            sol_path = workdir / (str(rel).replace(os.sep, "__") + f".{test_in.stem}.sample.sol")
            sol_path.write_bytes(proc.stdout)
            c = run_helper([str(check_bin), str(test_in), str(sol_path), str(expected_path)], f"{check_src.name}, {test_in.name}", result, capture_output=True, text=True)
            if c is not None and c.returncode != 0:
                result.status = "test-fail"
                result.detail.append(f"{test_in.name}: checker rejected: {(c.stdout + c.stderr).strip()[-800:]}")
        elif expected_path.exists():
            expected = expected_path.read_text(encoding="utf-8")
            if tokens(stdout) != tokens(expected):
                result.status = "test-fail"
                result.detail.append(
                    f"{test_in.name}: wrong answer\n--- expected\n{expected.strip()[:800]}\n--- got\n{stdout.strip()[:800]}"
                )
    return result


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("targets", nargs="*", default=DEFAULT_TARGETS, help="files or directories (default: templates solutions)")
    parser.add_argument("--no-sanitize", action="store_true", help="compile without ASan/UBSan")
    parser.add_argument("--werror", action="store_true", help="a compiler warning fails the file (GCC only: the warnings of Clang differ)")
    parser.add_argument("-j", "--jobs", type=int, default=os.cpu_count() or 2)
    parser.add_argument("--stress-rounds", type=int, default=100, help="small random tests per solution with .gen.cpp + .brute.cpp")
    parser.add_argument("--max", type=int, default=0, metavar="N", help="also run N max-limit inputs per solution with a generator (-O2, timed)")
    parser.add_argument("--time-limit", type=float, default=2.0, help="seconds allowed per max-limit run (default 2)")
    parser.add_argument("--shard", metavar="K/N", help="run only files K, K+N, K+2N, ... (1-based) of the sorted list; the N shards together cover every file once")
    args = parser.parse_args()

    cxx = os.environ.get("CXX", "g++")
    clang = compiler_is_clang(cxx)
    flags = BASE_FLAGS + (["-Werror"] if args.werror and not clang else []) + ([] if args.no_sanitize else SANITIZE_FLAGS)
    sources = collect_sources(args.targets)
    if args.shard:
        k, n = (int(x) for x in args.shard.split("/"))
        if not 1 <= k <= n:
            sys.exit(f"--shard {args.shard}: need 1 <= K <= N")
        # Round-robin over the sorted list, so heavy areas are spread over all shards.
        sources = sorted(sources)[k - 1 :: n]
        print(f"shard {k}/{n}: {len(sources)} files")

    workdir = Path(tempfile.mkdtemp(prefix="cpp-check-"))
    try:
        with ThreadPoolExecutor(max_workers=args.jobs) as pool:
            results = list(pool.map(lambda s: check_one(s, cxx, flags, clang, workdir, args.stress_rounds), sources))
        if args.max > 0:
            # One solution at a time, so the timings are not disturbed by parallel compiles and runs.
            for r in results:
                if r.status != "ok":
                    continue
                if interactor_path(r.source).exists():
                    interactive_max(r.source, cxx, workdir, args.max, args.time_limit, r)
                elif all(p.exists() for p in helper_paths(r.source)[:2]):
                    max_check(r.source, cxx, workdir, args.max, args.time_limit, r)
    finally:
        shutil.rmtree(workdir, ignore_errors=True)

    failures = [r for r in results if r.status in ("compile-fail", "test-fail")]
    skipped = [r for r in results if r.status == "skipped"]
    solutions = [r for r in results if r.source.relative_to(ROOT).parts[0] == "solutions"]
    tested = [r for r in solutions if r.tests_run > 0]
    total_tests = sum(r.tests_run for r in results)
    templates = [r for r in results if r.source.relative_to(ROOT).parts[0] == "templates" and not r.source.name.endswith(".test.cpp")]
    stressed = {r.source.name.removesuffix(".test.cpp") for r in results if r.source.name.endswith(".test.cpp")}
    with_gen = [r for r in solutions if all(p.exists() for p in helper_paths(r.source)[:2])]
    interactive = [r for r in solutions if interactor_path(r.source).exists()]

    for r in failures:
        print(f"FAIL [{r.status}] {r.source.relative_to(ROOT)}")
        for line in r.detail:
            print("    " + line.replace("\n", "\n    "))
    for r in results:
        if r.warnings:
            print(f"WARN {r.source.relative_to(ROOT)}")
            for line in r.warnings:
                print("    " + line.replace("\n", "\n    "))
    for r in skipped:
        print(f"SKIP {r.source.relative_to(ROOT)}: {'; '.join(r.detail)}")
    timed = [r for r in results if r.max_times]
    if timed:
        print(f"\nmax-limit runs (-O2, limit {args.time_limit} s):")
        for r in timed:
            times = ", ".join(f"{t:.2f}" for t in r.max_times)
            print(f"  {max(r.max_times):5.2f} s  {r.source.relative_to(ROOT)}  [{times}]")

    print(
        f"\ncompiler: {cxx} ({'clang' if clang else 'gcc'}), sanitizers: {'off' if args.no_sanitize else 'on'}\n"
        f"files: {len(results)}, failed: {len(failures)}, skipped: {len(skipped)}, with compiler warnings: {sum(1 for r in results if r.warnings)}\n"
        f"solutions with sample tests: {len(tested)}/{len(solutions)}, test cases run: {total_tests}\n"
        f"templates with stress tests: {sum(1 for r in templates if r.source.stem in stressed)}/{len(templates)}\n"
        f"solutions with generator + brute force: {len(with_gen)}/{len(solutions)} "
        f"({args.stress_rounds} small seeds each, {sum(r.edge_cases for r in with_gen)} edge cases in total)\n"
        f"interactive solutions (judged by <name>.interactor.cpp): {len(interactive)}"
        + (f"\nmax-limit runs: {sum(len(r.max_times) for r in timed)} on {len(timed)} solutions" if args.max > 0 else "")
    )
    return 1 if failures else 0


if __name__ == "__main__":
    sys.exit(main())
