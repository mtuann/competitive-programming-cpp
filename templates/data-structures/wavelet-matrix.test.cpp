// Stress test: BitVector rank/select vs a plain loop, WaveletMatrix (1-based [l, r], 1-based k) vs sorting the
// subarray, on random arrays with many duplicates and with sigma at and around powers of two.
#define main template_demo_main
#include "wavelet-matrix.cpp"
#undef main

#include <cassert>
#include <climits>
#include <random>

int main() {
    mt19937_64 rng(20261203);
    for (int round = 0; round < 300; ++round) {
        int n = 1 + rng() % 300;
        int density = 1 + rng() % 9;  // bits set with probability density / 10
        BitVector b(n);
        vector<int> bits(n);
        for (int i = 0; i < n; ++i)
            if ((int)(rng() % 10) < density) bits[i] = 1, b.set(i);
        b.build();
        int ones = 0;
        for (int i = 0; i <= n; ++i) {
            assert(b.rank1(i) == ones && b.rank0(i) == i - ones);
            if (i < n && bits[i]) {
                ++ones;
                assert(b.select1(ones) == i);
            }
        }
    }
    {
        WaveletMatrix wm({0, 1, 4, 0, 1, 3});
        assert(wm.kth(1, 5, 3) == 1 && wm.kth(2, 3, 2) == 4 && wm.kth(4, 4, 1) == 1);
        assert(wm.count_leq(1, 5, 1) == 3 && wm.count_equal(1, 5, 1) == 2 && wm.count_equal(1, 5, 2) == 0);
        WaveletMatrix one({0, LLONG_MAX});
        assert(one.kth(1, 1, 1) == LLONG_MAX && one.count_leq(1, 1, LLONG_MAX) == 1 && one.count_leq(1, 1, 0) == 0);
    }
    for (int round = 0; round < 3000; ++round) {
        int n = 1 + rng() % 40;
        // sigma just below, at and above a power of two exercises the LOG choice
        long long span = round % 4 == 0 ? 1 : round % 4 == 1 ? 4 : round % 4 == 2 ? 8 : 1000000000LL;
        vector<long long> a(n + 1, 0);
        for (int i = 1; i <= n; ++i) a[i] = (long long)(rng() % (span + 1));
        WaveletMatrix wm(a);
        for (int q = 0; q < 30; ++q) {
            int l = 1 + rng() % n, r = 1 + rng() % n;
            if (l > r) swap(l, r);
            vector<long long> s(a.begin() + l, a.begin() + r + 1);
            sort(s.begin(), s.end());
            int k = 1 + rng() % (r - l + 1);
            assert(wm.kth(l, r, k) == s[k - 1]);
            long long x = rng() % 2 ? a[1 + rng() % n] : (long long)(rng() % (span + 3)) - 1;
            int leq = int(upper_bound(s.begin(), s.end(), x) - s.begin());
            int eq = leq - int(lower_bound(s.begin(), s.end(), x) - s.begin());
            assert(wm.count_leq(l, r, x) == leq);
            assert(wm.count_equal(l, r, x) == eq);
        }
    }
    cout << "wavelet-matrix: ok\n";
    return 0;
}
