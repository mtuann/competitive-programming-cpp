// Stress test for discrete-log-bsgs.cpp: discrete_log(a, b, m) against walking a^0, a^1, ... for every
// (a, b) with m <= 60 and random triples with m <= 5000; the worked examples of the topic page; and
// large moduli, where the answer is checked by a^x = b and x <= the exponent that built b.
#define main template_demo_main
#include "discrete-log-bsgs.cpp"
#undef main

#include <cassert>
#include <random>

long long brute(long long a, long long b, long long m) {
    long long cur = 1 % m;
    for (long long k = 0; k <= m + 31; ++k) {
        if (cur == b) return k;
        cur = cur * a % m;
    }
    return -1;
}
long long dl(long long a, long long b, long long m) {
    auto r = discrete_log(a, b, m);
    return r ? *r : -1;
}

int main() {
    // worked examples of the page
    assert(dl(2, 10, 29) == 23);  // baby steps 2^0..2^6, match at p = 3, q = 5
    assert(dl(8, 6, 10) == 4);    // one gcd step (add = 1), then 3^x = 2 (mod 5): x = 3
    assert(dl(2, 6, 8) == -1);    // the counterexample: no solution, though a^(pn) = b a^q has one
    assert(dl(3, 3, 13) == 1);    // repeated baby step: the first q must win
    assert(dl(2, 2, 8) == 1);     // answer found inside the reduction (b == k)
    assert(dl(0, 0, 1) == 0 && dl(0, 0, 7) == 1 && dl(0, 1, 7) == 0 && dl(0, 3, 7) == -1);
    // sample of Library Checker Discrete Logarithm Mod
    assert(dl(2, 1, 5) == 0 && dl(4, 7, 10) == -1 && dl(8, 6, 10) == 4 && dl(5, 2, 11) == -1 && dl(5, 9, 11) == 4);
    assert(dl(0, 2, 4) == -1);
    // negative and unreduced inputs
    assert(dl(-3, 2, 5) == dl(2, 2, 5) && dl(12, 7, 5) == dl(2, 2, 5));

    for (long long m = 1; m <= 60; ++m)
        for (long long a = 0; a < m; ++a)
            for (long long b = 0; b < m; ++b) assert(dl(a, b, m) == brute(a, b, m));

    std::mt19937_64 rng(2026);
    for (int it = 0; it < 20000; ++it) {
        long long m = 1 + rng() % 5000, a = rng() % m, b = (rng() & 1) ? pow_mod(a, rng() % 10000, m) : rng() % m;
        assert(dl(a, b, m) == brute(a, b, m));
    }
    // large moduli: correctness of the residue and an upper bound on the minimum
    for (int it = 0; it < 200; ++it) {
        long long m = 1 + rng() % 1000000000000LL, a = rng() % m, k = rng() % 1000000000000LL;
        long long b = pow_mod(a, k, m);
        long long x = dl(a, b, m);
        assert(x >= 0 && x <= k && pow_mod(a, x, m) == b);
    }
    // a prime with a primitive root: the answer is the exponent itself when it is below p - 1
    const long long p = 999999937, g = 11;
    for (long long k : {0LL, 1LL, 31622LL, 31623LL, 999999935LL}) assert(dl(g, pow_mod(g, k, p), p) == k);
    return 0;
}
