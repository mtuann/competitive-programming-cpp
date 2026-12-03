// Stress test: factorize against trial division for every n <= 30000 and random n up to 10^12; against
// known factorisations built from random primes (semiprimes near 1e18, prime squares and cubes, many
// small primes, values up to 2^64 - 1); the page's worked example (rho_attempt(3599, 2, 1) = 59,
// 1517 needs the replay and gives 37, 8051 gives 97); rho_attempt on a prime returns n (no split exists);
// pollard_rho always returns a proper divisor; is_prime against trial division and known pseudoprimes.
#define main template_demo_main
#include "pollard-rho-factorize.cpp"
#undef main

#include <cassert>
#include <cstdio>

static vector<u64> trial(u64 n) {
    vector<u64> ps;
    for (u64 d = 2; d * d <= n; ++d)
        while (n % d == 0) ps.push_back(d), n /= d;
    if (n > 1) ps.push_back(n);
    return ps;
}
static mt19937_64 gen(12345);
static u64 rnd(u64 lo, u64 hi) { return lo + gen() % (hi - lo + 1); }
static u64 rand_prime(u64 lo, u64 hi) {
    for (;;) {
        u64 p = rnd(lo, hi);
        if (is_prime(p)) return p;
    }
}
static void check_known(vector<u64> ps) {  // ps: primes whose product fits in 64 bits
    sort(ps.begin(), ps.end());
    u64 n = 1;
    for (u64 p : ps) n *= p;
    if (factorize(n) != ps) {
        printf("factorize(%llu) wrong\n", n);
        assert(false);
    }
}

int main() {
    // The worked example and the counterexample of the page.
    assert(rho_attempt(3599, 2, 1) == 59);
    assert(rho_attempt(1517, 2, 1) == 37);
    assert(rho_attempt(8051, 2, 1) == 97);
    for (u64 p : {59ULL, 61ULL, 97ULL, 1000003ULL}) assert(rho_attempt(p, 2, 1) == p);
    assert((factorize(3599) == vector<u64>{59, 61}));
    assert(factorize(1).empty());
    assert((factorize(18446744073709551615ULL) == vector<u64>{3, 5, 17, 257, 641, 65537, 6700417}));
    assert((factorize(4295098369ULL) == vector<u64>{65537, 65537}));
    assert((factorize(999381247093216751ULL) == vector<u64>{999665081, 999716071}));

    // is_prime: trial division below 2e5, and known strong pseudoprimes are composite.
    for (u64 n = 0; n < 200000; ++n) assert(is_prime(n) == (n >= 2 && trial(n).size() == 1));
    for (u64 n : {561ULL, 2047ULL, 3215031751ULL, 341550071728321ULL, 3825123056546413051ULL}) assert(!is_prime(n));

    // Every n up to 30000, then random n up to 1e12, against trial division.
    for (u64 n = 1; n <= 30000; ++n) assert(factorize(n) == trial(n));
    for (int it = 0; it < 300; ++it) {
        u64 n = rnd(1, 1000000000000ULL);
        assert(factorize(n) == trial(n));
    }
    // pollard_rho returns a proper divisor of every odd composite (small ones too: 9, 15, 25, 49, ...).
    for (u64 n = 9; n < 5000; n += 2)
        if (!is_prime(n)) {
            u64 d = pollard_rho(n);
            assert(1 < d && d < n && n % d == 0);
        }

    // Known factorisations near the 64-bit limit.
    for (int it = 0; it < 60; ++it) {
        check_known({rand_prime(1000000000, 4000000000ULL), rand_prime(1000000000, 4000000000ULL)});  // < 1.6e19
        u64 p = rand_prime(1000000, 2000000);
        check_known({p, p, p});                                                                   // cubes
        u64 q = rand_prime(2000000000, 4294967295ULL);
        check_known({q, q});                                                                      // prime squares
        vector<u64> many;
        u128 prod = 1;
        for (;;) {
            u64 r = rand_prime(2, 300);
            if (prod * r >= ((u128)1 << 64)) break;
            prod *= r;
            many.push_back(r);
        }
        check_known(many);
        check_known({rand_prime(2, 100), rand_prime(1000000000000ULL, 4000000000000000ULL)});
    }
    puts("pollard-rho-factorize: all tests passed");
    return 0;
}
