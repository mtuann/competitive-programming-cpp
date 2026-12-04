// Stress test: BeatsChmin (1-based [1, n]) vs a plain array, with the whole tree checked after every operation:
// every node must equal the pull of its children after the node's own cap is applied to them (so max2 is the
// STRICT second maximum, cnt counts the maxima, and every pending cap is one the child can absorb in O(1)).
// Then a timing guard: 2000 chmins on 2^17 equal values must stay O(1) each (a non-strict max2 makes each O(n)).
#define main template_demo_main
#include "segment-tree-beats-chmin-sum.cpp"
#undef main

#include <cassert>
#include <chrono>
#include <random>

using Node = BeatsChmin::Node;

static Node merge(Node a, Node b) {
    Node c;
    c.sum = a.sum + b.sum;
    if (a.max1 == b.max1) c.max1 = a.max1, c.cnt = a.cnt + b.cnt, c.max2 = max(a.max2, b.max2);
    else if (a.max1 > b.max1) c.max1 = a.max1, c.cnt = a.cnt, c.max2 = max(a.max2, b.max1);
    else c.max1 = b.max1, c.cnt = b.cnt, c.max2 = max(a.max1, b.max2);
    return c;
}

static Node capped(Node c, long long cap) {
    if (c.max1 > cap) {
        assert(c.max2 < cap);  // the pending cap must be absorbable by the child
        c.sum -= (c.max1 - cap) * c.cnt;
        c.max1 = cap;
    }
    return c;
}

// Checks the subtree of v and returns the true values of its range (caps from above applied by the caller).
static void check(const BeatsChmin &st, int v, int tl, int tr, long long cap, const vector<long long> &a) {
    Node x = capped(st.t[v], cap);
    assert(x.max2 < x.max1 && x.cnt >= 1);
    if (tl == tr) {
        assert(st.t[v].max2 == LLONG_MIN && st.t[v].cnt == 1 && st.t[v].sum == st.t[v].max1);
        assert(x.max1 == a[tl]);
        return;
    }
    int tm = (tl + tr) / 2;
    Node m = merge(capped(st.t[2 * v], st.t[v].max1), capped(st.t[2 * v + 1], st.t[v].max1));
    assert(m.sum == st.t[v].sum && m.max1 == st.t[v].max1 && m.max2 == st.t[v].max2 && m.cnt == st.t[v].cnt);
    long long down = min(cap, st.t[v].max1);
    check(st, 2 * v, tl, tm, down, a);
    check(st, 2 * v + 1, tm + 1, tr, down, a);
}

int main() {
    {
        // The worked example: chmin(1, 8, 6) then chmin(2, 5, 3), sum(1, 4) = 12, max = 6.
        BeatsChmin st(8);
        vector<long long> a = {0, 4, 9, 2, 7, 5, 8, 1, 6};
        st.build(a);
        assert(st.t[1].max1 == 9 && st.t[1].max2 == 8 && st.t[1].sum == 42);
        st.range_chmin(1, 8, 6);
        assert(st.t[1].max1 == 6 && st.t[1].cnt == 4 && st.t[1].max2 == 5 && st.t[1].sum == 36);
        st.range_chmin(2, 5, 3);
        assert(st.range_sum(1, 4) == 12 && st.range_max(1, 8) == 6 && st.range_sum(1, 8) == 28);
    }
    {
        // n = 1, a chmin above the value, then below it, values near 2^31 (HDU 5306 bounds).
        BeatsChmin st(1);
        st.build({0, (1LL << 31) - 1});
        st.range_chmin(1, 1, (1LL << 31) - 1);
        assert(st.range_sum(1, 1) == (1LL << 31) - 1);
        st.range_chmin(1, 1, 0);
        assert(st.range_sum(1, 1) == 0 && st.range_max(1, 1) == 0);
    }
    mt19937_64 rng(20261203);
    for (int round = 0; round < 600; ++round) {
        int n = 1 + rng() % 40;
        long long span = round % 3 == 0 ? 4 : round % 3 == 1 ? 50 : (1LL << 31) - 1;
        vector<long long> a(n + 1, 0);
        for (int i = 1; i <= n; ++i) a[i] = rng() % (span + 1);
        BeatsChmin st(n);
        st.build(a);
        check(st, 1, 1, n, LLONG_MAX, a);
        for (int op = 0; op < 60; ++op) {
            int l = 1 + rng() % n, r = 1 + rng() % n;
            if (l > r) swap(l, r);
            int kind = rng() % 3;
            if (kind == 0) {
                long long x = rng() % (span + 1);
                for (int i = l; i <= r; ++i) a[i] = min(a[i], x);
                st.range_chmin(l, r, x);
                check(st, 1, 1, n, LLONG_MAX, a);
            } else if (kind == 1) {
                long long s = 0;
                for (int i = l; i <= r; ++i) s += a[i];
                assert(st.range_sum(l, r) == s);
            } else {
                long long m = LLONG_MIN;
                for (int i = l; i <= r; ++i) m = max(m, a[i]);
                assert(st.range_max(l, r) == m);
            }
        }
    }
    {
        // Timing guard on equal values (sum asserted too).
        int n = 1 << 17;
        BeatsChmin st(n);
        st.build(vector<long long>(n + 1, 1000000000));
        auto start = chrono::steady_clock::now();
        for (int k = 0; k < 2000; ++k) {
            st.range_chmin(1, n, 1000000000 - k);
            double sec = chrono::duration<double>(chrono::steady_clock::now() - start).count();
            assert(sec < 5.0 && "chmin on equal values must be O(1) at the root");
        }
        assert(st.range_sum(1, n) == (long long)n * (1000000000 - 1999));
    }
    cout << "segment-tree-beats-chmin-sum: ok\n";
    return 0;
}
