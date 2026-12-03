// Stress test: Burnside counts against explicit orbit enumeration (canonical forms) on small n, m.
#define main template_demo_main
#include "burnside-cyclic-necklaces.cpp"
#undef main

#include <algorithm>
#include <cassert>
#include <random>
#include <set>

// All colourings of n positions with m colours, as base-m digit vectors; count distinct canonical forms.
static long long brute_orbits(int n, int m, bool flips) {
    set<vector<int>> seen;
    vector<int> s(n, 0);
    while (true) {
        vector<int> best = s;
        for (int r = 0; r < n; ++r) {
            vector<int> t(n);
            for (int i = 0; i < n; ++i) t[(i + r) % n] = s[i];
            best = min(best, t);
            if (flips) {
                reverse(t.begin(), t.end());
                best = min(best, t);
            }
        }
        seen.insert(best);
        int i = 0;
        while (i < n && s[i] == m - 1) s[i++] = 0;
        if (i == n) break;
        ++s[i];
    }
    return (long long)seen.size();
}

static vector<vector<int>> rotation_group(int n) {
    vector<vector<int>> g;
    for (int r = 0; r < n; ++r) {
        vector<int> p(n);
        for (int i = 0; i < n; ++i) p[i] = (i + r) % n;
        g.push_back(p);
    }
    return g;
}

int main() {
    assert(count_necklaces(4, 3) == 24);                 // CSES sample
    assert(count_necklaces(6, 2) == 14 && count_necklaces_divisors(6, 2) == 14);
    assert(count_bracelets(6, 2) == 13);
    assert(count_necklaces(1, 1) == 1 && count_necklaces(1, 1000000) == 1000000);
    // cycle_count on known permutations
    assert(cycle_count({0, 1, 2}) == 3 && cycle_count({1, 2, 0}) == 1 && cycle_count({1, 0, 3, 2}) == 2);
    for (int n = 1; n <= 30; ++n)
        for (int r = 0; r < n; ++r) {
            vector<int> p(n);
            for (int i = 0; i < n; ++i) p[i] = (i + r) % n;
            assert(cycle_count(p) == gcd(n, r));         // gcd(n, 0) = n
        }
    // exact orbit counts (small enough to enumerate)
    for (int n = 1; n <= 8; ++n)
        for (int m = 1; m <= 4; ++m) {
            long long total = 1;
            for (int i = 0; i < n; ++i) total *= m;
            if (total > 70000) continue;
            long long necklaces = brute_orbits(n, m, false), bracelets = brute_orbits(n, m, true);
            assert(count_necklaces(n, m) == necklaces);
            assert(count_necklaces_divisors(n, m) == necklaces);
            assert(burnside_orbits(rotation_group(n), m) == necklaces);
            assert(count_bracelets(n, m) == bracelets);
        }
    // the two necklace formulas agree on large and random inputs (modular values)
    mt19937_64 rng(20261203);
    for (int round = 0; round < 300; ++round) {
        long long n = 1 + (long long)(rng() % 3000), m = 1 + (long long)(rng() % 2000000);
        assert(count_necklaces(n, m) == count_necklaces_divisors(n, m));
    }
    assert(count_necklaces(1000000, 1000000) == count_necklaces_divisors(1000000, 1000000));
    // bracelet sum of fixed points, recomputed by walking the 2n permutations explicitly
    for (int n = 1; n <= 40; ++n) {
        vector<vector<int>> g = rotation_group(n);
        for (int r = 0; r < n; ++r) {
            vector<int> p(n);
            for (int i = 0; i < n; ++i) p[i] = ((r - i) % n + n) % n;   // reflection i -> r - i
            g.push_back(p);
        }
        for (long long m : {2LL, 3LL, 999999937LL})
            assert(burnside_orbits(g, m) == count_bracelets(n, m));
    }
    // a non-group set of symmetries gives a wrong "average": {identity, rotation by 1} on n = 4, m = 2
    {
        vector<vector<int>> half = {{0, 1, 2, 3}, {1, 2, 3, 0}};
        assert(burnside_orbits(half, 2) == 9 && brute_orbits(4, 2, false) == 6);
    }
    cout << "burnside-cyclic-necklaces: OK\n";
    return 0;
}
