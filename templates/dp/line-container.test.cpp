// Stress test: LineContainerMin vs scanning every line, online inserts and queries in any order, equal slopes,
// duplicates, extreme values (|a|, |x| <= 1e9, |b| <= 1e18).
#define main template_demo_main
#include "line-container.cpp"
#undef main

#include <climits>
#include <random>
#include <vector>

int main() {
    {
        LineContainerMin h;
        assert(h.empty());
        h.add_line(2, 3);
        h.add_line(-1, 10);
        assert(h.query(4) == 6 && h.query(-2) == -1);
        h.add_line(2, 3);  // duplicate
        h.add_line(2, 1);  // parallel, lower
        assert(h.query(-2) == -3 && h.query(4) == 6);
    }
    {
        const long long A = 1000000000LL, B = 1000000000000000000LL;
        LineContainerMin h;
        h.add_line(A, B);
        h.add_line(-A, B);
        assert(h.query(0) == B && h.query(A) == 0 && h.query(-A) == 0);
        h.add_line(A, -B);
        assert(h.query(-A) == -2 * B);
    }
    mt19937_64 rng(1);
    for (int it = 0; it < 3000; ++it) {
        long long V = it % 3 == 0 ? 4 : (it % 3 == 1 ? 60 : 1000000000);
        LineContainerMin h;
        vector<pair<long long, long long>> lines;
        for (int op = 0; op < 30; ++op) {
            if (lines.empty() || rng() % 2) {
                long long m = (long long)(rng() % (2 * V + 1)) - V, b = (long long)(rng() % (2 * V + 1)) - V;
                h.add_line(m, b);
                lines.push_back({m, b});
            } else {
                long long x = (long long)(rng() % (2 * V + 1)) - V, best = LLONG_MAX;
                for (auto [m, b] : lines) best = min(best, m * x + b);
                assert(h.query(x) == best);
            }
        }
    }
    cout << "line-container: all tests passed\n";
    return 0;
}
