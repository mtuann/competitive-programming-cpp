// Stress test: modular-arithmetic.cpp against repeated multiplication, inverse search and exact 128-bit products.
#define main template_demo_main
#include "modular-arithmetic.cpp"
#undef main

#include <cassert>
#include <random>

static long long slow_pow(long long a, long long e, long long m) {  // e multiplications
    long long r = 1 % m;
    a %= m;
    if (a < 0) a += m;
    for (long long i = 0; i < e; ++i) r = (long long)((__int128)r * a % m);
    return r;
}

int main() {
    mt19937_64 rng(12345);
    // worked example and conventions
    assert(pow_mod(3, 13, 17) == 12);
    assert(mod_pow(0, 0) == 1 && pow_mod(0, 0, 7) == 1 && pow_mod(0, 5, 7) == 0);
    assert(pow_mod(2, 0, 1) == 0 && pow_mod(5, 3, 1) == 0);   // everything is 0 modulo 1
    assert(norm(-1) == MOD - 1 && norm(-MOD) == 0 && norm(2 * MOD + 3) == 3);
    assert(mod_pow(-2, 3) == MOD - 8);
    assert(mod_inv(5) * 5 % MOD == 1 && mod_inv(2) == 500000004);
    // CSES Exponentiation sample
    assert(mod_pow(3, 4) == 81 && mod_pow(2, 8) == 256 && mod_pow(123, 123) == 921450052);
    // small moduli against e multiplications
    for (long long m = 1; m <= 40; ++m)
        for (long long a = -10; a <= 40; ++a)
            for (long long e = 0; e <= 70; ++e) assert(pow_mod(a, e, m) == slow_pow(a, e, m));
    // MOD against slow power
    for (int round = 0; round < 2000; ++round) {
        long long a = (long long)(rng() % 2000000000ULL) - 1000000000LL, e = (long long)(rng() % 300);
        assert(mod_pow(a, e) == slow_pow(a, e, MOD));
        assert(pow_mod(a, e, MOD) == mod_pow(a, e));
    }
    // inverses: a * inv = 1 for random a, and Fermat a^(p-1) = 1
    for (int round = 0; round < 2000; ++round) {
        long long a = 1 + (long long)(rng() % (MOD - 1));
        assert(mod_inv(a) * a % MOD == 1);
        assert(mod_pow(a, MOD - 1) == 1);
    }
    // large moduli: mul_mod against exact 128-bit arithmetic, pow_mod against slow power for small e
    for (int round = 0; round < 20000; ++round) {
        long long m = 1 + (long long)(rng() >> 1);
        long long a = (long long)(rng() % (unsigned long long)m), b = (long long)(rng() % (unsigned long long)m);
        unsigned __int128 p = (unsigned __int128)a * b;
        assert(mul_mod(a, b, m) == (long long)(p % (unsigned __int128)m));
        long long e = (long long)(rng() % 40);
        assert(pow_mod(a, e, m) == slow_pow(a, e, m));
    }
    // a 60-bit prime modulus (the largest prime below 1e18): Fermat must hold
    const long long P = 999999999999999989LL;
    for (int round = 0; round < 200; ++round) {
        long long a = 1 + (long long)(rng() % (unsigned long long)(P - 1));
        assert(pow_mod(a, P - 1, P) == 1);
    }
    cout << "modular-arithmetic: ok\n";
    return 0;
}
