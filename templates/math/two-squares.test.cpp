// Stress test: two-squares.cpp against a direct search over a (b = isqrt(n - a^2)) and the divisor formula
// r2(n) = 4 (d1(n) - d3(n)), on every n up to 20000, random n up to 10^12 and primes near 10^18.
#define main template_demo_main
#include "two-squares.cpp"
#undef main

#include <cassert>
#include <cmath>
#include <random>

static u64 isqrt_exact(u64 v) {
    u64 r = (u64)sqrtl((long double)v);
    while (r * r > v) --r;
    while ((r + 1) * (r + 1) <= v) ++r;
    return r;
}

static vector<pair<u64, u64>> brute(u64 n) {          // O(sqrt n)
    vector<pair<u64, u64>> out;
    for (u64 a = 0; a * a <= n; ++a) {
        u64 b = isqrt_exact(n - a * a);
        if (b * b == n - a * a) out.push_back({a, b});
    }
    return out;
}

static long long r2_divisors(u64 n) {                 // 4 * (#divisors = 1 mod 4 - #divisors = 3 mod 4)
    long long d1 = 0, d3 = 0;
    for (u64 d = 1; d <= n; ++d)
        if (n % d == 0) d1 += (d % 4 == 1), d3 += (d % 4 == 3);
    return 4 * (d1 - d3);
}

static bool is_prime_small(u64 n) {
    if (n < 2) return false;
    for (u64 p = 2; p * p <= n; ++p) if (n % p == 0) return false;
    return true;
}

int main() {
    // worked examples
    assert(prime_two_squares(13) == make_pair(3ULL, 2ULL) && prime_two_squares(2) == make_pair(1ULL, 1ULL));
    assert(all_two_squares(65, factorize_trial(65)) == (vector<pair<u64, u64>>{{1, 8}, {4, 7}, {7, 4}, {8, 1}}));
    assert(count_representations(factorize_trial(25)) == 12 && count_representations(factorize_trial(21)) == 0);
    assert(all_two_squares(0, {}) == (vector<pair<u64, u64>>{{0, 0}}));
    assert(all_two_squares(1, factorize_trial(1)) == (vector<pair<u64, u64>>{{0, 1}, {1, 0}}));
    assert(all_two_squares(9, factorize_trial(9)) == (vector<pair<u64, u64>>{{0, 3}, {3, 0}}));
    // Library Checker example_01 values
    assert(all_two_squares(25, factorize_trial(25)).size() == 4 && all_two_squares(125, factorize_trial(125)).size() == 4);
    assert(all_two_squares(1000000007, factorize_trial(1000000007)).empty());          // 1e9 + 7 = 3 mod 4
    assert(all_two_squares(536870912, factorize_trial(536870912)) == (vector<pair<u64, u64>>{{16384, 16384}}));   // 2^29 = 2 * (2^14)^2
    // every n up to 20000: pairs, the count formula and the criterion
    for (u64 n = 1; n <= 20000; ++n) {
        Fac f = factorize_trial(n);
        auto got = all_two_squares(n, f);
        assert(got == brute(n));
        assert((long long)count_representations(f) == r2_divisors(n));
        assert(is_sum_of_two_squares(f) == !got.empty());
    }
    // primes p = 1 mod 4: the pair really sums to p
    for (u64 p = 3; p <= 200000; ++p)
        if (p % 4 == 1 && is_prime_small(p)) {
            auto [a, b] = prime_two_squares(p);
            assert(a * a + b * b == p && a >= b);
        }
    // primes near 10^18 (998244353, 10^9 + 9 and two 60-bit primes, all = 1 mod 4)
    for (u64 p : {998244353ULL, 1000000009ULL, 1000000000000000009ULL, 999999999999999989ULL}) {
        assert(p % 4 == 1);
        auto [a, b] = prime_two_squares(p);
        assert((i128)a * a + (i128)b * b == (i128)p);
        Fac f = {{p, 1}};
        assert(all_two_squares(p, f).size() == 2);
    }
    // random n up to 10^12 with trial division, against the direct search
    mt19937_64 rng(4);
    for (int round = 0; round < 40; ++round) {
        u64 n = 1 + rng() % 1000000000000ULL;
        if (round % 2) { u64 a = rng() % 1000000, b = rng() % 1000000; n = a * a + b * b; if (n == 0) n = 1; }
        assert(all_two_squares(n, factorize_trial(n)) == brute(n));
    }
    // many representations: 5^2 * 13^2 * 17 * 29 * 37 * 41 (all = 1 mod 4) and its multiple by 9 and 2
    {
        u64 n = 25ULL * 169 * 17 * 29 * 37 * 41;
        for (u64 m : {n, 9 * n, 2 * n}) {
            auto got = all_two_squares(m, factorize_trial(m));
            assert(got == brute(m));
            assert(got.size() >= 100);
        }
    }
    cout << "two-squares: ok\n";
    return 0;
}
