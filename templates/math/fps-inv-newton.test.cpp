// Stress test: fps_inv against the O(n^2) coefficient recurrence b_i = -b_0 (a_1 b_(i-1) + ... + a_i b_0)
// on random small series (n 1..70, the input shorter or longer than n, values small, anywhere below MOD
// or near MOD), the Fibonacci example of the page, 1 / (1 - x)^2, lengths at and around powers of two,
// and one long series (n = 2^17 + 3) checked by A B = 1 mod x^n with the trusted convolution.
#define main template_demo_main
#include "fps-inv-newton.cpp"
#undef main

#include <cstdio>
#include <random>

static vector<int> naive_inv(const vector<int>& a, int n) {
    vector<long long> b(n, 0);
    long long b0 = mod_pow(a[0], MOD - 2);
    b[0] = b0;
    for (int i = 1; i < n; ++i) {
        long long s = 0;
        for (int j = 1; j <= i && j < (int)a.size(); ++j) s = (s + 1LL * a[j] * b[i - j]) % MOD;
        b[i] = (MOD - s) % MOD * b0 % MOD;
    }
    return vector<int>(b.begin(), b.end());
}

int main() {
    assert((fps_inv({1, MOD - 1, MOD - 1}, 8) == vector<int>{1, 1, 2, 3, 5, 8, 13, 21}));
    assert((fps_inv({1, MOD - 2, 1}, 6) == vector<int>{1, 2, 3, 4, 5, 6}));          // 1 / (1 - x)^2
    assert((fps_inv({5, 4, 3, 2, 1}, 5) == vector<int>{598946612, 718735934, 862483121, 635682004, 163871793}));
    assert((fps_inv({7}, 1) == vector<int>{mod_pow(7, MOD - 2)}));
    assert((fps_inv({1}, 4) == vector<int>{1, 0, 0, 0}));

    mt19937_64 rng(4242);
    auto rnd = [&](long long lo, long long hi) { return (int)(lo + (long long)(rng() % (unsigned long long)(hi - lo + 1))); };
    for (int it = 0; it < 3000; ++it) {
        int n = rnd(1, 70), len = rnd(1, 90);
        int hi = it % 3 == 0 ? 3 : MOD - 1, lo = it % 7 == 0 ? MOD - 3 : 0;
        vector<int> a(len);
        for (auto& x : a) x = rnd(lo, it % 7 == 0 ? MOD - 1 : hi);
        if (a[0] == 0) a[0] = 1;
        assert(fps_inv(a, n) == naive_inv(a, n));
    }
    for (int n : {1, 2, 3, 4, 5, 7, 8, 9, 15, 16, 17, 31, 32, 33, 64, 65}) {
        vector<int> a(n);
        for (auto& x : a) x = rnd(1, MOD - 1);
        assert(fps_inv(a, n) == naive_inv(a, n));
    }

    int n = (1 << 17) + 3;
    vector<int> a(n);
    for (auto& x : a) x = rnd(0, MOD - 1);
    a[0] = rnd(1, MOD - 1);
    vector<int> b = fps_inv(a, n);
    vector<int> c = convolution(a, b);
    c.resize(n);
    assert(c[0] == 1);
    for (int i = 1; i < n; ++i) assert(c[i] == 0);
    puts("fps-inv-newton: all tests passed");
    return 0;
}
