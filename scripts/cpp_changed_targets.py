#!/usr/bin/env python3
"""Print the C++ sources that scripts/run_cpp_tests.py must re-test after a change (for cpp-check.yml).

    python3 scripts/cpp_changed_targets.py BASE [HEAD]

Reads `git diff --name-status BASE HEAD` (HEAD defaults to the work tree's HEAD) and prints one path per line: the
tested sources (as run_cpp_tests.py collects them: not helpers, not under variants/) whose result can depend on a
changed file. Prints the single word FULL when everything must run, and nothing when no C++ test is affected.

A changed file affects
  - itself, when it is a tested source;
  - its owner <name>.cpp, when it is a helper (<name>.brute/.gen/.check/.interactor.cpp) or lies in <name>.tests/;
  - every file that #includes it, directly or through other files (for example templates/x.cpp -> x.test.cpp, or
    templates/advanced/local-interactor.cpp -> an interactor -> its solution), and their owners in turn.
Deleted files count too (their owner or includer must be re-run). FULL is printed when the test runner or this
script changes, or when BASE is unknown.
"""

from __future__ import annotations

import re
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
TREES = ("templates", "solutions")
HELPER_SUFFIXES = (".brute.cpp", ".gen.cpp", ".check.cpp", ".interactor.cpp")  # as in run_cpp_tests.py
FULL_TRIGGERS = {"scripts/run_cpp_tests.py", "scripts/cpp_changed_targets.py"}
INCLUDE = re.compile(r'^\s*#\s*include\s*"([^"]+)"', re.M)


def rel(p: Path) -> str:
    return p.relative_to(ROOT).as_posix()


def owner(path: str) -> str | None:
    """The tested source a file belongs to, or None (not a C++ test input)."""
    parts = path.split("/")
    if parts[0] not in TREES:
        return None
    for i, part in enumerate(parts[:-1]):
        if part.endswith(".tests"):
            return "/".join(parts[:i] + [part[: -len(".tests")] + ".cpp"])
    for suffix in HELPER_SUFFIXES:
        if path.endswith(suffix):
            return path[: -len(suffix)] + ".cpp"
    return path if path.endswith(".cpp") else None


def includers() -> dict[str, set[str]]:
    """Reverse include graph over templates/ and solutions/: file -> files that include it."""
    graph: dict[str, set[str]] = {}
    for tree in TREES:
        for src in (ROOT / tree).rglob("*"):
            if src.suffix not in (".cpp", ".h", ".hpp") or not src.is_file():
                continue
            for target in INCLUDE.findall(src.read_text(encoding="utf-8", errors="replace")):
                dep = (src.parent / target).resolve()
                if dep.is_relative_to(ROOT):
                    graph.setdefault(rel(dep), set()).add(rel(src))
    return graph


def tested(path: str) -> bool:
    p = ROOT / path
    return (p.is_file() and path.endswith(".cpp") and not path.endswith(HELPER_SUFFIXES)
            and "variants" not in path.split("/") and path.split("/")[0] in TREES)


def main() -> int:
    if len(sys.argv) < 2 or set(sys.argv[1]) <= {"0"}:
        print("FULL")
        return 0
    base, head = sys.argv[1], (sys.argv[2] if len(sys.argv) > 2 else "HEAD")
    diff = subprocess.run(["git", "diff", "--name-status", "--no-renames", base, head], cwd=ROOT,
                          capture_output=True, text=True)
    if diff.returncode != 0:  # BASE not fetched or not a commit (force push, new branch)
        print("FULL")
        return 0
    changed = [line.split("\t", 1)[1] for line in diff.stdout.splitlines() if "\t" in line]
    if any(path in FULL_TRIGGERS for path in changed):
        print("FULL")
        return 0

    graph = includers()
    seen: set[str] = set()
    todo = [p for p in changed if p.split("/")[0] in TREES]
    targets: set[str] = set()
    while todo:
        path = todo.pop()
        if path in seen:
            continue
        seen.add(path)
        own = owner(path)
        if own and tested(own):
            targets.add(own)
        todo.extend(graph.get(path, ()))
    for path in sorted(targets):
        print(path)
    return 0


if __name__ == "__main__":
    sys.exit(main())
