// Stress test: the sliding-window template vs an O(n^2) brute force on random nonnegative arrays.
// The template reads stdin and writes stdout, so each case is fed through string streams.
#define main template_demo_main
#include "two-pointers-variable-window.cpp"
#undef main

#include <cassert>
#include <random>
#include <sstream>
#include <string>

long long run_template(const vector<long long>& a, long long limit) {
    ostringstream input;
    input << a.size() << ' ' << limit << '\n';
    for (long long x : a) input << x << ' ';
    istringstream in(input.str());
    ostringstream out;
    streambuf* old_in = cin.rdbuf(in.rdbuf());
    streambuf* old_out = cout.rdbuf(out.rdbuf());
    template_demo_main();
    cin.rdbuf(old_in);
    cout.rdbuf(old_out);
    cin.clear();
    return stoll(out.str());
}

long long brute(const vector<long long>& a, long long limit) {
    long long best = 0;
    for (size_t i = 0; i < a.size(); ++i) {
        long long s = 0;
        for (size_t j = i; j < a.size(); ++j) {
            s += a[j];
            if (s <= limit) best = max<long long>(best, j - i + 1);
        }
    }
    return best;
}

int main() {
    // Fixed cases: the page's worked example, the sample, and edge cases.
    assert(run_template({4, 1, 2, 1, 1, 3, 1}, 5) == 4);
    assert(run_template({2, 1, 3, 2, 1, 1, 4, 2}, 6) == 3);  // visualizer default
    assert(run_template({}, 5) == 0);                         // n = 0
    assert(run_template({7}, 5) == 0);                        // single element too big
    assert(run_template({5}, 5) == 1);                        // single element exactly fits
    assert(run_template({0, 0, 0}, 0) == 3);                  // zeros with limit 0
    assert(run_template({9, 9, 9}, 3) == 0);                  // nothing fits
    assert(run_template({1000000000, 1000000000, 1000000000}, 3000000000LL) == 3);  // needs long long

    mt19937 rng(20261201);
    for (int round = 0; round < 3000; ++round) {
        int n = rng() % 30;
        int max_value = (round % 3 == 0) ? 2 : (round % 3 == 1) ? 10 : 1000;
        vector<long long> a(n);
        for (auto& x : a) x = rng() % (max_value + 1);
        long long limit = rng() % (max_value * 4 + 1);
        assert(run_template(a, limit) == brute(a, limit));
    }
    cout << "two-pointers-variable-window: ok\n";
    return 0;
}
