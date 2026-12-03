// Stress test: PersistentSegTree (persistent-segment-tree-point-set-sum.cpp) against a list of plain arrays, one per
// version: random builds, updates of random old versions (branching), copies and range sums; after every update the
// number of new nodes equals the depth of the leaf, and every older version still answers as before.
#define main template_demo_main
#include "persistent-segment-tree-point-set-sum.cpp"
#undef main

#include <cassert>
#include <random>

mt19937 rng(20261203);

int leaf_depth(int n, int pos) {  // nodes on the path from the root to the leaf of pos
    int tl = 1, tr = n, d = 1;
    while (tl < tr) {
        int tm = (tl + tr) / 2;
        if (pos <= tm) tr = tm;
        else tl = tm + 1;
        ++d;
    }
    return d;
}

int main() {
    {  // the worked example of the topic page
        PersistentSegTree st(5, 1);
        int v1 = st.build({0, 2, 3, 1, 2, 5});
        assert(st.nodes() == 9 && st.query(v1, 1, 5) == 13);
        int v2 = st.update(v1, 2, 5);
        assert(st.nodes() == 13 && st.query(v1, 1, 5) == 13 && st.query(v2, 1, 5) == 15);
        assert(st.query(v2, 2, 2) == 5 && st.query(v1, 2, 2) == 3 && st.query(v2, 3, 5) == 8);
    }
    {  // n = 1
        PersistentSegTree st(1, 2);
        int v1 = st.build({0, 7});
        int v2 = st.update(v1, 1, 1000000000);
        int v3 = st.update(v2, 1, -4);
        assert(st.query(v1, 1, 1) == 7 && st.query(v2, 1, 1) == 1000000000 && st.query(v3, 1, 1) == -4);
        assert(st.nodes() == 3);
    }
    for (int round = 0; round < 1500; ++round) {
        int n = 1 + (int)(rng() % 33);
        int ops = 1 + (int)(rng() % 80);
        long long span = round % 3 == 0 ? 1000000000LL : 9;
        vector<long long> a(n + 1, 0);
        for (int i = 1; i <= n; ++i) a[i] = (long long)(rng() % (unsigned long long)(2 * span + 1)) - span;
        PersistentSegTree st(n, ops);
        vector<int> root = {st.build(a)};
        vector<vector<long long>> arr = {a};
        assert(st.nodes() == 2 * n - 1);
        for (int op = 0; op < ops; ++op) {
            int k = (int)(rng() % root.size());
            int t = (int)(rng() % 3);
            if (t == 0) {
                int pos = 1 + (int)(rng() % n);
                long long val = (long long)(rng() % (unsigned long long)(2 * span + 1)) - span;
                int before = st.nodes();
                int r = st.update(root[k], pos, val);
                assert(st.nodes() - before == leaf_depth(n, pos));
                vector<long long> b = arr[k];
                b[pos] = val;
                if (rng() % 2) root[k] = r, arr[k] = b;  // update in place (CSES) ...
                else root.push_back(r), arr.push_back(b);  // ... or keep the old version too
            } else if (t == 1) {
                root.push_back(root[k]), arr.push_back(arr[k]);  // copy = copy the root id
            }
            for (int q = 0; q < 3; ++q) {  // every version, not only the newest, still answers
                int w = (int)(rng() % root.size());
                int l = 1 + (int)(rng() % n), r = 1 + (int)(rng() % n);
                if (l > r) swap(l, r);
                long long want = 0;
                for (int i = l; i <= r; ++i) want += arr[w][i];
                assert(st.query(root[w], l, r) == want);
            }
        }
    }
    {  // CSES limits: 2 * 10^5 values of 10^9, 2 * 10^5 updates; capacity is reserved, sums reach 2 * 10^14
        int n = 200000, q = 200000;
        vector<long long> a(n + 1, 1000000000LL);
        PersistentSegTree st(n, q);
        int r = st.build(a);
        size_t cap = st.sum.capacity();
        for (int i = 0; i < q; ++i) r = st.update(r, 1 + (int)(rng() % n), 1000000000LL);
        assert(st.sum.capacity() == cap && st.nodes() <= 2 * n - 1 + q * 19);
        assert(st.query(r, 1, n) == 200000LL * 1000000000LL);
    }
    cout << "ok\n";
    return 0;
}
