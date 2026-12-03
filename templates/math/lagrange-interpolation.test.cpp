// Stress test: lagrange_consecutive and lagrange_general against direct evaluation of random
// polynomials (Horner modulo MOD), at points inside 0..d (stored value), just above d, random 63-bit
// points and points congruent to a small value modulo MOD; sums of k-th powers against direct sums;
// the binomial C(x, d) at x = MOD + r against Lucas' theorem; the page's worked example.
#define main template_demo_main
#include "lagrange-interpolation.cpp"
#undef main

#include <cassert>
#include <random>

static long long horner(const vector<long long>& c, long long x) {
    x %= MOD;
    long long r = 0;
    for (size_t i = c.size(); i-- > 0;) r = (r * x + c[i]) % MOD;
    return r;
}

int main() {
    // Worked example of the page: f(i) = 0^2 + ... + i^2, d = 3, f(6) = 91.
    assert(lagrange_consecutive({0, 1, 5, 14}, 6) == 91);
    assert(lagrange_general({0, 1, 2, 3}, {0, 1, 5, 14}, 6) == 91);
    // x inside 0..d returns the stored value; d = 0 is a constant.
    assert(lagrange_consecutive({0, 1, 5, 14}, 2) == 5);
    assert(lagrange_consecutive({7}, 123456789012345LL) == 7);
    // x = MOD + 2 is congruent to 2: the stored value again.
    assert(lagrange_consecutive({0, 1, 5, 14}, MOD + 2) == 5);

    mt19937_64 rng(2026);
    auto rnd = [&](long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); };
    for (int it = 0; it < 3000; ++it) {
        int d = (int)rnd(0, it < 2000 ? 12 : 300);
        vector<long long> c(d + 1);
        for (auto& v : c) v = rnd(0, MOD - 1);
        vector<long long> y(d + 1);
        for (int i = 0; i <= d; ++i) y[i] = horner(c, i);
        long long x;
        switch (it % 5) {
            case 0: x = rnd(0, d); break;                          // a stored point
            case 1: x = d + rnd(1, 3); break;                      // just above d
            case 2: x = rnd(0, MOD - 1); break;                    // any residue
            case 3: x = (long long)(rng() >> 1); break;            // up to 2^63 - 1
            default: x = MOD * rnd(1, 9) + rnd(0, d + 2); break;   // congruent to a small value
        }
        long long want = horner(c, x);
        assert(lagrange_consecutive(y, x) == want);
        if (d <= 40) {
            vector<long long> xs(d + 1), ys(d + 1);
            for (int i = 0; i <= d; ++i) {
                xs[i] = rnd(0, MOD - 1);
                for (int j = 0; j < i; ++j)
                    if (xs[j] == xs[i]) xs[i] = (xs[i] + 1) % MOD, j = -1;  // keep points distinct
                ys[i] = horner(c, xs[i]);
            }
            assert(lagrange_general(xs, ys, x) == want);
        }
    }

    // Sums of k-th powers: S(n) = 1^k + ... + n^k has degree k + 1.
    for (int k = 0; k <= 25; ++k) {
        int d = k + 1;
        vector<long long> y(d + 1, 0);
        for (int i = 1; i <= d; ++i) y[i] = (y[i - 1] + power(i, k)) % MOD;
        long long s = 0;
        for (int n = 1; n <= 400; ++n) {
            s = (s + power(n, k)) % MOD;
            assert(lagrange_consecutive(y, n) == s);
        }
    }

    // C(x, d) is a polynomial of degree d with rational coefficients; at x = MOD + r (r < MOD)
    // Lucas gives C(MOD + r, d) = C(1, 0) * C(r, d) = C(r, d) modulo MOD.
    for (int d = 0; d <= 30; ++d) {
        vector<long long> y(d + 1, 0);
        y[d] = 1;  // C(i, d) = 0 for i < d, 1 for i = d
        for (long long r : {0LL, 1LL, (long long)d, (long long)d + 1, 1000LL, 99999LL}) {
            long long want = 1;  // C(r, d) by the product formula, r small
            if (r < d) want = 0;
            else {
                for (int j = 0; j < d; ++j) want = want * ((r - j) % MOD) % MOD;
                long long f = 1;
                for (int j = 1; j <= d; ++j) f = f * j % MOD;
                want = want * power(f, MOD - 2) % MOD;
            }
            assert(lagrange_consecutive(y, MOD + r) == want);
            assert(lagrange_consecutive(y, r) == want);
        }
    }
    cout << "lagrange-interpolation: all tests passed\n";
}
