// Stress test: miller-rabin.cpp against a sieve, trial division and the known strong pseudoprimes.
#define main template_demo_main
#include "miller-rabin.cpp"
#undef main

#include <cassert>
#include <random>
#include <vector>

static bool trial(u64 n) {  // 6k +- 1 trial division, O(sqrt n)
    if (n < 2) return false;
    if (n < 4) return true;
    if (n % 2 == 0 || n % 3 == 0) return false;
    for (u64 i = 5; i * i <= n; i += 6)
        if (n % i == 0 || n % (i + 2) == 0) return false;
    return true;
}

static u64 slow_mul(u64 a, u64 b, u64 m) {  // double-and-add, never above 2m < 2^65 thanks to the checks
    u64 r = 0;
    for (; b > 0; b >>= 1) {
        if (b & 1) r = (r >= m - a) ? r - (m - a) : r + a;
        a = (a >= m - a) ? a - (m - a) : a + a;
    }
    return r;
}

// true when n passes the strong test for every base in bases (n odd, n > every base)
static bool strong_liar_all(u64 n, std::vector<u64> bases) {
    u64 d = n - 1;
    int s = 0;
    while ((d & 1) == 0) d >>= 1, ++s;
    for (u64 a : bases)
        if (is_composite_witness(n, a, d, s)) return false;
    return true;
}

int main() {
    // every n below 2e6 against a sieve
    const int N = 2000000;
    std::vector<bool> comp(N + 1, false);
    comp[0] = comp[1] = true;
    for (int i = 2; (long long)i * i <= N; ++i)
        if (!comp[i])
            for (int j = i * i; j <= N; j += i) comp[j] = true;
    for (int n = 0; n <= N; ++n) assert(is_prime(n) == !comp[n]);

    // the smallest odd composites that fool the first k prime bases (OEIS A014233), all checked here
    assert(strong_liar_all(2047, {2}) && !is_prime(2047));
    assert(strong_liar_all(1373653, {2, 3}) && !is_prime(1373653));
    assert(strong_liar_all(25326001, {2, 3, 5}) && !is_prime(25326001));
    assert(strong_liar_all(3215031751ULL, {2, 3, 5, 7}) && !is_prime(3215031751ULL));
    assert(strong_liar_all(2152302898747ULL, {2, 3, 5, 7, 11}) && !is_prime(2152302898747ULL));
    assert(strong_liar_all(3474749660383ULL, {2, 3, 5, 7, 11, 13}) && !is_prime(3474749660383ULL));
    assert(strong_liar_all(341550071728321ULL, {2, 3, 5, 7, 11, 13, 17}) && !is_prime(341550071728321ULL));
    assert(strong_liar_all(3825123056546413051ULL, {2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31}));
    assert(!is_prime(3825123056546413051ULL));  // = 149491 * 747451 * 34233211, caught by base 37
    assert(strong_liar_all(4759123141ULL, {2, 7, 61}) && !is_prime(4759123141ULL));  // 48781 * 97561
    // Carmichael numbers (fool Fermat for every coprime base)
    for (u64 c : {561ULL, 1105ULL, 1729ULL, 2465ULL, 2821ULL, 6601ULL, 8911ULL, 252601ULL}) assert(!is_prime(c));

    // known primes and boundaries
    assert(is_prime(2) && is_prime(3) && is_prime(37) && is_prime(41) && !is_prime(1) && !is_prime(0));
    assert(is_prime(998244353) && is_prime(1000000007));
    assert(is_prime((1ULL << 61) - 1));                 // Mersenne prime
    assert(is_prime(18446744073709551557ULL));          // 2^64 - 59, the largest 64-bit prime
    assert(!is_prime(18446744073709551615ULL));         // 2^64 - 1
    assert(!is_prime(1000000000000000000ULL));
    assert(is_prime(1000000000000000003ULL));
    assert(!is_prime(4294967291ULL * 4294967279ULL));   // two primes just below 2^32

    std::mt19937_64 rng(2024);
    // random numbers up to 1e10 against trial division
    for (int round = 0; round < 3000; ++round) {
        u64 n = rng() % 10000000000ULL;
        assert(is_prime(n) == trial(n));
    }
    // products of two random primes near 2^31 are composite; their factors are prime
    for (int round = 0; round < 300; ++round) {
        u64 p, q;
        do p = (1ULL << 30) + rng() % (1ULL << 30); while (!trial(p));
        do q = (1ULL << 30) + rng() % (1ULL << 30); while (!trial(q));
        assert(is_prime(p) && is_prime(q) && !is_prime(p * q));
    }
    // mul_mod against double-and-add for moduli up to 2^64 - 1
    for (int round = 0; round < 20000; ++round) {
        u64 m = rng() | 1, a = rng() % m, b = rng() % m;
        assert(mul_mod(a, b, m) == slow_mul(a, b, m));
    }
    return 0;
}
