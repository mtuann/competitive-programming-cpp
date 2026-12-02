// Stress test: ternary_min / slope_min vs a linear scan on random convex and strictly unimodal integer
// functions, and ternary_min_real / golden_min_real on real functions with a known minimum.
#define main template_demo_main
#include "ternary-search.cpp"
#undef main

#include <algorithm>
#include <cassert>
#include <random>
#include <vector>

int main() {
    mt19937_64 rng(2026);
    auto rnd = [&](long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); };

    // 1) Random convex sequences: nondecreasing slopes (plateaus allowed, also at the minimum).
    for (int round = 0; round < 20000; ++round) {
        int n = (int)rnd(1, 30);
        vector<long long> slope(max(0, n - 1));
        for (auto &d : slope) d = rnd(-6, 6);
        sort(slope.begin(), slope.end());
        vector<long long> v(n);
        v[0] = rnd(-50, 50);
        for (int i = 1; i < n; ++i) v[i] = v[i - 1] + slope[i - 1];
        long long lo = rnd(-20, 20), hi = lo + n - 1;
        int calls = 0;
        auto f = [&](long long x) {
            assert(lo <= x && x <= hi);  // never evaluates outside [lo, hi]
            ++calls;
            return v[x - lo];
        };
        long long best = *min_element(v.begin(), v.end());
        long long leftmost = lo + (min_element(v.begin(), v.end()) - v.begin());
        assert(f(ternary_min(lo, hi, f)) == best);
        calls = 0;
        assert(slope_min(lo, hi, f) == leftmost);
        int k = 0;
        while ((1LL << k) < n) ++k;
        assert(calls <= 2 * k);
    }

    // 2) Strictly unimodal (not convex): strictly down, then strictly up, random step sizes.
    for (int round = 0; round < 20000; ++round) {
        int n = (int)rnd(1, 30), p = (int)rnd(0, n - 1);
        vector<long long> v(n);
        v[p] = rnd(-50, 50);
        for (int i = p - 1; i >= 0; --i) v[i] = v[i + 1] + rnd(1, 40);
        for (int i = p + 1; i < n; ++i) v[i] = v[i - 1] + rnd(1, 40);
        auto f = [&](long long x) { return v[x]; };
        assert(ternary_min(0, n - 1, f) == p);
        assert(slope_min(0, n - 1, f) == p);
    }

    // 3) Huge domain: f(x) = max(0, |x - t| - 3) * w, at most ~100 calls for ternary, 2 * 60 for the slope search.
    for (int round = 0; round < 2000; ++round) {
        long long lo = 1, hi = 1000000000000000000LL, t = rnd(lo, hi), w = rnd(1, 3);
        int calls = 0;
        auto f = [&](long long x) { ++calls; return max(0LL, (x > t ? x - t : t - x) - 3) * w; };  // flat bottom of width 7
        long long x = ternary_min(lo, hi, f);
        assert(f(x) == 0);
        assert(calls <= 2 * 105 + 4);
        calls = 0;
        long long y = slope_min(lo, hi, f);
        assert(calls <= 2 * 60);
        assert(f(y) == 0 && (y == lo || f(y - 1) > 0));
    }

    // 4) The plateau counterexample of the page: unimodal but not convex, ternary_min misses x = 1.
    {
        vector<long long> v = {1, 3, 3, 3, 3, 3, 3, 5};  // x = 1..8
        auto f = [&](long long x) { return v[x - 1]; };
        assert(f(ternary_min(1, 8, f)) == 3);  // wrong on purpose: the true minimum is 1
    }

    // 5) Real versions: quadratic, |x - c|, and a smooth convex function; 1e-6 accuracy.
    for (int round = 0; round < 2000; ++round) {
        double c = (double)rnd(-1000000, 1000000) / 1000.0, a = (double)rnd(1, 100);
        auto q = [&](double x) { return a * (x - c) * (x - c) + 5; };
        auto ab = [&](double x) { return fabs(x - c); };
        assert(fabs(ternary_min_real(-2000, 2000, q) - c) < 1e-6);
        assert(fabs(golden_min_real(-2000, 2000, q) - c) < 1e-6);
        assert(fabs(ternary_min_real(-2000, 2000, ab) - c) < 1e-6);
        assert(fabs(golden_min_real(-2000, 2000, ab) - c) < 1e-6);
    }
    {
        auto h = [](double x) { return exp(x) - 2 * x; };  // minimum at ln 2
        assert(fabs(ternary_min_real(-5, 5, h) - log(2.0)) < 1e-6);
        assert(fabs(golden_min_real(-5, 5, h) - log(2.0)) < 1e-6);
    }
    return 0;
}
