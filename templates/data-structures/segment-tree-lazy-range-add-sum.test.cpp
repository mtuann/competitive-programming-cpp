// Stress test: LazySegTree (recursive, 1-based [1, n]) vs a plain array, on random range adds and range sums.
#define main template_demo_main
#include "segment-tree-lazy-range-add-sum.cpp"
#undef main

#include <cassert>
#include <random>

int main() {
    // Edge cases: n = 1; the whole range; the worked example of the topic page.
    {
        LazySegTree one(1);
        one.build({0, 7});
        one.range_add(1, 1, 5);
        assert(one.range_sum(1, 1) == 12);
    }
    {
        // a = [5, 3, 7, 2, 6, 1, 4, 8]; add 2 on [1, 8], add 1 on [3, 6], sum [4, 7]
        LazySegTree st(8);
        st.build({0, 5, 3, 7, 2, 6, 1, 4, 8});
        st.range_add(1, 8, 2);
        assert(st.t[1] == 52 && st.lazy[1] == 2);
        st.range_add(3, 6, 1);
        assert(st.lazy[1] == 0 && st.t[1] == 56);
        assert(st.range_sum(4, 7) == 24);
    }
    {
        // values near the limits of SPOJ HORRIBLE: 1e5 adds of 1e7 on [1, 1e5]
        int n = 100000;
        LazySegTree st(n);
        st.build(vector<long long>(n + 1, 0));
        for (int k = 0; k < 1000; ++k) st.range_add(1, n, 10000000);
        assert(st.range_sum(1, n) == 1000LL * 10000000 * n);
    }
    mt19937 rng(20261202);
    for (int round = 0; round < 400; ++round) {
        int n = 1 + rng() % 40;
        long long span = (round % 2) ? 5 : 1000000000LL;
        auto val = [&]() { return (long long)(rng() % (2 * span + 1)) - span; };
        vector<long long> a(n + 1, 0);
        for (int i = 1; i <= n; ++i) a[i] = val();
        LazySegTree st(n);
        st.build(a);
        for (int op = 0; op < 80; ++op) {
            int l = 1 + rng() % n, r = 1 + rng() % n;
            if (l > r) swap(l, r);
            if (rng() % 2) {
                long long x = val();
                for (int i = l; i <= r; ++i) a[i] += x;
                st.range_add(l, r, x);
            } else {
                long long s = 0;
                for (int i = l; i <= r; ++i) s += a[i];
                assert(st.range_sum(l, r) == s);
            }
        }
    }
    cout << "segment-tree-lazy-range-add-sum: ok\n";
    return 0;
}
