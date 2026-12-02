// Stress test: PrefixSum1D vs a direct loop on random arrays and every range.
#define main template_demo_main
#include "prefix-sum-1d.cpp"
#undef main

#include <cassert>
#include <random>

int main() {
    // Edge cases: empty array (only the unused a[0]), n = 1, empty range l = r + 1.
    {
        PrefixSum1D empty(vector<long long>{0});
        assert(empty.pref.size() == 1 && empty.pref[0] == 0);
        assert(empty.sum(1, 0) == 0);
        PrefixSum1D one(vector<long long>{0, -7});
        assert(one.sum(1, 1) == -7);
        assert(one.sum(1, 0) == 0 && one.sum(2, 1) == 0);
    }
    // The worked example on the topic page.
    {
        PrefixSum1D p(vector<long long>{0, 3, 1, 4, 1, 5, 9, 2, 6});
        vector<long long> expect = {0, 3, 4, 8, 9, 14, 23, 25, 31};
        assert(p.pref == expect);
        assert(p.sum(3, 6) == 19);
        assert(p.sum(1, 3) == 8);
        assert(p.sum(6, 8) == 17);
        assert(p.sum(4, 7) == 17);
    }
    // Large values: sums exceed 32-bit range.
    {
        vector<long long> a(200001, 1000000000LL);
        a[0] = 0;
        PrefixSum1D p(a);
        assert(p.sum(1, 200000) == 200000LL * 1000000000LL);
    }
    mt19937 rng(20261201);
    for (int round = 0; round < 500; ++round) {
        int n = rng() % 30;
        long long span = (round % 2) ? 10 : 2000000000LL;
        vector<long long> a(n + 1, 0);
        for (int i = 1; i <= n; ++i) a[i] = (long long)(rng() % (2 * span + 1)) - span;
        PrefixSum1D p(a);
        for (int l = 1; l <= n + 1; ++l) {
            for (int r = l - 1; r <= n; ++r) {
                long long brute = 0;
                for (int k = l; k <= r; ++k) brute += a[k];
                assert(p.sum(l, r) == brute);
            }
        }
    }
    cout << "prefix-sum-1d: ok\n";
    return 0;
}
