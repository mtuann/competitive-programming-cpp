// Stress test for kmeans-lloyd.cpp.
//  1. kmeans_1d_exact against a brute force over ALL k^n assignments (not only contiguous ones), n <= 8, with
//     duplicates: equal, which checks that an optimal partition is contiguous.
//  2. lloyd in 1D, 2D and 3D: the cost after round t never exceeds the cost after round t - 1 (run with
//     max_rounds = t), it stops, and in 1D its cost is at least the exact optimum.
//  3. The page's counterexample: the rectangle (0, 0), (0, 1), (10, 0), (10, 1), k = 2. Started from (5, 0) and
//     (5, 1), Lloyd stops at once with cost 100 (top row / bottom row); from (0, 0) and (10, 0) it reaches the
//     optimum 1 (left pair / right pair). The 1D demo input 1 2 3 10 11 30, k = 2: Lloyd from the two smallest
//     values stops at 256, the exact optimum is 89.2.
//  4. k-means++: over 2000 seeds the average seeding cost is at most 8 (ln k + 2) * OPT (1D, OPT exact).
//  5. Edge cases: k = n (cost 0), k = 1 (variance * n), all points equal.
#define main template_demo_main
#include "kmeans-lloyd.cpp"
#undef main

#include <cassert>
#include <cmath>

mt19937_64 trng(20261203);
int irand(int lo, int hi) { return lo + (int)(trng() % (unsigned long long)(hi - lo + 1)); }

double brute_1d(const vector<double>& xs, int k) {
    int n = xs.size();
    double best = 1e300;
    vector<int> a(n, 0);
    for (;;) {
        vector<double> s(k, 0), s2(k, 0);
        vector<int> c(k, 0);
        for (int i = 0; i < n; ++i) s[a[i]] += xs[i], s2[a[i]] += xs[i] * xs[i], ++c[a[i]];
        double cost = 0;
        for (int g = 0; g < k; ++g)
            if (c[g]) cost += s2[g] - s[g] * s[g] / c[g];
        best = min(best, cost);
        int i = 0;
        while (i < n && a[i] == k - 1) a[i++] = 0;
        if (i == n) break;
        ++a[i];
    }
    return best;
}

int main() {
    for (int trial = 0; trial < 3000; ++trial) {
        int n = irand(1, 8), k = irand(1, min(n, 4));
        vector<double> xs(n);
        for (double& v : xs) v = irand(-10, 10);
        assert(fabs(kmeans_1d_exact(xs, k) - brute_1d(xs, k)) < 1e-7);
    }
    for (int trial = 0; trial < 1500; ++trial) {
        int d = irand(1, 3), n = irand(1, 30), k = irand(1, min(n, 5));
        vector<Pt> pts(n, Pt(d));
        for (auto& p : pts)
            for (double& v : p) v = irand(-8, 8);
        vector<Pt> init;
        for (int c = 0; c < k; ++c) init.push_back(pts[irand(0, n - 1)]);
        double prev = 1e300;
        int rounds = lloyd(pts, init, 100000).rounds;
        assert(rounds < 1000);
        for (int t = 0; t <= rounds; ++t) {
            double c = lloyd(pts, init, t).cost;
            assert(c <= prev + 1e-9);
            prev = c;
        }
        if (d == 1) {
            vector<double> xs;
            for (auto& p : pts) xs.push_back(p[0]);
            assert(prev >= kmeans_1d_exact(xs, k) - 1e-7);
        }
    }
    // counterexample: a W x h rectangle, W = 10, h = 1; Lloyd from the two bottom/top midpoints is stuck
    {
        vector<Pt> rect = {{0, 0}, {0, 1}, {10, 0}, {10, 1}};
        auto bad = lloyd(rect, {{5, 0}, {5, 1}}, 100);
        assert(fabs(bad.cost - 100) < 1e-9 && bad.rounds == 1);
        auto good = lloyd(rect, {{0, 0}, {10, 0}}, 100);
        assert(fabs(good.cost - 1) < 1e-9);
    }
    {
        vector<Pt> pts = {{1}, {2}, {3}, {10}, {11}, {30}};
        assert(fabs(lloyd(pts, {{1}, {2}}, 100).cost - 256) < 1e-9);
        assert(fabs(kmeans_1d_exact({1, 2, 3, 10, 11, 30}, 2) - 89.2) < 1e-9);
    }
    // k-means++ in expectation
    for (int trial = 0; trial < 40; ++trial) {
        int n = irand(5, 40), k = irand(2, 5);
        vector<double> xs(n);
        vector<Pt> pts;
        for (double& v : xs) v = irand(-50, 50) + (trial % 2 ? 0 : 100 * irand(0, k - 1)), pts.push_back({v});
        double opt = kmeans_1d_exact(xs, k), total = 0;
        mt19937_64 rng(trial);
        const int R = 2000;
        for (int r = 0; r < R; ++r) {
            auto c = kmeanspp_seed(pts, k, rng);
            double s = 0;
            for (auto& p : pts) {
                double m = 1e300;
                for (auto& q : c) m = min(m, dist2(p, q));
                s += m;
            }
            total += s;
        }
        assert(total / R <= 8 * (log((double)k) + 2) * opt + 1e-9);
    }
    // edge cases
    assert(kmeans_1d_exact({3, 1, 2}, 3) == 0);
    assert(fabs(kmeans_1d_exact({1, 2, 3, 4}, 1) - 5) < 1e-12);
    assert(kmeans_1d_exact({7, 7, 7, 7}, 2) == 0);
    assert(lloyd({{7}, {7}, {7}}, {{7}, {7}}, 10).cost == 0);
    puts("kmeans-lloyd: all tests passed");
    return 0;
}
