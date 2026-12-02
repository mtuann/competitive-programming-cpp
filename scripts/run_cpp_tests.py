#!/usr/bin/env python3
"""Compile every C++ file and run sample tests for solutions.

Layout for tests:

    solutions/<area>/<topic>/<name>.cpp
    solutions/<area>/<topic>/<name>.tests/<k>.in
    solutions/<area>/<topic>/<name>.tests/<k>.out   (optional)

A test with a `.out` file is compared token by token (whitespace-insensitive).
A test without `.out` is "run-only": it must exit 0 without sanitizer errors.
Use run-only tests for problems that accept several valid answers.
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

Random tests for solutions (generator + brute force):

    solutions/<area>/<topic>/<name>.cpp          the solution
    solutions/<area>/<topic>/<name>.brute.cpp    an obviously-correct slow solution
    solutions/<area>/<topic>/<name>.gen.py       `python3 <name>.gen.py <seed>` prints one small random input
    solutions/<area>/<topic>/<name>.check.py     optional: `python3 check.py <in> <sol-out> <brute-out>`
                                                 exits 0 when the solution's output is acceptable
                                                 (for problems with several valid answers)

For seeds 1..N (`--stress-rounds`, default 100) the runner generates an input, runs both programs
and compares their outputs token by token (or with the checker). The first failing input is printed.

Usage:
    python3 scripts/run_cpp_tests.py                  # everything
    python3 scripts/run_cpp_tests.py solutions/graphs # a subtree or single files
    CXX=g++-14 python3 scripts/run_cpp_tests.py --no-sanitize
"""

from __future__ import annotations

import argparse
import os
import shutil
import subprocess
import sys
import tempfile
from concurrent.futures import ThreadPoolExecutor
from dataclasses import dataclass, field
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DEFAULT_TARGETS = ["templates", "solutions"]
BASE_FLAGS = ["-std=c++17", "-O1", "-Wall", "-Wextra"]
SANITIZE_FLAGS = ["-g", "-fsanitize=address,undefined", "-fno-sanitize-recover=undefined", "-fno-omit-frame-pointer"]
GCC_ONLY_MARKERS = ("ext/pb_ds/",)
RUN_TIMEOUT_SECONDS = 20
HELPER_SUFFIXES = (".brute.cpp",)


@dataclass
class Result:
    source: Path
    status: str = "ok"  # ok | compile-fail | test-fail | skipped
    detail: list[str] = field(default_factory=list)
    tests_run: int = 0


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
            sources.extend(sorted(p for p in path.rglob("*.cpp") if not p.name.endswith(HELPER_SUFFIXES)))
        else:
            sys.exit(f"not a .cpp file or directory: {target}")
    return sources


def tokens(text: str) -> list[str]:
    return text.split()


def run_binary(binary: Path, data: bytes, timeout: int) -> subprocess.CompletedProcess:
    return subprocess.run([str(binary)], input=data, capture_output=True, timeout=timeout, check=False)


def stress(source: Path, binary: Path, cxx: str, flags: list[str], workdir: Path, rounds: int, result: Result) -> None:
    """Compare the solution with <name>.brute.cpp on inputs from <name>.gen.py."""
    stem = source.with_suffix("")
    brute_src = stem.with_name(stem.name + ".brute.cpp")
    gen = stem.with_name(stem.name + ".gen.py")
    checker = stem.with_name(stem.name + ".check.py")
    if not (brute_src.exists() and gen.exists()):
        return
    rel = source.relative_to(ROOT)
    brute_bin = workdir / (str(rel).replace(os.sep, "__") + ".brute.bin")
    proc = subprocess.run([cxx, *flags, str(brute_src), "-o", str(brute_bin)], capture_output=True, text=True, check=False)
    if proc.returncode != 0:
        result.status = "compile-fail"
        result.detail.append(f"{brute_src.name}:\n{proc.stderr.strip()[-1500:]}")
        return
    for seed in range(1, rounds + 1):
        g = subprocess.run([sys.executable, str(gen), str(seed)], capture_output=True, timeout=RUN_TIMEOUT_SECONDS, check=False)
        if g.returncode != 0:
            result.status = "test-fail"
            result.detail.append(f"{gen.name} {seed}: exit {g.returncode}\n{g.stderr.decode(errors='replace')[-800:]}")
            return
        data = g.stdout
        try:
            sol = run_binary(binary, data, RUN_TIMEOUT_SECONDS)
            ref = run_binary(brute_bin, data, RUN_TIMEOUT_SECONDS)
        except subprocess.TimeoutExpired:
            result.status = "test-fail"
            result.detail.append(f"stress seed {seed}: timeout\n--- input\n{data.decode(errors='replace')[:600]}")
            return
        result.tests_run += 1
        problems = []
        for who, p in (("solution", sol), ("brute", ref)):
            err = p.stderr.decode(errors="replace")
            if p.returncode != 0 or "runtime error" in err:
                problems.append(f"{who} exit {p.returncode}: {err.strip()[-600:]}")
        if not problems:
            if checker.exists():
                files = []
                for name, content in (("in", data), ("sol", sol.stdout), ("brute", ref.stdout)):
                    f = workdir / f"{stem.name}.{seed}.{name}"
                    f.write_bytes(content)
                    files.append(str(f))
                c = subprocess.run([sys.executable, str(checker), *files], capture_output=True, text=True, check=False)
                if c.returncode != 0:
                    problems.append(f"checker rejected: {(c.stdout + c.stderr).strip()[-600:]}")
            elif tokens(sol.stdout.decode(errors="replace")) != tokens(ref.stdout.decode(errors="replace")):
                problems.append(
                    f"outputs differ\n--- solution\n{sol.stdout.decode(errors='replace')[:400]}\n--- brute\n{ref.stdout.decode(errors='replace')[:400]}"
                )
        if problems:
            result.status = "test-fail"
            result.detail.append(
                f"stress seed {seed} (reproduce: python3 {gen.relative_to(ROOT)} {seed}):\n"
                + "\n".join(problems)
                + f"\n--- input\n{data.decode(errors='replace')[:600]}"
            )
            return


