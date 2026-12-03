// Template: persistent segment tree by path copying (point set, range sum, every version kept)
// Signal: old versions stay queryable after later updates; "copy array k" or "query version v"; one update changes
//         one position, so only one root-to-leaf path changes.
// Assumes: 1-based a[1..n] (a[0] unused); the root covers [1, n], a node over [tl, tr] splits at tm = (tl + tr) / 2;
//          inclusive query [l, r] with 1 <= l <= r <= n; node 0 is the empty node (sum 0, children 0); sums fit in
//          long long. A version is the id of its root: copying a version is copying an int.
// Exposes: PersistentSegTree(n, max_updates), build(a) -> root of the first version, update(root, pos, val) -> root of
//          a new version equal to the old one with a[pos] = val (the old root is unchanged), query(root, l, r).
// Complexity: build O(n) with 2n - 1 nodes; update O(log n) time and one new node per node on the path to a[pos], at
//          most ceil(log2 n) + 1; query O(log n); memory 16 bytes per node.
// Main trap: writing into a node that an older version can reach (an in-place update) changes that version too.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/data-structures/persistent-data-structures/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/data-structures/persistent-data-structures/rangequeriesandcopies/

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
    vector<long long> a = {0, 2, 3, 1, 2, 5};  // a[1..5]
    PersistentSegTree st(5, 1);
    int v1 = st.build(a);             // 9 nodes
    int v2 = st.update(v1, 2, 5);     // a[2] = 5 in a new version: 4 new nodes
    cout << st.query(v1, 1, 5) << ' ' << st.query(v2, 1, 5) << ' ' << st.nodes() << '\n';  // 13 15 13
    return 0;
}
