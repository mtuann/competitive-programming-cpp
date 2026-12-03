// Stress test: MaxSubarraySegTree (recursive, 1-based [1, n], custom node) vs Kadane on a plain array: maximum
// non-empty subarray sum, best prefix, best suffix and total of a[l..r], on random point sets.
#define main template_demo_main
#include "segment-tree-max-subarray.cpp"
#undef main

#include <cassert>
#include <climits>
#include <random>

int main() {
    {
        // n = 1; all values negative (the answer is the largest single value, not 0).
        MaxSubarraySegTree one(1);
        one.build({0, -4});
        assert(one.query(1, 1).best == -4);
        MaxSubarraySegTree neg(3);
        neg.build({0, -3, -1, -2});
        Node q = neg.query(1, 3);
        assert(q.best == -1 && q.pref == -3 && q.suf == -2 && q.sum == -6);
    }
    {
        // the example of the topic page: [2, -5, 3, 4]
        MaxSubarraySegTree st(4);
        st.build({0, 2, -5, 3, 4});
        Node L = st.query(1, 2), R = st.query(3, 4), all = st.query(1, 4);
        assert(L.sum == -3 && L.pref == 2 && L.suf == -3 && L.best == 2);
        assert(R.sum == 7 && R.pref == 7 && R.suf == 7 && R.best == 7);
        assert(all.best == 7);
    }
    mt19937 rng(20261202);
    for (int round = 0; round < 400; ++round) {
        int n = 1 + rng() % 40;
        long long span = (round % 2) ? 4 : 1000000000LL;
        auto val = [&]() { return (long long)(rng() % (2 * span + 1)) - span; };
        vector<long long> a(n + 1, 0);
        for (int i = 1; i <= n; ++i) a[i] = val();
        MaxSubarraySegTree st(n);
        st.build(a);
        for (int op = 0; op < 80; ++op) {
            if (rng() % 3 == 0) {
                int p = 1 + rng() % n;
                a[p] = val();
                st.update(p, a[p]);
                continue;
            }
            int l = 1 + rng() % n, r = 1 + rng() % n;
            if (l > r) swap(l, r);
            long long best = LLONG_MIN, pref = LLONG_MIN, suf = LLONG_MIN, sum = 0;
            for (int i = l; i <= r; ++i) {
                long long s = 0;
                for (int j = i; j <= r; ++j) s += a[j], best = max(best, s);
                sum += a[i];
                pref = max(pref, sum);
            }
            long long s = 0;
            for (int i = r; i >= l; --i) s += a[i], suf = max(suf, s);
            Node q = st.query(l, r);
            assert(q.best == best && q.pref == pref && q.suf == suf && q.sum == sum);
        }
    }
    cout << "segment-tree-max-subarray: ok\n";
    return 0;
}
