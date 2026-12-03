// Stress test: merge_congruence, crt_system and linear_congruence against brute force.
#define main template_demo_main
#include "chinese-remainder.cpp"
#undef main

#include <cassert>
#include <numeric>
#include <random>

using i128 = __int128;

static bool holds(long long x, long long a, long long m) { return ((i128)x - a) % m == 0; }

// Smallest x in [0, lcm) with every congruence, by scanning; -1 if none. Small moduli only.
static long long brute_system(const vector<pair<long long, long long>>& eq, long long& L) {
    L = 1;
    for (auto [a, m] : eq) L = L / gcd(L, m) * m;
    for (long long x = 0; x < L; ++x) {
        bool ok = true;
        for (auto [a, m] : eq) ok = ok && holds(x, a, m);
        if (ok) return x;
    }
    return -1;
}

int main() {
    // The page's worked example and the counterexample.
    {
        CRTResult r = crt_system({{2, 6}, {4, 10}, {5, 7}});
        assert(r.ok && r.a == 194 && r.m == 210);
        r = merge_congruence(2, 6, 4, 10);
        assert(r.ok && r.a == 14 && r.m == 30);
        r = merge_congruence(1, 4, 2, 6);
        assert(!r.ok);
        r = crt_system({{2, 3}, {3, 5}, {2, 7}});  // Sunzi: 23 (mod 105)
        assert(r.ok && r.a == 23 && r.m == 105);
        r = crt_system({});
        assert(r.ok && r.a == 0 && r.m == 1);
        r = merge_congruence(-1, 4, 7, 8);  // negative residue is normalized
        assert(r.ok && r.a == 7 && r.m == 8);
        r = linear_congruence(6, 4, 10);  // 6x ≡ 4 (mod 10): x ≡ 4 (mod 5)
        assert(r.ok && r.a == 4 && r.m == 5);
        assert(!linear_congruence(6, 3, 10).ok);
    }
    mt19937_64 rng(20261202);
    auto rnd = [&](long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); };
    // Random small systems (shared factors are frequent): compare with scanning [0, lcm).
    for (int round = 0; round < 4000; ++round) {
        int k = (int)rnd(1, 4);
        vector<pair<long long, long long>> eq;
        for (int i = 0; i < k; ++i) {
            long long m = rnd(1, 10) * rnd(1, 3);
            eq.push_back({rnd(-30, 30), m});
        }
        long long L;
        long long x = brute_system(eq, L);
        CRTResult r = crt_system(eq);
        assert(r.ok == (x != -1));
        if (r.ok) assert(r.a == x && r.m == L);
    }
    // Linear congruences against scanning x in [0, m).
    for (long long m = 1; m <= 40; ++m)
        for (long long a = -5; a <= 45; ++a)
            for (long long b = -5; b <= 45; b += 3) {
                long long first = -1;
                for (long long x = 0; x < m && first < 0; ++x)
                    if (holds(a * x, b, m)) first = x;
                CRTResult r = linear_congruence(a, b, m);
                assert(r.ok == (first >= 0));
                if (r.ok) {
                    assert(r.a == first);
                    assert(r.m == m / gcd(m, norm_mod(a, m) == 0 ? m : norm_mod(a, m)));
                }
            }
    // Large: three moduli near 1e6 give a running modulus near 1e18, where (diff/g)·inv needs __int128.
    for (int round = 0; round < 2000; ++round) {
        vector<pair<long long, long long>> eq;
        long long x0 = rnd(0, 1000000000000000000LL);
        long long L = 1;
        for (int i = 0; i < 3; ++i) {
            long long m = rnd(900000, 1000000);
            eq.push_back({x0 % m, m});
            L = L / gcd(L, m) * m;
        }
        CRTResult r = crt_system(eq);  // consistent by construction (x0 solves it)
        assert(r.ok && r.m == L && 0 <= r.a && r.a < L && (x0 - r.a) % L == 0);
        for (auto [a, m] : eq) assert(holds(r.a, a, m));
    }
    // Two moduli at the edge: lcm close to 2^63.
    {
        long long m1 = 3037000493LL, m2 = 3037000453LL;  // coprime, product ≈ 9.22e18 < 2^63
        CRTResult r = merge_congruence(m1 - 1, m1, 5, m2);
        assert(r.ok && r.m == m1 * m2 && holds(r.a, m1 - 1, m1) && holds(r.a, 5, m2));
    }
    // A small modulus first and a huge one second: (diff/g)·inv reaches about (m2/g)^2 ≈ 1e37, so the
    // __int128 product is needed although the lcm (≈ 9e18) fits. With the larger modulus first, every
    // product stays below the lcm (the page's overflow bound).
    for (int round = 0; round < 2000; ++round) {
        long long m1 = rnd(2, 3), m2 = rnd(1000000000000000000LL, 3000000000000000000LL);
        if (gcd(m1, m2) != 1) m2 += 1;
        long long a1 = rnd(0, m1 - 1), a2 = rnd(0, m2 - 1);
        CRTResult r = merge_congruence(a1, m1, a2, m2);
        assert(r.ok && r.m == m1 * m2 && holds(r.a, a1, m1) && holds(r.a, a2, m2));
        CRTResult s = merge_congruence(a2, m2, a1, m1);  // same system, larger modulus first
        assert(s.ok && s.a == r.a && s.m == r.m);
    }
    // Inconsistency: pairwise check a_i ≡ a_j (mod gcd) decides solvability of the whole system.
    for (int round = 0; round < 3000; ++round) {
        vector<pair<long long, long long>> eq;
        int k = (int)rnd(2, 3);  // lcm <= (9e4)^3 < 2^63 (the template assumes the lcm fits)
        for (int i = 0; i < k; ++i) eq.push_back({rnd(0, 1000000), rnd(1, 300) * rnd(1, 300)});
        bool pairwise = true;
        for (int i = 0; i < k; ++i)
            for (int j = i + 1; j < k; ++j)
                pairwise = pairwise && (eq[i].first - eq[j].first) % gcd(eq[i].second, eq[j].second) == 0;
        CRTResult r = crt_system(eq);
        assert(r.ok == pairwise);
        if (r.ok) for (auto [a, m] : eq) assert(holds(r.a, a, m));
    }
    cout << "chinese-remainder: all tests passed\n";
    return 0;
}
