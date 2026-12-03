// Stress test: Comb (factorial / inverse-factorial tables) against Pascal's triangle and direct products.
#define main template_demo_main
#include "factorial-binomial-mod.cpp"
#undef main

#include <cassert>
#include <random>

int main() {
    // The page's numbers: the motivating sample C(4, 2) = 6, the worked example modulo 11.
    {
        Comb c(4, 1000000007LL);
        assert(c.binom(4, 2) == 6);
        Comb s(6, 11);
        assert(s.fact[6] == 5 && s.inv_fact[6] == 9 && s.binom(6, 2) == 4);   // 720 ≡ 5, 5·9 ≡ 1, 15 ≡ 4
        assert(s.binom(6, 7) == 0 && s.binom(-1, 0) == 0 && s.binom(7, 1) == 0);  // outside the table
        assert(s.perm(6, 2) == 30 % 11 && s.perm(6, 0) == 1);
    }
    // Several primes, small and large: every C(n, k) with n <= N against Pascal's rule modulo p.
    for (long long p : {2LL, 3LL, 13LL, 101LL, 998244353LL, 1000000007LL}) {
        int N = (int)min<long long>(p - 1, 600);
        Comb c(N, p);
        vector<long long> row(1, 1 % p);   // row n of Pascal's triangle modulo p
        for (int n = 0; n <= N; ++n) {
            if (n > 0) {
                vector<long long> nxt(n + 1, 1 % p);
                for (int k = 1; k < n; ++k) nxt[k] = (row[k - 1] + row[k]) % p;
                row = nxt;
            }
            for (int k = 0; k <= n; ++k) assert(c.binom(n, k) == row[k]);
            long long prod = 1 % p;        // n (n-1) ... (n-k+1)
            for (int k = 0; k <= n; ++k) {
                assert(c.perm(n, k) == prod);
                prod = prod * ((n - k) % p) % p;
            }
        }
        for (int i = 0; i <= N; ++i) assert(c.fact[i] * c.inv_fact[i] % p == 1);
    }
    // n >= p breaks the tables (the page's counterexample): C(6, 1) ≡ 1 (mod 5) but fact[5] = 0.
    {
        Comb bad(6, 5);
        assert(bad.fact[5] == 0 && bad.binom(6, 1) == 0);   // wrong: the true value is 6 mod 5 = 1
    }
    // A large table (the motivating problem's size): spot checks with random n, k.
    {
        const long long P = 1000000007LL;
        Comb c(2000000, P);
        mt19937_64 rng(20261202);
        for (int t = 0; t < 300; ++t) {
            int n = (int)(rng() % 2000001), k = (int)(rng() % 60);
            long long num = 1, den = 1;   // C(n, k) = n (n-1)...(n-k+1) / k!
            for (int i = 0; i < k; ++i) num = num * ((n - i) % P + P) % P, den = den * (i + 1) % P;
            long long want = k > n ? 0 : num * mod_pow(den, P - 2, P) % P;
            assert(c.binom(n, k) == want && c.binom(n, n - k) == (k > n ? 0 : want));
        }
    }
    cout << "factorial-binomial-mod: OK\n";
    return 0;
}
