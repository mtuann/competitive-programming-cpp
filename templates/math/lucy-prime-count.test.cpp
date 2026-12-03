// Stress test: PrimeCount::pi(v) for every v in Q_n against a sieve, for every n <= 2000 and random n up
// to 10^7 (including perfect squares, squares of primes and k (k + 1)); vals is Q_n, descending, with
// no repeats; known values pi(10^8) = 5761455, pi(10^9) = 50847534, pi(10^10) = 455052511 (OEIS A006880);
// the page's worked example (n = 30).
#define main template_demo_main
#include "lucy-prime-count.cpp"
#undef main

#include <cassert>
#include <cstdio>
#include <random>

int main() {
    const int LIM = 10000000;
    vector<int> pi(LIM + 1, 0);
    {
        vector<bool> comp(LIM + 1, false);
        for (long long i = 2; i <= LIM; ++i) {
            pi[i] = pi[i - 1] + !comp[i];
            if (!comp[i])
                for (long long j = i * i; j <= LIM; j += i) comp[j] = true;
        }
    }
    auto check = [&](long long n) {
        PrimeCount pc(n);
        vector<long long> q;
        for (long long l = 1; l <= n; l = n / (n / l) + 1) q.push_back(n / l);
        assert(pc.vals == q);
        for (size_t i = 1; i < q.size(); ++i) assert(q[i] < q[i - 1]);
        for (long long v : q) assert(pc.pi(v) == pi[v]);
        assert(count_primes(n) == pi[n]);
    };
    for (long long n = 1; n <= 2000; ++n) check(n);
    mt19937_64 rng(7);
    for (int it = 0; it < 60; ++it) check(1 + (long long)(rng() % LIM));
    for (long long k : {1000LL, 3161LL, 1009LL, 2003LL}) {
        check(k * k);
        check(k * k - 1);
        check(k * (k + 1));
    }
    check(LIM);
    // The worked example of the page.
    {
        PrimeCount pc(30);
        assert((pc.vals == vector<long long>{30, 15, 10, 7, 6, 5, 4, 3, 2, 1}));
        assert(pc.pi(30) == 10 && pc.pi(15) == 6 && pc.pi(10) == 4 && pc.pi(7) == 4);
    }
    assert(count_primes(100000000) == 5761455);
    assert(count_primes(1000000000) == 50847534);
    assert(count_primes(10000000000LL) == 455052511);
    assert(count_primes(1) == 0 && count_primes(2) == 1);
    puts("lucy-prime-count: all tests passed");
    return 0;
}
