import io
import subprocess
import tempfile
import unittest
from contextlib import redirect_stdout
from pathlib import Path
from unittest import mock

import scripts.cpp_changed_targets as cct

KIT = "solutions/graphs/demo/walk"
FILES = [
    f"{KIT}.cpp", f"{KIT}.gen.cpp", f"{KIT}.brute.cpp", f"{KIT}.check.cpp", f"{KIT}.tests/1.in", f"{KIT}.tests/1.out",
    "solutions/graphs/demo/variants/walk.cpp", "solutions/graphs/demo/variants/walk.gen.cpp",
    "solutions/graphs/demo/other.cpp", "templates/graphs/bfs.cpp", "README.md",
]


class CppChangedTargetsTests(unittest.TestCase):
    def setUp(self) -> None:
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.root = Path(tmp.name).resolve()
        for name in FILES:
            path = self.root / name
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_text("int main() {}\n")
        (self.root / "templates/graphs/bfs.test.cpp").write_text('#include "bfs.cpp"\n')

    def targets(self, *changed: str, returncode: int = 0) -> list[str]:
        """What the script prints when `git diff` lists these files."""
        diff = subprocess.CompletedProcess([], returncode, "".join(f"M\t{name}\n" for name in changed), "")
        out = io.StringIO()
        with mock.patch.object(cct, "ROOT", self.root), mock.patch.object(cct.subprocess, "run", return_value=diff), \
                mock.patch.object(cct.sys, "argv", ["cpp_changed_targets.py", "base"]), redirect_stdout(out):
            self.assertEqual(cct.main(), 0)
        return out.getvalue().split()

    def test_every_file_of_a_kit_selects_its_solution(self) -> None:
        for name in (".cpp", ".gen.cpp", ".brute.cpp", ".check.cpp", ".tests/1.in", ".tests/1.out"):
            self.assertEqual(self.targets(KIT + name), [f"{KIT}.cpp"], name)

    def test_variant_is_tested_and_does_not_select_the_main_file(self) -> None:
        for name in ("walk.cpp", "walk.gen.cpp"):
            self.assertEqual(self.targets(f"solutions/graphs/demo/variants/{name}"), ["solutions/graphs/demo/variants/walk.cpp"])

    def test_template_selects_itself_and_the_files_that_include_it(self) -> None:
        self.assertEqual(self.targets("templates/graphs/bfs.cpp"), ["templates/graphs/bfs.cpp", "templates/graphs/bfs.test.cpp"])

    def test_deleted_helper_selects_its_owner(self) -> None:
        (self.root / f"{KIT}.check.cpp").unlink()
        self.assertEqual(self.targets(f"{KIT}.check.cpp"), [f"{KIT}.cpp"])

    def test_other_files_select_nothing(self) -> None:
        self.assertEqual(self.targets("README.md"), [])

    def test_full_run_for_the_runner_and_for_an_unknown_base(self) -> None:
        self.assertEqual(self.targets("scripts/run_cpp_tests.py"), ["FULL"])
        self.assertEqual(self.targets(f"{KIT}.cpp", returncode=128), ["FULL"])


if __name__ == "__main__":
    unittest.main()
