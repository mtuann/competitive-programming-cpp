import io
import os
import shutil
import tempfile
import unittest
from contextlib import redirect_stdout
from pathlib import Path
from unittest import mock

import scripts.run_cpp_tests as rct

CXX = os.environ.get("CXX", "g++")

SOLUTION = "#include <cstdio>\nint main() { int x; if (scanf(\"%d\", &x) != 1) return 1; printf(\"%d\\n\", 2 * x); }\n"
WRONG = SOLUTION.replace("2 * x", "x == 3 ? 7 : 2 * x")
BRUTE = SOLUTION.replace("2 * x", "x + x")
# edge cases 1 and 2, then exit code 3; small: the seed itself
GEN = """#include <cstdio>
#include <cstdlib>
#include <cstring>
int main(int argc, char **argv) {
    int seed = atoi(argv[1]);
    if (argc > 2 && !strcmp(argv[2], "edge") && seed > 2) return 3;
    printf("%d\\n", seed);
}
"""
GEN_WITHOUT_END = GEN.replace("seed > 2) return 3;", "seed > 2) seed = 1;")
GEN_HANGS = "int main() { volatile bool go = true; while (go) {} }\n"


@unittest.skipUnless(shutil.which(CXX), f"no C++ compiler ({CXX})")
class RunCppTestsTests(unittest.TestCase):
    def setUp(self) -> None:
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.root = Path(tmp.name).resolve()

    def kit(self, name: str, **files: str) -> None:
        for suffix, text in files.items():
            path = self.root / "solutions/demo" / (f"{name}.cpp" if suffix == "main" else f"{name}.{suffix}.cpp")
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_text(text)

    def run_all(self, *args: str) -> tuple[int, str]:
        out = io.StringIO()
        argv = ["run_cpp_tests.py", "solutions", "--no-sanitize", "--stress-rounds", "5", "-j", "2", *args]
        with mock.patch.object(rct, "ROOT", self.root), mock.patch.object(rct, "RUN_TIMEOUT_SECONDS", 3), \
                mock.patch.object(rct, "EDGE_CASE_CAP", 5), mock.patch.object(rct.sys, "argv", argv), redirect_stdout(out):
            return rct.main(), out.getvalue()

    def test_each_broken_kit_fails_by_name_and_the_good_one_passes(self) -> None:
        self.kit("good", main=SOLUTION, brute=BRUTE, gen=GEN)
        self.kit("wrong", main=WRONG, brute=BRUTE, gen=GEN)
        self.kit("noend", main=SOLUTION, brute=BRUTE, gen=GEN_WITHOUT_END)
        self.kit("hangs", main=SOLUTION, brute=BRUTE, gen=GEN_HANGS)
        self.kit("checker", main=SOLUTION, brute=BRUTE, gen=GEN, check=GEN_HANGS)
        code, out = self.run_all()
        self.assertEqual(code, 1)
        self.assertNotIn("demo/good.cpp", out)
        for name in ("wrong", "noend", "hangs", "checker"):
            self.assertIn(f"FAIL [test-fail] solutions/demo/{name}.cpp", out)
        self.assertIn("small seed 3", out)
        self.assertIn("edge mode never exits with code 3", out)
        self.assertRegex(out, r"hangs\.gen\.cpp 1 edge: timeout after")
        self.assertRegex(out, r"checker\.check\.cpp, edge seed 1 .*: timeout after")
        self.assertIn("files: 5, failed: 4", out)

    def test_variants_are_tested(self) -> None:
        self.kit("good", main=SOLUTION, brute=BRUTE, gen=GEN)
        self.kit("variants/good", main=WRONG, brute=BRUTE, gen=GEN)
        code, out = self.run_all()
        self.assertEqual(code, 1)
        self.assertIn("FAIL [test-fail] solutions/demo/variants/good.cpp", out)
        self.assertIn("files: 2, failed: 1", out)

    def test_max_mode_reports_a_generator_that_hangs(self) -> None:
        hangs_at_max = GEN.replace("    printf", '    volatile bool go = argc > 2 && !strcmp(argv[2], "max");\n    while (go) {}\n    printf')
        self.kit("slow", main=SOLUTION, brute=BRUTE, gen=hangs_at_max)
        code, out = self.run_all("--max", "1")
        self.assertEqual(code, 1)
        self.assertRegex(out, r"slow\.gen\.cpp 1 max: timeout after")

    def test_a_warning_is_printed_and_fails_with_werror(self) -> None:
        self.kit("warns", main=SOLUTION.replace("int x;", "int x; int unused;"))
        code, out = self.run_all()
        self.assertEqual(code, 0)
        self.assertIn("WARN solutions/demo/warns.cpp", out)
        if not rct.compiler_is_clang(CXX):  # --werror is for GCC only
            code, out = self.run_all("--werror")
            self.assertEqual(code, 1)
            self.assertIn("FAIL [compile-fail] solutions/demo/warns.cpp", out)


if __name__ == "__main__":
    unittest.main()
