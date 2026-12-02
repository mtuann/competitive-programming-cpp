// Stress test: DifferenceArray vs adding x to every cell of every range, on random updates.
#define main template_demo_main
#include "difference-array.cpp"
#undef main

#include <cassert>
#include <random>

int main() {
    // Edge cases: n = 0, n = 1, a range ending at n (uses the spare cell), empty range l = r + 1.
    {
        DifferenceArray empty(0);
        assert(empty.build() == vector<long long>{0});
        empty.range_add(1, 0, 5);  // empty range on an empty array: no-op
        assert(empty.build() == vector<long long>{0});

        DifferenceArray one(1);
        one.range_add(1, 1, -7);
        assert((one.build() == vector<long long>{0, -7}));

        DifferenceArray d(3);
        d.range_add(1, 3, 1);
        d.range_add(3, 2, 100);  // empty
        d.range_add(4, 3, 100);  // empty, at the right end
        assert((d.build() == vector<long long>{0, 1, 1, 1}));
    }
    // The worked example on the topic page.
    {
        DifferenceArray d(6);
        d.range_add(2, 4, 2);
        assert((d.diff == vector<long long>{0, 0, 2, 0, 0, -2, 0, 0}));
        d.range_add(1, 3, 1);
        assert((d.diff == vector<long long>{0, 1, 2, 0, -1, -2, 0, 0}));
        d.range_add(4, 6, 4);
        assert((d.diff == vector<long long>{0, 1, 2, 0, 3, -2, 0, -4}));
        assert((d.build() == vector<long long>{0, 1, 3, 3, 6, 4, 4}));
    }
    // Non-zero start: the array is recovered exactly, then updates go on top.
    {
        DifferenceArray d(vector<long long>{0, 3, 2, 4, 5, 1});
        assert((d.diff == vector<long long>{0, 3, -1, 2, 1, -4, 0}));
        assert((d.build() == vector<long long>{0, 3, 2, 4, 5, 1}));
        d.range_add(2, 4, 10);
        assert((d.build() == vector<long long>{0, 3, 12, 14, 15, 1}));
    }
    // Large values: 200000 updates of 1e9 on the whole array exceed 32-bit range.
    {
        DifferenceArray d(5);
        for (int i = 0; i < 200000; ++i) d.range_add(1, 5, 1000000000LL);
        assert(d.build()[3] == 200000LL * 1000000000LL);
    }
    mt19937 rng(20261201);
    for (int round = 0; round < 2000; ++round) {
        int n = rng() % 12;
        long long span = (round % 2) ? 10 : 1000000000LL;
        vector<long long> a(n + 1, 0);
        for (int i = 1; i <= n; ++i) a[i] = (long long)(rng() % (2 * span + 1)) - span;
        DifferenceArray d = (round % 3 == 0) ? DifferenceArray(n) : DifferenceArray(a);
        if (round % 3 == 0) a.assign(n + 1, 0);
        int q = rng() % 10;
        for (int k = 0; k < q; ++k) {
            int l = 1 + rng() % (n + 1);
            int r = l - 1 + (int)(rng() % (n - l + 2));  // r in [l - 1, n]; r = l - 1 is empty
            long long x = (long long)(rng() % (2 * span + 1)) - span;
            d.range_add(l, r, x);
            for (int i = l; i <= r; ++i) a[i] += x;
        }
        assert(d.build() == a);
    }
    cout << "difference-array: ok\n";
    return 0;
}
