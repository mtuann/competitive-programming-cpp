// Stress test: SegTree (recursive, 1-based [1, n]) vs a plain array, on random point sets and range sums.
#define main template_demo_main
#include "segment-tree-recursive-sum.cpp"
#undef main

#include <cassert>
#include <random>

int main() {
    // Edge cases: n = 1, n = 2, the worked example of the topic page.
    {
        SegTree one(1);
        one.build({0, 7});
        assert(one.query(1, 1) == 7);
        one.update(1, -3);
        assert(one.query(1, 1) == -3);
        SegTree two(2);
        two.build({0, 4, 2});
        assert(two.query(1, 1) == 4 && two.query(2, 2) == 2 && two.query(1, 2) == 6);
    }
    {
        // a = [5, 3, 7, 2, 6, 1] (n = 6): node 1 = [1, 6], 2 = [1, 3], 3 = [4, 6]
        SegTree st(6);
        st.build({0, 5, 3, 7, 2, 6, 1});
        assert(st.t[1] == 24 && st.t[2] == 15 && st.t[3] == 9);
        assert(st.query(2, 5) == 18);
        st.update(4, 10);
        assert(st.t[1] == 32 && st.t[3] == 17 && st.query(2, 5) == 26);
    }
    mt19937 rng(20261202);
    for (int round = 0; round < 400; ++round) {
        int n = 1 + rng() % 40;
        long long span = (round % 2) ? 5 : 1000000000LL;
        vector<long long> a(n + 1, 0);
        for (int i = 1; i <= n; ++i) a[i] = (long long)(rng() % (2 * span + 1)) - span;
        SegTree st(n);
        st.build(a);
        for (int op = 0; op < 60; ++op) {
            if (rng() % 2) {
                int p = 1 + rng() % n;
                a[p] = (long long)(rng() % (2 * span + 1)) - span;
                st.update(p, a[p]);
            } else {
                int l = 1 + rng() % n, r = 1 + rng() % n;
                if (l > r) swap(l, r);
                long long s = 0;
                for (int i = l; i <= r; ++i) s += a[i];
                assert(st.query(l, r) == s);
            }
        }
        for (int l = 1; l <= n; ++l) {
            long long s = 0;
            for (int r = l; r <= n; ++r) {
                s += a[r];
                assert(st.query(l, r) == s);
            }
        }
    }
    cout << "segment-tree-recursive-sum: ok\n";
    return 0;
}
