// Stress test: gcd_convolution and lcm_convolution against the O(n^2) definition on random arrays
// (small values, values near the modulus, all zeros, n = 1), the transform pairs against each other
// (zeta then Mobius is the identity, in both orders), and the divisor / multiple zeta transforms
// against their definitions by a divisor sieve.
#define main template_demo_main
#include "gcd-lcm-convolution.cpp"
#undef main

#include <cassert>
#include <numeric>
#include <random>

static mt19937_64 rng(31337);

static long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

int main() {
    const long long MOD = 998244353LL;

    // The demo numbers of the page: the Library Checker sample (N = 6, a = 1..6, b = 6..1).
    {
        vector<long long> a = {0, 1, 2, 3, 4, 5, 6}, b = {0, 6, 5, 4, 3, 2, 1};
        vector<long long> g = gcd_convolution(a, b, MOD), l = lcm_convolution(a, b, MOD);
        vector<long long> want_g = {0, 284, 90, 39, 12, 10, 6}, want_l = {0, 6, 27, 34, 65, 42, 125};
        assert(g == want_g && l == want_l);
    }

    for (int it = 0; it < 300; ++it) {
        int n = it < 10 ? 1 + it : (int)rnd(1, 60);
        long long mod = it % 4 == 0 ? 97 : MOD;
        vector<long long> a(n + 1, 0), b(n + 1, 0);
        for (int i = 1; i <= n; ++i) {
            if (it % 7 == 0) {  // all zeros
                a[i] = b[i] = 0;
            } else if (it % 3 == 0) {  // values just below the modulus
                a[i] = mod - 1 - rnd(0, 2);
                b[i] = mod - 1 - rnd(0, 2);
                if (a[i] < 0) a[i] = 0;
                if (b[i] < 0) b[i] = 0;
            } else {
                a[i] = rnd(0, mod - 1);
                b[i] = rnd(0, mod - 1);
            }
        }

        vector<long long> want_g(n + 1, 0), want_l(n + 1, 0);
        for (int i = 1; i <= n; ++i)
            for (int j = 1; j <= n; ++j) {
                long long prod = a[i] * b[j] % mod;
                int g = std::gcd(i, j);
                want_g[g] = (want_g[g] + prod) % mod;
                long long l = (long long)i / g * j;
                if (l <= n) want_l[(int)l] = (want_l[(int)l] + prod) % mod;
            }
        assert(gcd_convolution(a, b, mod) == want_g);
        assert(lcm_convolution(a, b, mod) == want_l);

        // zeta and Mobius are inverse in both orders.
        vector<long long> f = a, g1 = a;
        divisor_zeta(f, mod);
        divisor_mobius(f, mod);
        assert(f == a);
        multiple_zeta(g1, mod);
        multiple_mobius(g1, mod);
        assert(g1 == a);

        // The transforms match their definitions.
        vector<long long> dz = a, mz = a, want_dz(n + 1, 0), want_mz(n + 1, 0);
        divisor_zeta(dz, mod);
        multiple_zeta(mz, mod);
        for (int d = 1; d <= n; ++d)
            for (int m = d; m <= n; m += d) {
                want_dz[m] = (want_dz[m] + a[d]) % mod;
                want_mz[d] = (want_mz[d] + a[m]) % mod;
            }
        assert(dz == want_dz && mz == want_mz);
    }

    // A bigger run: n = 200000 must stay fast and must keep c[n] = a[n] * b[1] + a[1] * b[n] + ... only
    // through the pairs with lcm exactly n; check one easy identity instead: the gcd convolution of the
    // indicator of 1 with any array f gives back f (gcd(1, j) = 1 contributes everything to c[1]).
    {
        int n = 200000;
        vector<long long> e(n + 1, 0), f(n + 1, 0);
        e[1] = 1;
        long long total = 0;
        for (int i = 1; i <= n; ++i) {
            f[i] = rnd(0, MOD - 1);
            total = (total + f[i]) % MOD;
        }
        vector<long long> c = gcd_convolution(e, f, MOD);
        assert(c[1] == total);
        for (int k = 2; k <= n; ++k) assert(c[k] == 0);

        vector<long long> d = lcm_convolution(e, f, MOD);
        assert(d == f);  // lcm(1, j) = j
    }

    cout << "gcd-lcm-convolution: all tests passed\n";
    return 0;
}
