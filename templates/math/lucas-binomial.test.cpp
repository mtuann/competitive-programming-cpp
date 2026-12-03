// Stress test for lucas-binomial.cpp: binom(n, k) mod p against Pascal's triangle mod p for n < 700 and
// several primes, Pascal's rule C(n, k) = C(n-1, k-1) + C(n-1, k) for random n up to 10^18, the symmetry
// C(n, k) = C(n, n-k), and the worked example of the topic page.
#define main template_demo_main
#include "lucas-binomial.cpp"
#undef main

#include <cassert>
#include <random>

int main() {
    LucasCombPrime seven(7);
    assert(seven.binom(1000, 456) == 5);  // worked example: digits 2626 and 1221 in base 7
    assert(seven.binom(1000, 123) == 0);  // a digit of k exceeds the digit of n
    LucasCombPrime five(5);
    assert(five.binom(10, 5) == 2);       // the counterexample: 10! = 0 mod 5, yet C(10, 5) = 252 = 2
    assert(five.binom(3, 7) == 0 && five.binom(0, 0) == 1 && five.binom(-1, 0) == 0);

    const int N = 700;
    for (int p : {2, 3, 5, 7, 11, 13, 97, 101, 599, 1009}) {
        LucasCombPrime comb(p);
        vector<vector<int>> c(N, vector<int>(N, 0));
        for (int n = 0; n < N; ++n) {
            c[n][0] = 1 % p;
            for (int k = 1; k <= n; ++k) c[n][k] = (c[n - 1][k - 1] + (k < n ? c[n - 1][k] : 0)) % p;
            for (int k = 0; k <= n + 2 && k < N; ++k) assert(comb.binom(n, k) == (k <= n ? c[n][k] : 0));
        }
    }
    mt19937_64 rng(2026);
    for (int p : {2, 3, 7, 1000003, 9999991}) {
        LucasCombPrime comb(p);
        for (int it = 0; it < 3000; ++it) {
            long long n = 1 + rng() % 1000000000000000000LL, k = 1 + rng() % n;
            if (it % 3 == 0) k = min<long long>(n, 1 + rng() % 50);  // small k too
            assert((comb.binom(n - 1, k - 1) + comb.binom(n - 1, k)) % p == comb.binom(n, k));
            assert(comb.binom(n, k) == comb.binom(n, n - k));
        }
    }
    return 0;
}
