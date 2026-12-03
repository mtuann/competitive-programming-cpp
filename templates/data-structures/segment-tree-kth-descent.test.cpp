// Stress test: KthSegTree (recursive, 1-based [1, n]) vs a plain array: range sums and the prefix-sum descent
// kth(k) = smallest p with a[1] + ... + a[p] >= k, on random point sets with non-negative values.
#define main template_demo_main
#include "segment-tree-kth-descent.cpp"
#undef main

#include <cassert>
#include <random>

int main() {
    // Edge cases: n = 1; k larger than the total (-1); zeros before and after the answer.
    {
        KthSegTree one(1);
        one.build({0, 3});
        assert(one.kth(1) == 1 && one.kth(3) == 1 && one.kth(4) == -1);
        one.update(1, 0);
        assert(one.kth(1) == -1 && one.query(1, 1) == 0);
    }
    {
        // the example of the topic page: counts [1, 0, 1, 1, 0, 1, 0, 1]
        KthSegTree st(8);
        st.build({0, 1, 0, 1, 1, 0, 1, 0, 1});
        assert(st.kth(1) == 1 && st.kth(2) == 3 && st.kth(3) == 4 && st.kth(4) == 6 && st.kth(5) == 8 && st.kth(6) == -1);
        st.update(3, 0);
        assert(st.kth(2) == 4 && st.kth(3) == 6 && st.query(1, 4) == 2);
    }
    {
        // List Removals sample: [2, 6, 1, 4, 2], positions 3 1 3 1 1 -> 1 2 2 6 4
        vector<long long> x = {0, 2, 6, 1, 4, 2};
        KthSegTree st(5);
        st.build({0, 1, 1, 1, 1, 1});
        vector<long long> got;
        for (int p : {3, 1, 3, 1, 1}) {
            int i = st.kth(p);
            got.push_back(x[i]);
            st.update(i, 0);
        }
        assert((got == vector<long long>{1, 2, 2, 6, 4}));
    }
    mt19937 rng(20261202);
    for (int round = 0; round < 400; ++round) {
        int n = 1 + rng() % 40;
        long long span = (round % 2) ? 3 : 1000000000LL;
        auto val = [&]() { return (long long)(rng() % (span + 1)); };
        vector<long long> a(n + 1, 0);
        for (int i = 1; i <= n; ++i) a[i] = val();
        KthSegTree st(n);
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
                long long s = 0;
                for (int i = l; i <= r; ++i) s += a[i];
                assert(st.query(l, r) == s);
            } else {
                long long total = 0;
                for (int i = 1; i <= n; ++i) total += a[i];
                long long k = 1 + (long long)(rng() % (unsigned long long)(total + 2));
                int want = -1;
                long long s = 0;
                for (int i = 1; i <= n; ++i)
                    if ((s += a[i]) >= k) { want = i; break; }
                assert(st.kth(k) == want);
            }
        }
    }
    cout << "segment-tree-kth-descent: ok\n";
    return 0;
}
