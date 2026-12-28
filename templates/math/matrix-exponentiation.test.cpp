// Stress test: mat_pow, multiply_vec and nth_term against repeated multiplication and direct DP.
#define main template_demo_main
#include "matrix-exponentiation.cpp"
#undef main

#include <cassert>
#include <random>

static long long dp_term(const vector<long long>& c, const vector<long long>& init, long long n) {
    int k = (int)c.size();
    vector<long long> f(init);
    for (long long i = k; i <= n; ++i) {
        long long v = 0;
        for (int j = 0; j < k; ++j) v = (v + (long long)((__int128)c[j] * f[i - 1 - j] % MOD)) % MOD;
        if (v < 0) v += MOD;
        f.push_back(v);
    }
    return (f[n] % MOD + MOD) % MOD;
}

static bool same(const Matrix& x, const Matrix& y) { return x.a == y.a; }

int main() {
    // Fibonacci: the page's worked example T^9 · (F1, F0) = (F10, F9) = (55, 34), and T^16 = [[1597, 987], [987, 610]].
    {
        Matrix T(2);
        T.a = {{1, 1}, {1, 0}};
        vector<long long> s = multiply_vec(mat_pow(T, 9), {1, 0});
        assert(s[0] == 55 && s[1] == 34);
        Matrix P = mat_pow(T, 16);
        assert(P.a[0][0] == 1597 && P.a[0][1] == 987 && P.a[1][1] == 610);
        assert(same(mat_pow(T, 0), Matrix(2, true)));
        assert(nth_term({1, 1}, {0, 1}, 0) == 0 && nth_term({1, 1}, {0, 1}, 1) == 1 && nth_term({1, 1}, {0, 1}, 10) == 55);
        // F(1e18) mod 1e9+7 by fast doubling as an independent check.
        auto fd = [](long long n) {
            long long a = 0, b = 1;  // F(0), F(1)
            for (int bit = 62; bit >= 0; --bit) {
                long long c = (long long)((__int128)a * ((2 * b - a + MOD) % MOD) % MOD);  // F(2m)
                long long d = (long long)(((__int128)a * a + (__int128)b * b) % MOD);       // F(2m+1)
                if ((n >> bit) & 1) a = d, b = (c + d) % MOD;
                else a = c, b = d;
            }
            return a;
        };
        for (long long n : {1LL, 2LL, 50LL, 1000000LL, 999999999999999999LL, 1000000000000000000LL})
            assert(nth_term({1, 1}, {0, 1}, n) == fd(n));
    }
    // Throwing Dice: f(8) = 125 with c = 1..1 and f(0..5) = 1, 1, 2, 4, 8, 16.
    assert(nth_term({1, 1, 1, 1, 1, 1}, {1, 1, 2, 4, 8, 16}, 8) == 125);
    // Negative coefficients and base values: f(n) = f(n-1) - f(n-2) is 0, 1, 1, 0, -1, -1, 0, 1, ... (period 6).
    {
        const long long period[6] = {0, 1, 1, 0, MOD - 1, MOD - 1};
        for (long long n = 0; n < 30; ++n) assert(nth_term({1, -1}, {0, 1}, n) == period[n % 6]);
        assert(nth_term({1, -1}, {0, 1}, 1000000000000000000LL) == period[1000000000000000000LL % 6]);
        assert(nth_term({-1}, {1}, 3) == MOD - 1 && nth_term({5}, {-2}, 0) == MOD - 2);
    }
    mt19937_64 rng(20261202);
    auto rnd = [&](long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); };
    // mat_pow vs repeated multiplication, random k x k matrices with full-size entries.
    for (int round = 0; round < 300; ++round) {
        int k = (int)rnd(1, 4);
        Matrix A(k);
        for (auto& row : A.a)
            for (auto& v : row) v = rnd(0, 3) == 0 ? 0 : rnd(0, MOD - 1);
        long long e = rnd(0, 40);
        Matrix slow(k, true);
        for (long long i = 0; i < e; ++i) slow = slow * A;
        assert(same(mat_pow(A, e), slow));
        // (A^x)(A^y) = A^(x+y) for large exponents.
        long long x = rnd(0, 1000000000000LL), y = rnd(0, 1000000000000LL);
        assert(same(mat_pow(A, x) * mat_pow(A, y), mat_pow(A, x + y)));
    }
    // nth_term vs direct DP for random recurrences of order 1..6.
    for (int round = 0; round < 2000; ++round) {
        int k = (int)rnd(1, 6);
        vector<long long> c(k), init(k);
        for (auto& v : c) v = rnd(0, 2) == 0 ? rnd(-MOD + 1, MOD - 1) : rnd(-3, 3);
        for (auto& v : init) v = rnd(-MOD + 1, MOD - 1);
        long long n = rnd(0, 300);
        assert(nth_term(c, init, n) == dp_term(c, init, n));
    }
    cout << "matrix-exponentiation: all tests passed\n";
    return 0;
}
