// Stress test: NTT convolution modulo 998244353 against the schoolbook product modulo the prime on
// random small inputs (sizes 1..40, values anywhere in [0, MOD)), the motivating problem's samples,
// the root facts the page uses (3 has order MOD - 1, w_len has order len), and long inputs
// (result length 2^20 and an unbalanced 1 x 2^19 product) checked by evaluation at random points.
#define main template_demo_main
#include "ntt.cpp"
#undef main

#include <cassert>
#include <cstdio>
#include <random>

static vector<int> schoolbook(const vector<int>& a, const vector<int>& b) {
    vector<long long> c(a.size() + b.size() - 1, 0);
    for (size_t i = 0; i < a.size(); ++i)
        for (size_t j = 0; j < b.size(); ++j) c[i + j] = (c[i + j] + 1LL * a[i] * b[j]) % MOD;
    return vector<int>(c.begin(), c.end());
}

static long long eval_mod(const vector<int>& p, long long x) {
    long long r = 0;
    for (size_t i = p.size(); i-- > 0;) r = (r * x + p[i]) % MOD;
    return r;
}

int main() {
    assert((convolution({1, 2, 3, 4}, {5, 6, 7, 8, 9}) == vector<int>{5, 16, 34, 60, 70, 70, 59, 36}));
    assert((convolution({10000000}, {10000000}) == vector<int>{871938225}));
    assert((convolution({1, 2, 3}, {4, 5}) == vector<int>{4, 13, 22, 15}));
    assert((convolution({MOD - 1, MOD - 1}, {MOD - 1}) == vector<int>{1, 1}));

    // 3 is a primitive root: 3^((MOD-1)/2) = -1 and 3^((MOD-1)/7) != 1, 3^((MOD-1)/17) != 1 (MOD - 1 = 2^23 * 7 * 17).
    assert(mod_pow(3, (MOD - 1) / 2) == MOD - 1);
    assert(mod_pow(3, (MOD - 1) / 7) != 1 && mod_pow(3, (MOD - 1) / 17) != 1);
    for (int len = 2; len <= (1 << 23); len <<= 1) {
        int w = mod_pow(3, (MOD - 1) / len);
        assert(mod_pow(w, len) == 1 && mod_pow(w, len / 2) == MOD - 1);
    }

    mt19937_64 rng(998);
    auto rnd = [&](long long lo, long long hi) { return (int)(lo + (long long)(rng() % (unsigned long long)(hi - lo + 1))); };
    for (int it = 0; it < 3000; ++it) {
        int n = rnd(1, 40), m = rnd(1, 40);
        int hi = it % 3 == 0 ? 3 : MOD - 1;
        vector<int> a(n), b(m);
        for (auto& x : a) x = rnd(it % 5 == 0 ? hi - 3 : 0, hi);
        for (auto& x : b) x = rnd(0, hi);
        assert(convolution(a, b) == schoolbook(a, b));
    }

    for (auto [n, m] : {pair<int, int>{1 << 19, 1 << 19}, pair<int, int>{1, 1 << 19}, pair<int, int>{300001, 5}}) {
        vector<int> a(n), b(m);
        for (auto& x : a) x = rnd(0, MOD - 1);
        for (auto& x : b) x = rnd(0, MOD - 1);
        vector<int> c = convolution(a, b);
        assert((int)c.size() == n + m - 1);
        for (int s = 0; s < 5; ++s) {
            long long x = rnd(0, MOD - 1);
            assert(eval_mod(c, x) == eval_mod(a, x) * eval_mod(b, x) % MOD);
        }
    }
    puts("ntt: all tests passed");
    return 0;
}
