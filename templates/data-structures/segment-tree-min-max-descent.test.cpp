// Stress test: MinMaxSegTree (recursive, 1-based [1, n]) vs a plain array: range min / max and the descent
// first_at_least(l, x), on random point sets.
#define main template_demo_main
#include "segment-tree-min-max-descent.cpp"
#undef main

#include <cassert>
#include <random>

int main() {
    // Edge cases: n = 1; no answer (-1); the answer at l itself and at n.
    {
        MinMaxSegTree one(1);
        one.build({0, 7});
        assert(one.query_min(1, 1) == 7 && one.query_max(1, 1) == 7);
        assert(one.first_at_least(1, 7) == 1 && one.first_at_least(1, 8) == -1);
    }
    {
        // the example of the topic page: a = [5, 3, 7, 2, 6, 1, 9, 4]
        MinMaxSegTree st(8);
        st.build({0, 5, 3, 7, 2, 6, 1, 9, 4});
        assert(st.query_min(2, 6) == 1 && st.query_max(2, 6) == 7);
        assert(st.first_at_least(2, 8) == 7 && st.first_at_least(1, 5) == 1 && st.first_at_least(8, 5) == -1);
        assert(st.first_at_least(8, 4) == 8 && st.first_at_least(1, 10) == -1);
        st.update(4, 8);
        assert(st.first_at_least(2, 8) == 4 && st.query_max(1, 8) == 9 && st.query_min(1, 8) == 1);
    }
    mt19937 rng(20261202);
    for (int round = 0; round < 400; ++round) {
        int n = 1 + rng() % 40;
        long long span = (round % 2) ? 5 : 1000000000LL;
        auto val = [&]() { return (long long)(rng() % (2 * span + 1)) - span; };
        vector<long long> a(n + 1, 0);
        for (int i = 1; i <= n; ++i) a[i] = val();
        MinMaxSegTree st(n);
        st.build(a);
        for (int op = 0; op < 80; ++op) {
            int kind = rng() % 3;
            if (kind == 0) {
                int p = 1 + rng() % n;
                a[p] = val();
                st.update(p, a[p]);
            } else if (kind == 1) {
                int l = 1 + rng() % n, r = 1 + rng() % n;
                if (l > r) swap(l, r);
                long long lo = a[l], hi = a[l];
                for (int i = l; i <= r; ++i) lo = min(lo, a[i]), hi = max(hi, a[i]);
                assert(st.query_min(l, r) == lo && st.query_max(l, r) == hi);
            } else {
                int l = 1 + rng() % n;
                long long x = val();
                int want = -1;
                for (int i = l; i <= n; ++i)
                    if (a[i] >= x) { want = i; break; }
                assert(st.first_at_least(l, x) == want);
            }
        }
    }
    cout << "segment-tree-min-max-descent: ok\n";
    return 0;
}
