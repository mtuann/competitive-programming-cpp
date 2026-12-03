// Stress test for manhattan-distance.cpp:
//  1. manhattan(a, b) == chebyshev(rotate(a), rotate(b)) on random points (including |coords| = 1e9);
//  2. FarthestPair after each add vs an O(n^2) brute force over the points so far;
//  3. sum_all_pairs vs the O(n^2) sum (in __int128), including n = 1 and duplicates;
//  4. max_manhattan_kd for d = 1..5 vs brute force, and d = 2 agrees with FarthestPair;
//  5. the sum at CSES 3411's limits passes 2^63 (needs __int128);
//  6. the official samples: CSES 3410 -> 0 3 4 4 7, CSES 3411 -> 36.
#define main template_demo_main
#include "manhattan-distance.cpp"
#undef main

#include <cassert>
#include <random>

mt19937_64 trng(20261203);
ll rnd(ll lo, ll hi) { return lo + (ll)(trng() % (unsigned long long)(hi - lo + 1)); }

int main() {
    // samples
    {
        vector<Point> s = {{1, 1}, {3, 2}, {2, 4}, {2, 1}, {4, 5}};
        ll want[5] = {0, 3, 4, 4, 7};
        FarthestPair fp;
        for (int i = 0; i < 5; ++i) fp.add(s[i]), assert(fp.best() == want[i]);
        assert(sum_all_pairs(s) == 36);
    }
    for (int it = 0; it < 3000; ++it) {
        ll C = it % 3 == 0 ? 3 : it % 3 == 1 ? 1000 : 1000000000;
        int n = rnd(1, 40);
        vector<Point> p(n);
        for (auto& q : p) q = {rnd(-C, C), rnd(-C, C)};
        if (it % 7 == 0) p[0] = {C, -C}, p[n - 1] = {-C, C};
        FarthestPair fp;
        ll brute = 0;
        __int128 bsum = 0;
        for (int i = 0; i < n; ++i) {
            for (int j = 0; j < i; ++j) {
                ll d = manhattan(p[i], p[j]);
                assert(d == chebyshev(rotate(p[i]), rotate(p[j])));
                brute = max(brute, d), bsum += d;
            }
            fp.add(p[i]);
            assert(fp.best() == brute);
        }
        assert(sum_all_pairs(p) == bsum);
        vector<vector<ll>> pk(n);
        for (int i = 0; i < n; ++i) pk[i] = {p[i].x, p[i].y};
        assert(max_manhattan_kd(pk) == brute);
    }
    for (int it = 0; it < 2000; ++it) {
        int d = rnd(1, 5), n = rnd(1, 25);
        ll C = it % 2 ? 5 : 100000000;
        vector<vector<ll>> p(n, vector<ll>(d));
        for (auto& q : p) for (auto& c : q) c = rnd(-C, C);
        ll brute = 0;
        for (int i = 0; i < n; ++i)
            for (int j = 0; j < i; ++j) {
                ll s = 0;
                for (int c = 0; c < d; ++c) s += llabs(p[i][c] - p[j][c]);
                brute = max(brute, s);
            }
        assert(max_manhattan_kd(p) == brute);
    }
    {   // CSES 3411 at its limits: the answer passes 2^63 (half the points at -1e9, half at +1e9, both coordinates)
        int n = 200000;
        vector<Point> p(n);
        for (int i = 0; i < n; ++i) p[i] = i % 2 ? Point{1000000000, 1000000000} : Point{-1000000000, -1000000000};
        __int128 want = (__int128)(n / 2) * (n / 2) * 2000000000 * 2;
        assert(want > (__int128)LLONG_MAX && sum_all_pairs(p) == want);
    }
    assert(to_string128((__int128)-1234567890123456789LL * 1000) == "-1234567890123456789000");
    puts("manhattan-distance: all tests passed");
    return 0;
}
