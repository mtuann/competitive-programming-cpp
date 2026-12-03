// Stress test: MonotoneCht vs scanning every line, with slopes added in non-increasing order and queries in
// non-decreasing order (interleaved at random), small and extreme values, equal slopes, the Monster Game I sample.
#define main template_demo_main
#include "cht-monotone.cpp"
#undef main

#include <algorithm>
#include <climits>
#include <random>
#include <vector>

using Line = MonotoneCht::Line;

int main() {
    {  // the sample of the page
        MonotoneCht c;
        long long s[] = {20, 30, 30, 50, 90}, f[] = {90, 60, 20, 20, 10}, dp = 0, want[] = {2000, 3000, 3000, 4000, 4800};
        c.add_line(100, 0);
        for (int i = 0; i < 5; ++i) {
            dp = c.query(s[i]);
            assert(dp == want[i]);
            c.add_line(f[i], dp);
        }
        assert(c.size() == 2);  // 20x + 3000 and 10x + 4800 remain after the pops
    }
    {  // extremes: |m|, |x| = 1e9, |b| = 1e18; the useless() products reach 2e18 * 2e9
        MonotoneCht c;
        const long long A = 1000000000LL, B = 1000000000000000000LL;
        c.add_line(A, -B);
        c.add_line(0, 0);
        c.add_line(-A, B);
        assert(c.query(-A) == -2 * B);
        assert(c.query(0) == -B);
        assert(c.query(A) == 0);
    }
    {  // the page's double-precision trap: b = (0, 0) is the unique minimum at x = t, but its crossings with a and c
       // are t - 1e-9 and t + 1e-9; in double both crossings round to t and b is popped.
        const long long t = 999999999, A = 1000000000LL;
        Line a{A, 1 - A * t}, b{0, 0}, c{-A, 1 + A * t};
        MonotoneCht ok;
        ok.add_line(a.m, a.b), ok.add_line(b.m, b.b), ok.add_line(c.m, c.b);
        assert(ok.size() == 3 && ok.query(t) == 0);
        double xac = double(c.b - a.b) / double(a.m - c.m), xab = double(b.b - a.b) / double(a.m - b.m);
        assert(xac <= xab);  // the double test says "b is useless": a hull built this way answers 1 at x = t
        assert(a.eval(t) == 1 && c.eval(t) == 1);
    }
    mt19937_64 rng(2084);
    for (int it = 0; it < 3000; ++it) {
        int n = 1 + (int)(rng() % 12);
        long long V = it % 3 == 0 ? 3 : (it % 3 == 1 ? 50 : 1000000000);
        vector<long long> ms(n), xs(n);
        for (auto &m : ms) m = (long long)(rng() % (2 * V + 1)) - V;
        for (auto &x : xs) x = (long long)(rng() % (2 * V + 1)) - V;
        sort(ms.rbegin(), ms.rend());
        sort(xs.begin(), xs.end());
        MonotoneCht c;
        vector<pair<long long, long long>> added;
        int qi = 0;
        for (int i = 0; i < n; ++i) {
            long long b = (long long)(rng() % (2 * V * V + 1)) - V * V;
            c.add_line(ms[i], b);
            added.push_back({ms[i], b});
            while (qi < n && rng() % 2) {
                long long best = LLONG_MAX;
                for (auto [m, bb] : added) best = min(best, m * xs[qi] + bb);
                assert(c.query(xs[qi]) == best);
                ++qi;
            }
        }
        for (; qi < n; ++qi) {
            long long best = LLONG_MAX;
            for (auto [m, bb] : added) best = min(best, m * xs[qi] + bb);
            assert(c.query(xs[qi]) == best);
        }
    }
    cout << "cht-monotone: all tests passed\n";
    return 0;
}
