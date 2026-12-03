// Problem: Range Queries and Copies
// Judge: CSES
// Source URL: https://cses.fi/problemset/task/1737
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/data-structures/persistent-data-structures/rangequeriesandcopies/
// Idea: array k is a root id roots[k] of a persistent segment tree (templates/data-structures/
// persistent-segment-tree-point-set-sum.cpp): "1 k a x" replaces roots[k] by a path-copied root, "2 k a b" queries it,
// "3 k" appends a copy of the int roots[k]. Arrays and positions are 1-based as in the input.
// Complexity: O((n + q) log n) time, at most 2n - 1 + 19q nodes of 16 bytes (about 67 MB at n = q = 2 * 10^5).

#include <iostream>
#include <vector>

using namespace std;

struct PersistentSegTree {
    int n;
    vector<int> lc, rc;     // children of each node (0 = none)
    vector<long long> sum;  // sum of a over the node's range, in every version that reaches the node

    PersistentSegTree(int n, int max_updates = 0) : n(n), lc(1, 0), rc(1, 0), sum(1, 0) {
        int depth = 1;
        while ((1 << (depth - 1)) < n) ++depth;  // nodes on a root-to-leaf path
        size_t cap = 2 * (size_t)n + (size_t)max_updates * depth + 1;
        lc.reserve(cap), rc.reserve(cap), sum.reserve(cap);
    }

    int build(const vector<long long> &a) { return build(1, n, a); }
    int update(int root, int pos, long long val) { return update(root, 1, n, pos, val); }
    long long query(int root, int l, int r) const { return query(root, 1, n, l, r); }
    int nodes() const { return (int)sum.size() - 1; }

private:
    int new_node(int l, int r, long long s) {
        lc.push_back(l), rc.push_back(r), sum.push_back(s);
        return (int)sum.size() - 1;
    }

    int build(int tl, int tr, const vector<long long> &a) {
        if (tl == tr) return new_node(0, 0, a[tl]);
        int tm = (tl + tr) / 2;
        int l = build(tl, tm, a), r = build(tm + 1, tr, a);
        return new_node(l, r, sum[l] + sum[r]);
    }

    // Returns a new node for [tl, tr] in the new version; the old node v is only read.
    int update(int v, int tl, int tr, int pos, long long val) {
        if (tl == tr) return new_node(0, 0, val);
        int tm = (tl + tr) / 2;
        int l = lc[v], r = rc[v];  // both children are shared with the old version ...
        if (pos <= tm) l = update(l, tl, tm, pos, val);  // ... except the one on the path, which is copied
        else r = update(r, tm + 1, tr, pos, val);
        return new_node(l, r, sum[l] + sum[r]);
    }

    long long query(int v, int tl, int tr, int l, int r) const {
        if (r < tl || tr < l) return 0;
        if (l <= tl && tr <= r) return sum[v];
        int tm = (tl + tr) / 2;
        return query(lc[v], tl, tm, l, r) + query(rc[v], tm + 1, tr, l, r);
    }
};

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n, q;
    cin >> n >> q;
    vector<long long> a(n + 1, 0);
    for (int i = 1; i <= n; ++i) cin >> a[i];
    PersistentSegTree st(n, q);
    vector<int> roots = {0, st.build(a)};  // roots[k] = root of array k (1-based); roots[0] unused
    while (q--) {
        int type, k;
        cin >> type >> k;
        if (type == 1) {
            int pos;
            long long x;
            cin >> pos >> x;
            roots[k] = st.update(roots[k], pos, x);
        } else if (type == 2) {
            int l, r;
            cin >> l >> r;
            cout << st.query(roots[k], l, r) << '\n';
        } else {
            roots.push_back(roots[k]);
        }
    }
    return 0;
}
