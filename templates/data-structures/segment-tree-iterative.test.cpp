// Stress test: SegTree (iterative, 0-based, half-open [l, r)) vs a plain array, on random point sets and range sums.
#define main template_demo_main
#include "segment-tree-iterative.cpp"
#undef main

#include <cassert>
#include <random>

int main() {
    // Edge cases: n = 1, n = 3 (not a power of two), empty ranges, the demo of the template.
    {
        SegTree one(1);
        one.build({7});
        assert(one.query(0, 1) == 7 && one.query(0, 0) == 0 && one.query(1, 1) == 0);
        one.set_value(0, -3);
        assert(one.query(0, 1) == -3);
        SegTree three(3);
        three.build({4, 2, 9});
        assert(three.query(0, 3) == 15 && three.query(1, 3) == 11 && three.query(0, 2) == 6 && three.query(2, 2) == 0);
    }
    {
        SegTree st(4);
        st.build({1, 2, 3, 4});
        assert(st.query(1, 4) == 9);
        st.set_value(2, 10);
        assert(st.query(1, 4) == 16);
    }
    mt19937 rng(20261213);
    for (int round = 0; round < 400; ++round) {
        int n = 1 + rng() % 40;
        long long span = (round % 2) ? 5 : 1000000000LL;
        vector<long long> a(n);
        for (int i = 0; i < n; ++i) a[i] = (long long)(rng() % (2 * span + 1)) - span;
        SegTree st(n);
        st.build(a);
        for (int op = 0; op < 60; ++op) {
            if (rng() % 2) {
                int p = rng() % n;
                a[p] = (long long)(rng() % (2 * span + 1)) - span;
                st.set_value(p, a[p]);
            } else {
                int l = rng() % (n + 1), r = rng() % (n + 1);
                if (l > r) swap(l, r);
                long long s = 0;
                for (int i = l; i < r; ++i) s += a[i];
                assert(st.query(l, r) == s);
            }
        }
        for (int l = 0; l <= n; ++l) {
            long long s = 0;
            assert(st.query(l, l) == 0);
            for (int r = l + 1; r <= n; ++r) {
                s += a[r - 1];
                assert(st.query(l, r) == s);
            }
        }
    }
    cout << "segment-tree-iterative: ok\n";
    return 0;
}
