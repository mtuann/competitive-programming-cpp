// Test: the contest skeleton runs one empty test case, exits 0, and leaves fast I/O switched on.
#define main template_demo_main
#include "contest-main.cpp"
#undef main

#include <cassert>
#include <sstream>

int main() {
    // solve() is empty, so the skeleton must not read anything; give it an empty input anyway.
    istringstream empty_input("");
    streambuf *saved = cin.rdbuf(empty_input.rdbuf());
    assert(template_demo_main() == 0);
    cin.rdbuf(saved);
    // sync_with_stdio(x) returns the previous setting, so false means the skeleton disabled it.
    assert(ios::sync_with_stdio(false) == false);
    assert(cin.tie() == nullptr);
    // Without -DLOCAL, dbg(x) expands to nothing: no output on cerr in the judged build.
    int checked = 1;
    dbg(checked);
    (void)checked;
    return 0;
}
