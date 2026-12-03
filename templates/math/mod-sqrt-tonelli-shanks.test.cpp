// Stress test: sqrt_mod against brute force for every prime p < 2000 and every a in [0, p) (existence,
// root correct, the smaller root returned); the page's worked example (5 mod 41 -> 13); random residues
// and non-residues for primes with a long power-of-two part (998244353, 2013265921, 3 * 2^30 + 1,
// 4179340454199820289 = 29 * 2^57 + 1) and for 2^61 - 1 and the largest prime below 2^62;
// euler_criterion against brute force.
#define main template_demo_main
#include "mod-sqrt-tonelli-shanks.cpp"
#undef main

#include <cassert>
#include <cstdio>
#include <random>
#include <vector>

static bool small_prime(long long n) {
    if (n < 2) return false;
    for (long long d = 2; d * d <= n; ++d)
        if (n % d == 0) return false;
    return true;
}

int main() {
    assert(sqrt_mod(5, 41) == 13);
    assert(sqrt_mod(10, 13) == 6 && sqrt_mod(3, 7) == -1 && sqrt_mod(-4, 5) == 1);

    // Every prime below 2000, every a: compare with the full table of squares.
    for (long long p = 2; p < 2000; ++p) {
        if (!small_prime(p)) continue;
        std::vector<long long> smallest(p, -1);
        for (long long x = p - 1; x >= 0; --x) smallest[x * x % p] = x;
        for (long long a = 0; a < p; ++a) {
            long long r = sqrt_mod(a, p);
            assert(r == smallest[a]);  // -1 exactly for non-residues; otherwise min(x, p - x)
            if (p > 2) {
                long long e = euler_criterion(a, p);
                assert(e == (a == 0 ? 0 : smallest[a] >= 0 ? 1 : p - 1));
            }
        }
    }

    // Big primes: squares must give a root, (non-residue) * square must give -1.
    std::mt19937_64 gen(2026);
    for (long long p : {998244353LL, 2013265921LL, 3221225473LL, 1000000007LL, 2305843009213693951LL,
                        4179340454199820289LL, 4611686018427387847LL}) {
        long long z = 2;
        while (euler_criterion(z, p) != p - 1) ++z;
        for (int it = 0; it < 2000; ++it) {
            long long x = (long long)(gen() % (unsigned long long)p);
            long long a = mul_mod(x, x, p);
            long long r = sqrt_mod(a, p);
            assert(r >= 0 && r <= p - r && mul_mod(r, r, p) == a);
            assert(r == x || r == p - x);
            if (a != 0) assert(sqrt_mod(mul_mod(a, z, p), p) == -1);
        }
        assert(sqrt_mod(1, p) == 1 && sqrt_mod(0, p) == 0);
        assert((sqrt_mod(p - 1, p) != -1) == (p % 4 == 1));  // -1 is a square iff p = 1 (mod 4)
    }
    puts("mod-sqrt-tonelli-shanks: all tests passed");
    return 0;
}
