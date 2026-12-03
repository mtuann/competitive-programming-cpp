// Tests for random-sample-verify.cpp:
//  1. cross agrees with __int128 arithmetic, also at |coordinates| = 1e9 where doubles and int fail;
//  2. line_has equals a brute-force count for every pair and every need on random small point sets;
//  3. heavy_line is one-sided: "true" is always backed by a real line; with T = trials_for(q, 1e-9) it never
//     misses an existing line in 3000 random instances; and it says "false" on every instance without one;
//  4. one trial succeeds with the exact probability (fraction of ordered pairs i != j on a heavy line),
//     within 5 standard errors over 40000 trials: a biased or i == j pair fails here;
//  5. trials_for and hit_probability: (1 - q)^T <= eps < (1 - q)^(T - 1), q = 1 needs one trial.
#define main template_demo_main
#include "random-sample-verify.cpp"
#undef main

#include <cassert>
#include <set>
#include <utility>

static mt19937_64 trng(20261203);

int brute_max_line(const vector<Pt> &pts) {
    int n = (int)pts.size(), best = n >= 1 ? 1 : 0;
    for (int i = 0; i < n; ++i)
        for (int j = i + 1; j < n; ++j) {
            int c = 0;
            for (int k = 0; k < n; ++k) c += cross(pts[i], pts[j], pts[k]) == 0;
            best = max(best, c);
        }
    return best;
}

vector<Pt> random_grid_points(int n, int side) {
    set<pair<ll, ll>> used;
    vector<Pt> v;
    while ((int)v.size() < n) {
        ll x = (ll)(trng() % side), y = (ll)(trng() % side);
        if (used.insert({x, y}).second) v.push_back({x, y});
    }
    return v;
}

int main() {
    // 1. cross, exact at the extremes.
    for (int t = 0; t < 200000; ++t) {
        auto r = [] { return (ll)(trng() % 2000000001ULL) - 1000000000; };
        Pt o{r(), r()}, a{r(), r()}, b{r(), r()};
        __int128 want = (__int128)(a.x - o.x) * (b.y - o.y) - (__int128)(a.y - o.y) * (b.x - o.x);
        assert((__int128)cross(o, a, b) == want);
    }
    assert(cross({0, 0}, {1000000000, 999999999}, {999999999, 999999998}) == -1);   // doubles say 0
    assert(cross({0, 0}, {433494437, 267914296}, {701408733, 433494437}) == 1);      // Cassini: F43^2 - F42 F44
    assert(cross({0, 1000000000}, {1000000000, 0}, {500000000, 500000000}) == 0);

    // 2. line_has against a brute-force count.
    for (int t = 0; t < 3000; ++t) {
        int n = 2 + (int)(trng() % 10);
        vector<Pt> pts = random_grid_points(n, 4);
        for (int i = 0; i < n; ++i)
            for (int j = 0; j < n; ++j) {
                if (i == j) continue;
                int c = 0;
                for (int k = 0; k < n; ++k) c += cross(pts[i], pts[j], pts[k]) == 0;
                for (int need = 1; need <= n; ++need) assert(line_has(pts, pts[i], pts[j], need) == (c >= need));
            }
    }

    // 3. one-sided error.
    for (int t = 0; t < 3000; ++t) {
        int n = 1 + (int)(trng() % 12), p = 20 + (int)(trng() % 81);
        vector<Pt> pts = random_grid_points(n, 5);
        int need = (n * p + 99) / 100, best = brute_max_line(pts);
        bool exists = best >= need;
        int T = need <= 2 ? 1 : trials_for(hit_probability(n, need), 1e-9);
        bool got = heavy_line(pts, need, trng, T);
        if (got) assert(exists);                 // "true" is never wrong
        if (exists) assert(got);                 // misses with probability <= 1e-9 per instance
        if (!exists) assert(!heavy_line(pts, need, trng, 50));
    }

    // 4. the single-trial hit probability is the exact fraction of good ordered pairs.
    {
        vector<Pt> pts = {{0, 0}, {1, 1}, {2, 2}, {3, 3}, {5, 0}, {0, 7}, {4, 9}, {8, 1}, {9, 6}, {6, 4}};
        int n = (int)pts.size(), need = 4, good = 0;
        for (int i = 0; i < n; ++i)
            for (int j = 0; j < n; ++j)
                if (i != j) {
                    int c = 0;
                    for (int k = 0; k < n; ++k) c += cross(pts[i], pts[j], pts[k]) == 0;
                    good += c >= need;
                }
        double q = (double)good / (n * (n - 1));
        assert(good == 12);                      // only the 4 points of y = x: 4 * 3 ordered pairs
        int hits = 0, R = 40000;
        for (int r = 0; r < R; ++r) hits += heavy_line(pts, need, trng, 1);
        double se = sqrt(q * (1 - q) / R);
        assert(fabs((double)hits / R - q) < 5 * se);
    }

    // 5. trials_for and hit_probability.
    assert(fabs(hit_probability(15, 3) - 6.0 / 210) < 1e-15);
    assert(fabs(hit_probability(100000, 20000) - 0.0399983999839998) < 1e-12);
    for (double q : {0.01, 0.0285714, 0.04, 0.3, 0.5, 0.9, 0.999}) {
        for (double eps : {1e-3, 1e-9, 1e-12}) {
            int T = trials_for(q, eps);
            assert(T >= 1);
            assert(pow(1 - q, T) <= eps * (1 + 1e-12));
            if (T > 1) assert(pow(1 - q, T - 1) > eps);
        }
    }
    assert(trials_for(1.0, 1e-12) == 1);
    assert(trials_for(0.3, 1e-3) == 20);         // 0.7^19 = 1.14e-3, 0.7^20 = 7.98e-4
    puts("random-sample-verify: all tests passed");
    return 0;
}
