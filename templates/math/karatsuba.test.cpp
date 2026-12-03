// Stress test: karatsuba / multiply against schoolbook on random sizes (balanced, unbalanced, empty,
// across the cutoff, negative coefficients), the page's worked example, and a large all-9999 input
// checked by evaluation at random points modulo a prime (overflow would break the equality).
#define main template_demo_main
#include "karatsuba.cpp"
#undef main

#include <cassert>
#include <random>

static long long eval_mod(const vector<long long>& p, long long x, long long mod) {
    long long r = 0;
    for (size_t i = p.size(); i-- > 0;) r = (long long)(((__int128)r * x + ((p[i] % mod) + mod)) % mod);
    return r;
}

int main() {
    // Worked example: 1234 * 5678 as base-10 limbs, least significant first, recursing down to
    // single limbs (cutoff 1, as in the visualizer): 13 calls, 9 one-limb products.
    {
        KARATSUBA_CUTOFF = 1;
        vector<long long> c = karatsuba({4, 3, 2, 1}, {8, 7, 6, 5});
        assert((c == vector<long long>{32, 52, 61, 60, 34, 16, 5}));
        long long v = 0, p = 1;
        for (long long x : c) v += x * p, p *= 10;
        assert(v == 7006652);
        KARATSUBA_CUTOFF = 32;
    }
    assert(multiply({}, {1, 2}).empty() && karatsuba({3}, {}).empty());
    assert((multiply({1, 2, 3}, {4, 5}) == vector<long long>{4, 13, 22, 15}));

    mt19937_64 rng(12345);
    auto rnd = [&](long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); };
    for (int it = 0; it < 600; ++it) {
        int n = (int)rnd(1, it < 300 ? 70 : 400), m = (int)rnd(1, it % 3 == 0 ? 20 : 400);
        long long lo = it % 2 ? -1000 : 0, hi = 9999;
        vector<long long> a(n), b(m);
        for (auto& x : a) x = rnd(lo, hi);
        for (auto& x : b) x = rnd(lo, hi);
        vector<long long> want = schoolbook(a, b);
        assert(multiply(a, b) == want);
        assert(karatsuba(a, b) == want);
        if (it % 50 == 0) {  // small cutoffs: odd bases, deep recursion
            for (int cut : {1, 2, 3, 5}) {
                KARATSUBA_CUTOFF = cut;
                assert(karatsuba(a, b) == want);
            }
            KARATSUBA_CUTOFF = 32;
        }
    }

    // Large: 2^16 limbs of 9999 (the largest limb), checked at random points modulo a prime.
    {
        const long long MODP = 2305843009213693951LL;  // 2^61 - 1
        vector<long long> a(1 << 16, 9999), b(1 << 16, 9999);
        vector<long long> c = karatsuba(a, b);
        for (int t = 0; t < 3; ++t) {
            long long x = rnd(2, MODP - 1);
            long long lhs = eval_mod(c, x, MODP);
            long long rhs = (long long)((__int128)eval_mod(a, x, MODP) * eval_mod(b, x, MODP) % MODP);
            assert(lhs == rhs);
        }
        assert(c[(1 << 16) - 1] == 65536LL * 9999 * 9999);  // the middle coefficient
    }
    cout << "karatsuba: all tests passed\n";
    return 0;
}
