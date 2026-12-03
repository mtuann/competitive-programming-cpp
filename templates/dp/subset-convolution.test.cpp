// Stress test: subset_convolution against the O(3^k) definition (every submask T of S) modulo 998244353
// for k = 0..9, with small and full-range values; the demo example; all-ones arrays (c[S] = 2^popcount(S));
// the result differs from the OR convolution as soon as overlapping pairs exist.
#define main template_demo_main
#include "subset-convolution.cpp"
#undef main

#include <random>

mt19937_64 rng(20261203);
uint32_t rnd(uint32_t hi) { return static_cast<uint32_t>(rng() % (hi + 1ULL)); }

int main() {
    {
        vector<uint32_t> c = subset_convolution({1, 2, 3, 4}, {5, 6, 7, 8});
        uint32_t want[] = {5, 16, 22, 60};
        for (int i = 0; i < 4; ++i) assert(c[i] == want[i]);
    }
    {
        vector<uint32_t> c = subset_convolution({MOD - 1}, {MOD - 1});  // k = 0
        assert(c.size() == 1 && c[0] == 1);
    }
    for (int k = 0; k <= 10; ++k) {
        int n = 1 << k;
        vector<uint32_t> c = subset_convolution(vector<uint32_t>(n, 1), vector<uint32_t>(n, 1));
        for (int m = 0; m < n; ++m) assert(c[m] == (1u << __builtin_popcount(m)));
    }
    for (int it = 0; it < 600; ++it) {
        int k = static_cast<int>(rng() % 10);
        int n = 1 << k;
        uint32_t V = it % 2 ? 3 : MOD - 1;
        vector<uint32_t> a(n), b(n);
        for (auto& x : a) x = rnd(V);
        for (auto& x : b) x = rnd(V);
        vector<uint32_t> got = subset_convolution(a, b);
        for (int S = 0; S < n; ++S) {
            uint64_t want = 0;
            for (int T = S;; T = (T - 1) & S) {
                want = (want + 1ULL * a[T] * b[S ^ T]) % MOD;
                if (T == 0) break;
            }
            assert(got[S] == want);
        }
    }
    cout << "ok\n";
    return 0;
}
