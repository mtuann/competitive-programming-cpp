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
            sources.extend(sorted(path.rglob("*.cpp")))
        else:
            sys.exit(f"not a .cpp file or directory: {target}")
    return sources


def tokens(text: str) -> list[str]:
    return text.split()


def check_one(source: Path, cxx: str, flags: list[str], clang: bool, workdir: Path) -> Result:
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
    args = parser.parse_args()

    cxx = os.environ.get("CXX", "g++")
    clang = compiler_is_clang(cxx)
    flags = BASE_FLAGS + ([] if args.no_sanitize else SANITIZE_FLAGS)
    sources = collect_sources(args.targets)

    workdir = Path(tempfile.mkdtemp(prefix="cpp-check-"))
    try:
        with ThreadPoolExecutor(max_workers=args.jobs) as pool:
            results = list(pool.map(lambda s: check_one(s, cxx, flags, clang, workdir), sources))
    finally:
        shutil.rmtree(workdir, ignore_errors=True)

    failures = [r for r in results if r.status in ("compile-fail", "test-fail")]
    skipped = [r for r in results if r.status == "skipped"]
    solutions = [r for r in results if r.source.relative_to(ROOT).parts[0] == "solutions"]
    tested = [r for r in solutions if r.tests_run > 0]
    total_tests = sum(r.tests_run for r in results)
    templates = [r for r in results if r.source.relative_to(ROOT).parts[0] == "templates" and not r.source.name.endswith(".test.cpp")]
    stressed = {r.source.name.removesuffix(".test.cpp") for r in results if r.source.name.endswith(".test.cpp")}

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
        f"templates with stress tests: {sum(1 for r in templates if r.source.stem in stressed)}/{len(templates)}"
    )
    return 1 if failures else 0


if __name__ == "__main__":
    sys.exit(main())
