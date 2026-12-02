// Stress test: number-theory-basics.cpp against direct definitions (divisor loops) on many values.
#define main template_demo_main
#include "number-theory-basics.cpp"
#undef main

#include <cassert>
#include <random>

static long long brute_gcd(long long a, long long b) {
    a = a < 0 ? -a : a;
    b = b < 0 ? -b : b;
    if (a == 0) return b;
    if (b == 0) return a;
    for (long long d = min(a, b); d >= 1; --d)
        if (a % d == 0 && b % d == 0) return d;
    return 1;
}

static int brute_tau(int x) {
    int c = 0;
    for (int d = 1; d <= x; ++d) c += x % d == 0;
    return c;
}

static int smallest_divisor(int x) {
    for (int d = 2; d <= x; ++d)
        if (x % d == 0) return d;
    return 0;
}

static long long product(const vector<pair<long long, int>> &f) {
    long long r = 1;
    for (auto [p, e] : f)
        for (int k = 0; k < e; ++k) r *= p;
    return r;
}

int main() {
    // Edge cases: gcd with zero and negative values, lcm with zero, x = 1.
    assert(gcd_ll(0, 0) == 0 && gcd_ll(0, 7) == 7 && gcd_ll(7, 0) == 7);
    assert(gcd_ll(4, -6) == 2 && gcd_ll(-4, 6) == 2 && gcd_ll(-4, -6) == 2);
    assert(lcm_ll(0, 5) == 0 && lcm_ll(0, 0) == 0 && lcm_ll(4, 6) == 12);
    assert(lcm_ll(1000000000LL, 999999999LL) == 999999999000000000LL);
    assert(factorize_trial(1).empty());
    {
        vector<int> spf = build_spf(1);
        assert(spf.size() == 2 && spf[0] == 0 && spf[1] == 0);
        spf = build_spf(2);
        assert(spf[2] == 2 && count_divisors(1, spf) == 1);
    }
    // The worked example on the topic page (n = 16, queries 12, 16, 13) and the CSES sample.
    {
        vector<int> spf = build_spf(18);
        vector<int> expect = {0, 0, 2, 3, 2, 5, 2, 7, 2, 3, 2, 11, 2, 13, 2, 3, 2, 17, 2};
        assert(spf == expect);
        assert(count_divisors(12, spf) == 6 && count_divisors(16, spf) == 5 && count_divisors(13, spf) == 2);
        assert(count_divisors(17, spf) == 2 && count_divisors(18, spf) == 6);
        assert((factorize_with_spf(12, spf) == vector<pair<int, int>>{{2, 2}, {3, 1}}));
    }
    // 360 and 840 from the page; 720720 has the most divisors below 1e6 (240).
    {
        vector<int> spf = build_spf(1000000);
        assert(gcd_ll(360, 840) == 120 && lcm_ll(360, 840) == 2520);
        assert(count_divisors(360, spf) == 24 && count_divisors(720720, spf) == 240);
        long long best = 0;
        int primes = 0;
        for (int x = 1; x <= 1000000; ++x) {
            best = max(best, count_divisors(x, spf));
            primes += spf[x] == x;
        }
        assert(best == 240 && primes == 78498);
    }
    // Trial division on large values: a prime near 1e12 and the square of a prime near 1e9.
    {
        auto f = factorize_trial(999999999989LL);
        assert(f.size() == 1 && f[0].first == 999999999989LL && f[0].second == 1);
        f = factorize_trial(999999937LL * 999999937LL);
        assert(f.size() == 1 && f[0].first == 999999937LL && f[0].second == 2);
        f = factorize_trial(6LL * 1000000007LL);
        assert(product(f) == 6000000042LL && f.size() == 3);
    }
    // Random checks against the definitions.
    mt19937_64 rng(20261202);
    const int N = 3000;
    vector<int> spf = build_spf(N);
    for (int x = 2; x <= N; ++x) assert(spf[x] == smallest_divisor(x));
    for (int x = 1; x <= N; ++x) {
        assert(count_divisors(x, spf) == brute_tau(x));
        auto f = factorize_trial(x);
        long long prod = product(f);
        assert(prod == x);
        auto g = factorize_with_spf(x, spf);
        assert(g.size() == f.size());
        for (size_t k = 0; k < g.size(); ++k) assert(g[k].first == f[k].first && g[k].second == f[k].second);
    }
    for (int round = 0; round < 3000; ++round) {
        long long a = (long long)(rng() % 2001) - 1000, b = (long long)(rng() % 2001) - 1000;
        assert(gcd_ll(a, b) == brute_gcd(a, b));
        if (a > 0 && b > 0) {
            long long l = lcm_ll(a, b);
            assert(l % a == 0 && l % b == 0);
            for (long long m = max(a, b); m < l; ++m) assert(!(m % a == 0 && m % b == 0));
        }
    }
    cout << "number-theory-basics: ok\n";
    return 0;
}
