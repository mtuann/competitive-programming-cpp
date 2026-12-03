// Stress test: bostan_mori against the series P / Q expanded term by term (k up to 300; deg P below,
// equal to and above deg Q; P = 0; Q constant), linear_recurrence_kth against direct iteration (k up to
// 2000) and against x^k mod the characteristic polynomial by square-and-multiply (k up to 10^18), the
// Library Checker sample, and d = 2^9 with k = 10^18 against the same O(d^2 log k) reference.
#define main template_demo_main
#include "fps-bostan-mori.cpp"
#undef main

#include <cstdio>
#include <random>

static int naive_coefficient(const vector<int>& p, const vector<int>& q, long long k) {
    vector<long long> s(k + 1, 0);
    long long q0 = mod_pow(q[0], MOD - 2);
    for (long long i = 0; i <= k; ++i) {
        long long v = i < (long long)p.size() ? p[i] : 0;
        for (long long j = 1; j <= i && j < (long long)q.size(); ++j) v = (v - 1LL * q[j] * s[i - j]) % MOD;
        s[i] = (v + MOD) % MOD * q0 % MOD;
    }
    return (int)s[k];
}

// x^k mod (x^d - c_1 x^(d-1) - ... - c_d), then a_k = sum r_i a_i.
static int kitamasa(const vector<int>& a, const vector<int>& c, long long k) {
    int d = (int)c.size();
    auto mulmod = [&](const vector<long long>& x, const vector<long long>& y) {
        vector<long long> z(2 * d - 1, 0);
        for (int i = 0; i < d; ++i)
            for (int j = 0; j < d; ++j) z[i + j] = (z[i + j] + x[i] * y[j]) % MOD;
        for (int i = 2 * d - 2; i >= d; --i)
            for (int j = 1; j <= d; ++j) z[i - j] = (z[i - j] + z[i] * c[j - 1]) % MOD;
        z.resize(d);
        return z;
    };
    vector<long long> r(d, 0), base(d, 0);
    r[0] = 1;
    if (d == 1) base[0] = c[0]; else base[1] = 1;
    while (k > 0) {
        if (k & 1) r = mulmod(r, base);
        base = mulmod(base, base);
        k >>= 1;
    }
    long long s = 0;
    for (int i = 0; i < d; ++i) s = (s + r[i] * a[i]) % MOD;
    return (int)s;
}

int main() {
    assert(linear_recurrence_kth({1, 1}, {1, 1}, 5) == 8);
    assert(bostan_mori({1}, {1, MOD - 1, MOD - 1}, 5) == 8);
    assert(bostan_mori({}, {3}, 7) == 0);
    assert(bostan_mori({6}, {3}, 0) == 2 && bostan_mori({6}, {3}, 1) == 0);

    mt19937_64 rng(1234);
    auto rnd = [&](long long lo, long long hi) { return (long long)(lo + (long long)(rng() % (unsigned long long)(hi - lo + 1))); };
    for (int it = 0; it < 1500; ++it) {
        int dp = (int)rnd(0, 12), dq = it % 10 == 0 ? 1 : (int)rnd(1, 12);
        int hi = it % 3 == 0 ? 3 : MOD - 1;
        vector<int> p(dp), q(dq);
        for (auto& x : p) x = (int)rnd(0, hi);
        for (auto& x : q) x = (int)rnd(0, hi);
        if (q[0] == 0) q[0] = 1;
        long long k = rnd(0, 300);
        assert(bostan_mori(p, q, k) == (p.empty() ? 0 : naive_coefficient(p, q, k)));
    }
    for (int it = 0; it < 1500; ++it) {
        int d = (int)rnd(1, 8);
        vector<int> a(d), c(d);
        for (auto& x : a) x = (int)rnd(0, MOD - 1);
        for (auto& x : c) x = (int)(it % 3 == 0 ? rnd(0, 2) : rnd(0, MOD - 1));
        if (it % 2 == 0) {
            long long k = rnd(0, 2000);
            vector<long long> seq(a.begin(), a.end());
            for (long long i = d; i <= k; ++i) {
                long long v = 0;
                for (int j = 1; j <= d; ++j) v = (v + 1LL * c[j - 1] * seq[i - j]) % MOD;
                seq.push_back(v);
            }
            assert(linear_recurrence_kth(a, c, k) == seq[k]);
        } else {
            long long k = rnd(0, 1000000000000000000LL);
            assert(linear_recurrence_kth(a, c, k) == kitamasa(a, c, k));
        }
    }
    int d = 1 << 9;
    vector<int> a(d), c(d);
    for (auto& x : a) x = (int)rnd(0, MOD - 1);
    for (auto& x : c) x = (int)rnd(0, MOD - 1);
    assert(linear_recurrence_kth(a, c, 1000000000000000000LL) == kitamasa(a, c, 1000000000000000000LL));
    puts("fps-bostan-mori: all tests passed");
    return 0;
}
