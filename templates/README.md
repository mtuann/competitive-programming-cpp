# Templates

Short C++ files to copy in a contest. A template is code you can trust, not a tutorial: each file has a demo `main`, and most have a `.test.cpp` next to them.

- **Header fields.** Every file starts with a comment block: `Template` (name), `Signal` (when to reach for it), `Assumes` (index base, ranges, input shape), `Exposes` (what you call), `Complexity`, `Main trap`, `Links` (topic page and solved note).
- **Folders.** `foundations`, `data-structures`, `graphs`, `dp`, `greedy`, `strings`, `math`, `combinatorics`, `geometry`, `advanced`, and `testing` (generator skeleton for stress tests).
- **Run the tests** from the repo root: `python3 scripts/run_cpp_tests.py templates/<area>`.
- **Find a template:** the [Template Library](https://mtuann.github.io/competitive-programming-cpp/template-library/) lists every file with its signal and the topics that teach it.
