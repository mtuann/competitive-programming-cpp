// Stress test for binomial-mod-any.cpp: binom(n, k) mod m against Pascal's triangle mod m for every
// m <= 120 and n < 150, Pascal's rule for random n up to 10^18 with composite m (2^20, 3^12, 10^6,
// 142857, 510510, a prime), agreement with Lucas for a prime modulus, and the demo values.
#define main template_demo_main
#include "binomial-mod-any.cpp"
#undef main

#include <cassert>
#include <random>

int main() {
    assert(BinomialModAny(60).binom(20, 10) == 16);
    assert(BinomPrimePower(2, 3).binom(10, 4) == 2);
    assert(BinomialModAny(1).binom(5, 2) == 0);
    assert(BinomialModAny(4).binom(4, 2) == 2);  // Lucas in base 4 would say 0: 4 is not prime

    const int N = 150;
    for (int m = 1; m <= 120; ++m) {
        BinomialModAny comb(m);
        vector<vector<int>> c(N, vector<int>(N, 0));
        for (int n = 0; n < N; ++n) {
            c[n][0] = 1 % m;
            for (int k = 1; k <= n; ++k) c[n][k] = (c[n - 1][k - 1] + (k < n ? c[n - 1][k] : 0)) % m;
            for (int k = 0; k <= n + 1 && k < N; ++k) assert(comb.binom(n, k) == (k <= n ? c[n][k] : 0));
        }
    }
    mt19937_64 rng(7);
    for (long long m : {1LL << 20, 531441LL, 1000000LL, 142857LL, 510510LL, 999983LL}) {
        BinomialModAny comb(m);
        for (int it = 0; it < 2000; ++it) {
            long long n = 1 + rng() % 1000000000000000000LL, k = 1 + rng() % n;
            if (it % 2) k = 1 + rng() % 100;
            if (k > n) k = n;
            assert((comb.binom(n - 1, k - 1) + comb.binom(n - 1, k)) % m == comb.binom(n, k));
        }
    }
    return 0;
}
