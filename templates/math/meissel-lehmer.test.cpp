// Stress test: meissel_lehmer(n) against a sieve for every n <= 3000 and random n up to 2 * 10^7 (plus
// squares and cubes of primes, where the cut-offs a = pi(cbrt n) and b = pi(sqrt n) change); phi(x, a)
// against its definition for small x and every a; the page's worked example phi(100, 2) = 33, P2 = 9;
// known values pi(10^9) = 50847534, pi(10^10) = 455052511, pi(10^11) = 4118054813 (OEIS A006880);
// agreement with lucy-prime-count.cpp on random n up to 10^10.
#define main template_demo_main
#include "meissel-lehmer.cpp"
#undef main
#define main lucy_demo_main
#include "lucy-prime-count.cpp"
#undef main

#include <cassert>
#include <cstdio>
#include <random>

int main() {
    const int LIM = 20000000;
    vector<int> pi(LIM + 1, 0);
    vector<char> comp(LIM + 1, 0);
    vector<int> primes;
    for (long long i = 2; i <= LIM; ++i) {
        pi[i] = pi[i - 1] + !comp[i];
        if (!comp[i]) {
            primes.push_back((int)i);
            for (long long j = i * i; j <= LIM; j += i) comp[j] = 1;
        }
    }
    for (long long n = 0; n <= 3000; ++n) assert(meissel_lehmer(n) == (n < 2 ? 0 : pi[n]));
    mt19937_64 rng(11);
    for (int it = 0; it < 40; ++it) {
        long long n = 1 + (long long)(rng() % LIM);
        assert(meissel_lehmer(n) == pi[n]);
    }
    for (long long q : {97LL, 101LL, 211LL, 1009LL, 4001LL}) {
        for (long long n : {q * q - 1, q * q, q * q + 1, q * q * q - 1, q * q * q, q * q * q + 1})
            if (n <= LIM) assert(meissel_lehmer(n) == pi[n]);
    }
    // phi(x, a) against the definition: 1..x with no prime factor among the first a primes.
    {
        MeisselLehmer ml(1000000);
        for (long long x = 0; x <= 2000; x += 7)
            for (int a = 0; a <= 30; ++a) {  // a <= 6 uses the table, larger a the recursion and the leaves
                long long cnt = 0;
                for (long long m = 1; m <= x; ++m) {
                    bool ok = true;
                    for (int i = 0; i < a && ok; ++i) ok = m % primes[i] != 0;
                    cnt += ok;
                }
                assert(ml.phi(x, a) == cnt);
            }
    }
    // The worked example of the page: n = 100, a = pi(4) = 2, b = pi(10) = 4.
    {
        MeisselLehmer ml(100);
        assert(ml.phi(100, 2) == 33 && ml.phi(100, 1) == 50 && ml.phi(33, 1) == 17);
        assert(ml.phi(100, 4) == 22);  // Legendre: pi(100) = phi(100, 4) + 4 - 1
        long long p2 = (ml.pi_small(100 / 5) - 2) + (ml.pi_small(100 / 7) - 3);
        assert(p2 == 9 && ml.count() == 25);
    }
    for (int it = 0; it < 6; ++it) {
        long long n = 1 + (long long)(rng() % 10000000000ULL);
        assert(meissel_lehmer(n) == count_primes(n));
    }
    assert(meissel_lehmer(1000000000) == 50847534);
    assert(meissel_lehmer(10000000000LL) == 455052511);
    assert(meissel_lehmer(100000000000LL) == 4118054813LL);
    puts("meissel-lehmer: all tests passed");
    return 0;
}
