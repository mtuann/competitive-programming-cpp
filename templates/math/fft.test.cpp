// Stress test: FFT convolution against the schoolbook product on random small inputs (sizes 1..40,
// negative values too), the page's worked example, and large inputs near the precision limit
// stated in the header: the exact coefficients are checked at 300 sampled positions, and the whole
// result by evaluation at random points modulo a prime (a single wrong coefficient breaks it).
#define main template_demo_main
#include "fft.cpp"
#undef main

#include <cassert>
#include <cstdio>
#include <random>

static vector<long long> schoolbook(const vector<long long>& a, const vector<long long>& b) {
    vector<long long> c(a.size() + b.size() - 1, 0);
    for (size_t i = 0; i < a.size(); ++i)
        for (size_t j = 0; j < b.size(); ++j) c[i + j] += a[i] * b[j];
    return c;
}

static long long eval_mod(const vector<long long>& p, long long x, long long mod) {
    long long r = 0;
    for (size_t i = p.size(); i-- > 0;) r = (long long)(((__int128)r * x + ((p[i] % mod) + mod)) % mod);
    return r;
}

int main() {
    assert((convolution({1, 2, 3}, {4, 5}) == vector<long long>{4, 13, 22, 15}));
    assert((convolution({1, 1}, {1, 1}) == vector<long long>{1, 2, 1}));
    assert((convolution({7}, {6}) == vector<long long>{42}));
    assert((convolution({0, 0, 0}, {0, 5}) == vector<long long>{0, 0, 0, 0}));

    mt19937_64 rng(2026);
    auto rnd = [&](long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); };
    for (int it = 0; it < 3000; ++it) {
        int n = (int)rnd(1, 40), m = (int)rnd(1, 40);
        long long lo = it % 2 ? -1000 : 0, hi = it % 3 ? 1000 : 3;
        vector<long long> a(n), b(m);
        for (auto& x : a) x = rnd(lo, hi);
        for (auto& x : b) x = rnd(lo, hi);
        assert(convolution(a, b) == schoolbook(a, b));
    }

    // Precision near the limit: (result length, value bound). Coefficients reach V^2 * min(n, m).
    const long long P = (1LL << 61) - 1;
    struct Big { int lg; long long v; };
    for (Big t : {Big{20, 9500}, Big{19, 19500}, Big{20, 1}}) {
        int half = 1 << (t.lg - 1);
        vector<long long> a(half), b(half);
        for (auto& x : a) x = t.v - (long long)(rng() % 3 == 0);
        for (auto& x : b) x = t.v - (long long)(rng() % 3 == 0);
        vector<long long> c = convolution(a, b);
        for (int s = 0; s < 300; ++s) {
            int k = (int)(rng() % c.size());
            long long want = 0;
            for (int i = max(0, k - half + 1); i <= min(k, half - 1); ++i) want += a[i] * b[k - i];
            assert(c[k] == want);
        }
        for (int s = 0; s < 3; ++s) {
            long long x = (long long)(rng() % P);
            assert(eval_mod(c, x, P) == (long long)((__int128)eval_mod(a, x, P) * eval_mod(b, x, P) % P));
        }
        printf("length 2^%d, values %lld: max coefficient %lld exact\n", t.lg, t.v, c[half - 1]);
    }
    puts("fft: all tests passed");
    return 0;
}
