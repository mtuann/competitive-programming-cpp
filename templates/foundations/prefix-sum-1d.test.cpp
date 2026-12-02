// Stress test: PrefixSum1D vs a direct loop on random arrays and every range.
#define main template_demo_main
#include "prefix-sum-1d.cpp"
#undef main

#include <cassert>
#include <random>

int main() {
    // Edge cases: empty array, n = 1, empty range l = r + 1.
    {
        PrefixSum1D empty(vector<long long>{});
        assert(empty.pref.size() == 1 && empty.pref[0] == 0);
        assert(empty.sum(0, -1) == 0);
        PrefixSum1D one(vector<long long>{-7});
        assert(one.sum(0, 0) == -7);
        assert(one.sum(0, -1) == 0 && one.sum(1, 0) == 0);
    }
    // The worked example on the topic page.
    {
        PrefixSum1D p(vector<long long>{3, 1, 4, 1, 5, 9, 2, 6});
        vector<long long> expect = {0, 3, 4, 8, 9, 14, 23, 25, 31};
        assert(p.pref == expect);
        assert(p.sum(2, 5) == 19);
        assert(p.sum(0, 2) == 8);
        assert(p.sum(1, 3) == 6);
    }
    // Large values: sums exceed 32-bit range.
    {
        vector<long long> a(200000, 1000000000LL);
        PrefixSum1D p(a);
        assert(p.sum(0, 199999) == 200000LL * 1000000000LL);
    }
    mt19937 rng(20261201);
    for (int round = 0; round < 500; ++round) {
        int n = rng() % 30;
        long long span = (round % 2) ? 10 : 2000000000LL;
        vector<long long> a(n);
        for (auto &x : a) x = (long long)(rng() % (2 * span + 1)) - span;
        PrefixSum1D p(a);
        for (int l = 0; l <= n; ++l) {
            for (int r = l - 1; r < n; ++r) {
                long long brute = 0;
                for (int k = l; k <= r; ++k) brute += a[k];
                assert(p.sum(l, r) == brute);
            }
        }
    }
    cout << "prefix-sum-1d: ok\n";
    return 0;
}
