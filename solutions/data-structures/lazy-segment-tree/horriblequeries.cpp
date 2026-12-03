// Problem: HORRIBLE - Horrible Queries
// Judge: SPOJ
// Source URL: https://www.spoj.com/problems/HORRIBLE/
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/data-structures/lazy-segment-tree/horriblequeries/
// Template: templates/data-structures/segment-tree-lazy-range-add-sum.cpp (unchanged).
// Convention: 1-based a[1..n], node 1 over [1, n], inclusive [p, q]: the input is used as read.

#include <iostream>
#include <utility>
#include <vector>

using namespace std;

struct LazySegTree {
    int n;
    vector<long long> t;     // t[v] = true sum of the range of node v
    vector<long long> lazy;  // lazy[v] = amount every element of the range still owes to the children of v

    explicit LazySegTree(int n) : n(n), t(4 * n, 0), lazy(4 * n, 0) {}

    void build(const vector<long long> &a) { build(1, 1, n, a); }
    void range_add(int l, int r, long long x) { range_add(1, 1, n, l, r, x); }
    long long range_sum(int l, int r) { return range_sum(1, 1, n, l, r); }

private:
    void build(int v, int tl, int tr, const vector<long long> &a) {
        lazy[v] = 0;
        if (tl == tr) {
            t[v] = a[tl];
            return;
        }
        int tm = (tl + tr) / 2;
        build(2 * v, tl, tm, a);
        build(2 * v + 1, tm + 1, tr, a);
        t[v] = t[2 * v] + t[2 * v + 1];
    }

    void apply(int v, int tl, int tr, long long x) {
        t[v] += x * (tr - tl + 1);
        lazy[v] += x;
    }

    void push(int v, int tl, int tr) {
        if (lazy[v] == 0) {
            return;
        }
        int tm = (tl + tr) / 2;
        apply(2 * v, tl, tm, lazy[v]);
        apply(2 * v + 1, tm + 1, tr, lazy[v]);
        lazy[v] = 0;
    }

    void range_add(int v, int tl, int tr, int l, int r, long long x) {
        if (r < tl || tr < l) {
            return;
        }
        if (l <= tl && tr <= r) {
            apply(v, tl, tr, x);
            return;
        }
        push(v, tl, tr);
        int tm = (tl + tr) / 2;
        range_add(2 * v, tl, tm, l, r, x);
        range_add(2 * v + 1, tm + 1, tr, l, r, x);
        t[v] = t[2 * v] + t[2 * v + 1];
    }

    long long range_sum(int v, int tl, int tr, int l, int r) {
        if (r < tl || tr < l) {
            return 0;
        }
        if (l <= tl && tr <= r) {
            return t[v];
        }
        push(v, tl, tr);
        int tm = (tl + tr) / 2;
        return range_sum(2 * v, tl, tm, l, r) + range_sum(2 * v + 1, tm + 1, tr, l, r);
    }
};

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int tc;
    cin >> tc;
    while (tc--) {
        int n, c;
        cin >> n >> c;
        LazySegTree st(n);                   // a fresh tree per test case: all zeros
        st.build(vector<long long>(n + 1, 0));
        while (c--) {
            int type, p, q;
            cin >> type >> p >> q;
            if (p > q) swap(p, q);           // defensive: the statement does not promise p <= q
            if (type == 0) {
                long long v;
                cin >> v;
                st.range_add(p, q, v);
            } else {
                cout << st.range_sum(p, q) << '\n';
            }
        }
    }
    return 0;
}