def check_one(source: Path, cxx: str, flags: list[str], clang: bool, workdir: Path, rounds: int = 100) -> Result:
    result = Result(source)
    rel = source.relative_to(ROOT)
    text = source.read_text(encoding="utf-8", errors="replace")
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

    stress(source, binary, cxx, flags, workdir, rounds, result)
    if result.status != "ok":
        return result

    tests_dir = source.with_suffix(".tests")
    if not tests_dir.is_dir():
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

        if expected_path.exists():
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
    parser.add_argument("-j", "--jobs", type=int, default=os.cpu_count() or 2)
    parser.add_argument("--stress-rounds", type=int, default=100, help="random tests per solution with .gen.py + .brute.cpp")
    args = parser.parse_args()

    cxx = os.environ.get("CXX", "g++")
    clang = compiler_is_clang(cxx)
    flags = BASE_FLAGS + ([] if args.no_sanitize else SANITIZE_FLAGS)
    sources = collect_sources(args.targets)

    workdir = Path(tempfile.mkdtemp(prefix="cpp-check-"))
    try:
        with ThreadPoolExecutor(max_workers=args.jobs) as pool:
            results = list(pool.map(lambda s: check_one(s, cxx, flags, clang, workdir, args.stress_rounds), sources))
    finally:
        shutil.rmtree(workdir, ignore_errors=True)

    failures = [r for r in results if r.status in ("compile-fail", "test-fail")]
    skipped = [r for r in results if r.status == "skipped"]
    solutions = [r for r in results if r.source.relative_to(ROOT).parts[0] == "solutions"]
    tested = [r for r in solutions if r.tests_run > 0]
    total_tests = sum(r.tests_run for r in results)
    templates = [r for r in results if r.source.relative_to(ROOT).parts[0] == "templates" and not r.source.name.endswith(".test.cpp")]
    stressed = {r.source.name.removesuffix(".test.cpp") for r in results if r.source.name.endswith(".test.cpp")}
    with_gen = [r for r in solutions if r.source.with_name(r.source.stem + ".gen.py").exists()]

    for r in failures:
        print(f"FAIL [{r.status}] {r.source.relative_to(ROOT)}")
        for line in r.detail:
            print("    " + line.replace("\n", "\n    "))
    for r in skipped:
        print(f"SKIP {r.source.relative_to(ROOT)}: {'; '.join(r.detail)}")

    print(
        f"\ncompiler: {cxx} ({'clang' if clang else 'gcc'}), sanitizers: {'off' if args.no_sanitize else 'on'}\n"
        f"files: {len(results)}, failed: {len(failures)}, skipped: {len(skipped)}\n"
        f"solutions with sample tests: {len(tested)}/{len(solutions)}, test cases run: {total_tests}\n"
        f"templates with stress tests: {sum(1 for r in templates if r.source.stem in stressed)}/{len(templates)}\n"
        f"solutions with generator + brute force: {len(with_gen)}/{len(solutions)}"
    )
    return 1 if failures else 0


if __name__ == "__main__":
    sys.exit(main())
