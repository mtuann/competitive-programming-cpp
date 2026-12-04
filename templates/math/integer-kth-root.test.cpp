// Stress test: integer-kth-root.cpp against a binary search with __int128 powers, near every border r^k - 1, r^k, r^k + 1.
#define main template_demo_main
#include "integer-kth-root.cpp"
#undef main

#include <cassert>
#include <random>

using u128 = unsigned __int128;

static u64 brute_root(u64 a, int k) {                // largest r with r^k <= a, by binary search
    u64 lo = 0, hi = (k == 1) ? a : (1ULL << 33);
    if (k == 1) return a;
    while (lo < hi) {
        u64 mid = lo + (hi - lo + 1) / 2;
        u128 p = 1;
        bool big = false;
        for (int i = 0; i < k && !big; ++i) { p *= mid; if (p > (u128)a) big = true; }
        if (big) hi = mid - 1; else lo = mid;
    }
    return lo;
}

int main() {
    // Library Checker Kth Root (Integer), example_00
    const u64 MX = 18446744073709551615ULL;
    assert(kth_root(215, 3) == 5 && kth_root(216, 3) == 6 && kth_root(217, 3) == 6);
    assert(kth_root(9999999999ULL, 10) == 9 && kth_root(10000000000ULL, 10) == 10 && kth_root(10000000001ULL, 10) == 10);
    assert(kth_root(MX, 1) == MX && kth_root(MX, 2) == 4294967295ULL && kth_root(MX, 63) == 2 && kth_root(MX, 64) == 1);
    // the double trap of the page: sqrt of 10^18 - 1 and of (2^32 - 1)^2 neighbors
    assert(isqrt(999999999999999999ULL) == 999999999 && isqrt(1000000000000000000ULL) == 1000000000);
    const u64 S = 4294967295ULL * 4294967295ULL;
    assert(isqrt(S) == 4294967295ULL && isqrt(S - 1) == 4294967294ULL);
    assert(kth_root(0, 5) == 0 && kth_root(1, 64) == 1 && kth_root(2, 2) == 1);
    assert(is_perfect_power(0, 3) && is_perfect_power(1, 7) && is_perfect_power(1ULL << 63, 63) && is_perfect_power(1ULL << 63, 9));
    assert(!is_perfect_power(MX, 2) && is_perfect_power(S, 2) && !is_perfect_power(S + 1, 2));
    // borders r^k - 1, r^k, r^k + 1 for every k and many r
    mt19937_64 rng(99);
    for (int k = 2; k <= 64; ++k) {
        u64 lim = brute_root(MX, k);
        for (int t = 0; t < 400; ++t) {
            u64 r = (t < 200) ? (u64)t : 1 + rng() % lim;
            if (r > lim) continue;
            u64 p = 1;
            for (int i = 0; i < k; ++i) p *= r;
            for (u64 a : {p - 1, p, p + 1}) {
                if (p == 0 && a == p - 1) continue;      // r = 0: no p - 1
                assert(kth_root(a, k) == brute_root(a, k));
            }
            assert(is_perfect_power(p, k));
        }
    }
    // random values of every bit length
    for (int round = 0; round < 200000; ++round) {
        int bits = 1 + (int)(rng() % 64);
        u64 a = rng() >> (64 - bits);
        int k = 1 + (int)(rng() % 64);
        if (round % 2) k = 2 + (int)(rng() % 3);
        assert(kth_root(a, k) == brute_root(a, k));
    }
    cout << "integer-kth-root: ok\n";
    return 0;
}
