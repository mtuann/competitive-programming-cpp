// Stress test: montgomery-barrett.cpp against exact 128-bit products and plain % on random and extreme moduli.
#define main template_demo_main
#include "montgomery-barrett.cpp"
#undef main

#include <cassert>
#include <random>

static u64 mul_ref(u64 a, u64 b, u64 m) { return (u64)((u128)a * b % m); }
static u64 pow_ref(u64 a, u64 e, u64 m) {
    u64 r = 1 % m;
    a %= m;
    while (e > 0) {
        if (e & 1) r = mul_ref(r, a, m);
        a = mul_ref(a, a, m);
        e >>= 1;
    }
    return r;
}

static void check_montgomery(u64 m, mt19937_64& rng, int rounds) {
    Montgomery64 mg(m);
    assert(mg.m * (0 - mg.m_neg) == 1);   // m * m^(-1) = 1 mod 2^64
    for (int i = 0; i < rounds; ++i) {
        u64 a = rng() % m, b = rng() % m;
        u64 x = mg.to(a), y = mg.to(b);
        assert(x < m && y < m);
        assert(mg.from(x) == a);
        assert(mg.from(mg.mul(x, y)) == mul_ref(a, b, m));
        u64 e = rng() % 1000;
        assert(mg.pow(a, e) == pow_ref(a, e, m));
    }
    // extremes: 0, 1, m - 1, and a plain value above m (to() reduces it first)
    for (u64 a : {(u64)0, (u64)1, m - 1, m, 2 * m - 1, ~0ULL}) {
        assert(mg.from(mg.to(a)) == a % m);
        assert(mg.pow(a, 2) == mul_ref(a % m, a % m, m));
    }
    assert(mg.pow(5, 0) == 1 % m);
}

static void check_barrett(u32 m, mt19937_64& rng, int rounds) {
    Barrett32 br(m);
    for (int i = 0; i < rounds; ++i) {
        u32 a = (u32)(rng() % m), b = (u32)(rng() % m);
        assert(br.mul(a, b) == (u64)a * b % m);
        if (m >= 2) {
            u64 z = rng() >> 2;                  // any z < 2^62
            assert(br.reduce(z) == z % m);
        }
    }
    u32 t = m - 1;
    assert(br.mul(t, t) == (u64)t * t % m);
}

int main() {
    mt19937_64 rng(2026);
    // worked examples of the page
    Montgomery64 mg(1000000007);
    assert(mg.pow(3, 13) == 1594323 && mg.pow(2, 1000000006) == 1 && mg.pow(2, 500000003) == pow_ref(2, 500000003, 1000000007));
    assert(Barrett32(998244353).mul(998244352, 998244352) == 1);
    Montgomery64 small(97);   // 2^64 mod 97 is the Montgomery form of 1
    assert(small.to(1) == (u64)(((u128)1 << 64) % 97));
    // fixed moduli: tiny, common primes, 61-bit Mersenne prime, the largest prime below 2^63, odd 2^63 - 1
    for (u64 m : {1ULL, 3ULL, 5ULL, 97ULL, 998244353ULL, 1000000007ULL, (1ULL << 61) - 1, 999999999999999989ULL,
                  9223372036854775783ULL, (1ULL << 63) - 1})
        check_montgomery(m, rng, 20000);
    // random odd moduli of every size
    for (int round = 0; round < 3000; ++round) {
        int bits = 1 + (int)(rng() % 63);
        u64 m = (rng() >> (64 - bits)) | 1;
        check_montgomery(m, rng, 30);
    }
    // Fermat with Montgomery on a 62-bit prime (Miller-Rabin's workload)
    {
        const u64 P = 4611686018427387847ULL;   // the largest prime below 2^62
        Montgomery64 mp(P);
        for (int i = 0; i < 300; ++i) assert(mp.pow(1 + rng() % (P - 1), P - 1) == 1);
    }
    // Barrett: fixed and random moduli below 2^31
    for (u32 m : {1u, 2u, 3u, 1000000007u, 998244353u, 2147483647u}) check_barrett(m, rng, 20000);
    for (int round = 0; round < 3000; ++round) check_barrett(1 + (u32)(rng() % 2147483647u), rng, 50);
    cout << "montgomery-barrett: ok\n";
    return 0;
}
