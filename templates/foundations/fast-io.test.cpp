// Test: init_fast_io() really turns off stdio sync and unties cin from cout, and streams still work after it.
#define main template_demo_main
#include "fast-io.cpp"
#undef main

#include <cassert>
#include <sstream>

int main() {
    assert(cin.tie() == &cout);  // the default before the call
    init_fast_io();
    assert(ios::sync_with_stdio(false) == false);  // returns the previous setting
    assert(cin.tie() == nullptr);
    assert(template_demo_main() == 0);

    // Reading and writing through the same stream types still gives the right values.
    istringstream in("3\n1000000000 1000000000 1000000000\n");
    ostringstream out;
    int n;
    in >> n;
    long long sum = 0;
    for (int i = 0; i < n; ++i) {
        long long x;
        in >> x;
        sum += x;
    }
    out << sum << '\n';
    assert(out.str() == "3000000000\n");
    return 0;
}
