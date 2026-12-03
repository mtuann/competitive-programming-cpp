// Stress test: DynSegTree (dynamic, root over [lo, hi], node 0 = null) vs a std::map, on random adds and range sums,
// plus the node-count bounds: at most ceil(log2 N) + 1 new nodes per add, and nodes() <= sum over d of min(2^d, adds).
#define main template_demo_main
#include "dynamic-segment-tree.cpp"
#undef main

#include <cassert>
#include <map>
#include <random>

static int ceil_log2(long long n) {  // smallest h with 2^h >= n
    int h = 0;
    while ((1LL << h) < n) ++h;
    return h;
}

// Union of the root-to-leaf paths of `adds` positions: level d holds at most min(2^d, adds) nodes.
static long long node_bound(long long adds, int h) {
    long long s = 0;
    for (int d = 0; d <= h; ++d) s += min(1LL << d, adds);
    return s;
}

int main() {
    // Edge cases: a single position, the demo of the template, negative ranges, the topic page's worked example.
    {
        DynSegTree one(5, 5);
        assert(one.query(5, 5) == 0 && one.nodes() == 0);
        one.add(5, 7);
        assert(one.query(5, 5) == 7 && one.nodes() == 1);
        one.add(5, -7);
        assert(one.query(5, 5) == 0 && one.nodes() == 1);
    }
    {
        DynSegTree st(1, 1000000000);
        st.add(3, 1);
        assert(st.nodes() == 31);  // leaf 3 is at depth 30
        st.add(1000000000, 5);
        assert(st.nodes() == 60);  // leaf 1e9 is at depth 29, the root is shared
        st.add(11, 2);
        assert(st.nodes() == 64);  // shares 27 nodes with the path of 3
        assert(st.query(1, 11) == 3 && st.query(4, 1000000000) == 7 && st.query(1, 1000000000) == 8);
        assert(st.query(12, 999999999) == 0 && st.query(7, 3) == 0);
    }
    {
        DynSegTree st(-1000000000, 1000000000);
        st.add(-1000000000, 4);
        st.add(0, 1);
        st.add(1000000000, 2);
        assert(st.query(-1000000000, -1) == 4 && st.query(0, 0) == 1 && st.query(-5, 1000000000) == 3);
    }
    {
        // Worked example of the page: N = 16, values 3, 11, 12 (counts), then count [2, 12] = 3 and count [5, 10] = 0.
        DynSegTree st(1, 16);
        st.add(3, 1);
        assert(st.nodes() == 5);
        st.add(11, 1);
        assert(st.nodes() == 9);
        st.add(12, 1);
        assert(st.nodes() == 10);
        assert(st.query(2, 12) == 3 && st.query(5, 10) == 0);
    }
    mt19937_64 rng(20261202);
    for (int round = 0; round < 600; ++round) {
        long long lo = (round % 3 == 0) ? -(long long)(rng() % 1000) : 1;
        long long span = (round % 2) ? 1 + rng() % 40 : 1 + rng() % 1000000000LL;
        long long hi = lo + span - 1;
        int h = ceil_log2(span);
        DynSegTree st(lo, hi);
        map<long long, long long> a;
        long long adds = 0;
        for (int op = 0; op < 80; ++op) {
            if (rng() % 2) {
                long long p = lo + (long long)(rng() % span);
                long long d = (long long)(rng() % 2001) - 1000;
                int before = st.nodes();
                st.add(p, d);
                ++adds;
                a[p] += d;
                assert(st.nodes() - before <= h + 1);
                assert(st.nodes() <= node_bound(adds, h));
                assert(st.nodes() <= 1 + adds * h);
            } else {
                long long l = lo + (long long)(rng() % span), r = lo + (long long)(rng() % span);
                if (l > r) swap(l, r);
                long long want = 0;
                for (auto it = a.lower_bound(l); it != a.end() && it->first <= r; ++it) want += it->second;
                assert(st.query(l, r) == want);
            }
        }
    }
    // The bound at the Salary Queries limits (n + q = 4e5 adds over [1, 1e9]): 5 324 287 nodes, 16 bytes each.
    assert(ceil_log2(1000000000) == 30);
    assert(node_bound(400000, 30) == 5324287);
    assert(1 + 400000LL * 30 == 12000001);
    cout << "dynamic-segment-tree: all tests passed\n";
    return 0;
}
