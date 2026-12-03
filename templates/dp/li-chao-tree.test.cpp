// Stress test: LiChaoMin vs scanning every line, online inserts and queries in any order, small and extreme
// domains (|x| <= 1e9), empty structure, the page's worked example.
#define main template_demo_main
#include "li-chao-tree.cpp"
#undef main

#include <cassert>
#include <climits>
#include <random>
#include <vector>

int main() {
    {  // demo and empty structure
        LiChaoMin t(-10, 10);
        assert(t.query(3) == LLONG_MAX);
        t.add_line(2, 3);
        t.add_line(-1, 10);
        assert(t.query(4) == 6 && t.query(-10) == -17 && t.query(10) == 0);
    }
    {  // worked example of the page: domain [1, 8]
        LiChaoMin t(1, 8);
        long long L[][2] = {{-1, 9}, {1, 0}, {0, 5}, {-2, 14}, {2, -3}};
        for (auto &l : L) t.add_line(l[0], l[1]);
        long long want[] = {-1, 1, 3, 4, 4, 2, 0, -2};
        for (int x = 1; x <= 8; ++x) assert(t.query(x) == want[x - 1]);
    }
    {  // extremes: values +-2e18 fit, products in __int128
        const long long A = 1000000000LL, B = 1000000000000000000LL;
        LiChaoMin t(-A, A);
        t.add_line(A, B);
        assert(t.query(A) == 2 * B);
        t.add_line(-A, -B);
        assert(t.query(A) == -2 * B && t.query(-A) == 0);
    }
    mt19937_64 rng(2085);
    for (int it = 0; it < 3000; ++it) {
        long long V = it % 3 == 0 ? 4 : (it % 3 == 1 ? 60 : 1000000000);
        long long lo = -(long long)(rng() % (V + 1)), hi = (long long)(rng() % (V + 1));
        LiChaoMin t(lo, hi);
        vector<pair<long long, long long>> lines;
        for (int op = 0; op < 25; ++op) {
            if (rng() % 2) {
                long long m = (long long)(rng() % (2 * V + 1)) - V, b = (long long)(rng() % (2 * V + 1)) - V;
                t.add_line(m, b);
                lines.push_back({m, b});
            } else {
                long long x = lo + (long long)(rng() % (unsigned long long)(hi - lo + 1));
                long long best = LLONG_MAX;
                for (auto [m, b] : lines) best = min(best, m * x + b);
                assert(t.query(x) == best);
            }
        }
    }
    cout << "li-chao-tree: all tests passed\n";
    return 0;
}
