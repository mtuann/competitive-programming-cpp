// Stress test: taylor_shift against the O(n^2) binomial expansion b_j = sum_i a_i C(i, j) c^(i - j) on
// random small polynomials (n 1..80, c = 0, 1, MOD - 1 or anywhere), the Library Checker samples, shifting
// by c and back by -c, and one long polynomial (n = 2^16 + 1) checked by f(z + c) at random points z.
#define main template_demo_main
#include "fps-taylor-shift.cpp"
#undef main

#include <cassert>
#include <cstdio>
#include <random>

static vector<int> naive_shift(const vector<int>& a, int c) {
    int n = (int)a.size();
    vector<vector<long long>> binom(n, vector<long long>(n, 0));
    for (int i = 0; i < n; ++i) {
        binom[i][0] = 1;
        for (int j = 1; j <= i; ++j) binom[i][j] = (binom[i - 1][j - 1] + (j < i ? binom[i - 1][j] : 0)) % MOD;
    }
    vector<long long> b(n, 0);
    for (int i = 0; i < n; ++i) {
        long long pw = 1;                                             // c^(i - j), j from i down to 0
        for (int j = i; j >= 0; --j) {
            b[j] = (b[j] + 1LL * a[i] * binom[i][j] % MOD * pw) % MOD;
            pw = pw * c % MOD;
        }
    }
    return vector<int>(b.begin(), b.end());
}

static int eval_at(const vector<int>& f, long long x) {
    long long s = 0;
    for (int j = (int)f.size() - 1; j >= 0; --j) s = (s * x + f[j]) % MOD;
    return (int)s;
}

int main() {
    assert((taylor_shift({1, 2, 3, 4, 5}, 3) == vector<int>{547, 668, 309, 64, 5}));
    assert((taylor_shift({10000000, 10000000}, 10000000) == naive_shift({10000000, 10000000}, 10000000)));
    assert((taylor_shift({7}, 5) == vector<int>{7}));

    mt19937_64 rng(99);
    auto rnd = [&](long long lo, long long hi) { return (int)(lo + (long long)(rng() % (unsigned long long)(hi - lo + 1))); };
    for (int it = 0; it < 2000; ++it) {
        int n = rnd(1, 80);
        vector<int> a(n);
        for (auto& x : a) x = it % 3 == 0 ? rnd(0, 3) : rnd(0, MOD - 1);
        int c = it % 4 == 0 ? 0 : it % 4 == 1 ? 1 : it % 4 == 2 ? MOD - 1 : rnd(0, MOD - 1);
        vector<int> b = taylor_shift(a, c);
        assert(b == naive_shift(a, c));
        assert(taylor_shift(b, c ? MOD - c : 0) == a);
    }
    int n = (1 << 16) + 1, c = rnd(0, MOD - 1);
    vector<int> a(n);
    for (auto& x : a) x = rnd(0, MOD - 1);
    vector<int> b = taylor_shift(a, c);
    for (int s = 0; s < 5; ++s) {
        long long z = rnd(0, MOD - 1);
        assert(eval_at(b, z) == eval_at(a, (z + c) % MOD));
    }
    puts("fps-taylor-shift: all tests passed");
    return 0;
}
