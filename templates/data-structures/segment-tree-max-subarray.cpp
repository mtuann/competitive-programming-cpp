// Template: recursive segment tree with a custom node: maximum subarray sum of a[l..r] with point sets
// Signal: "maximum subarray sum on a range, with updates" (Kadane that must survive point sets); the pattern for any
//         node with several fields (sum, best prefix, best suffix, best inside).
// Assumes: 1-based a[1..n] (a[0] unused); node 1 is the root over [1, n], node v has children 2v and 2v + 1;
//          inclusive query [l, r] with 1 <= l <= r <= n; subarrays are non-empty; sums fit in long long.
// Exposes: MaxSubarraySegTree(n), build(a) with a.size() = n + 1, update(pos, val) sets a[pos] = val,
//          query(l, r) = the Node of a[l..r] (best = maximum sum of a non-empty subarray inside [l, r]).
// Complexity: O(n) build, O(log n) update and query; 4n nodes of four long long.
// Main trap: the merge is not commutative (left before right), and there is no identity node: the query merges only
//            children that intersect [l, r].
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/data-structures/segment-tree-descent-custom-nodes/

#include <algorithm>
#include <iostream>
#include <vector>

using namespace std;

struct Node {
    long long sum, pref, suf, best;  // total, best prefix, best suffix, best subarray (all non-empty)
};

Node leaf(long long x) { return {x, x, x, x}; }

Node merge(const Node &L, const Node &R) {
    return {L.sum + R.sum, max(L.pref, L.sum + R.pref), max(R.suf, R.sum + L.suf), max({L.best, R.best, L.suf + R.pref})};
}

struct MaxSubarraySegTree {
    int n;
    vector<Node> t;  // t[v] = the node of a over the range of node v

    explicit MaxSubarraySegTree(int n) : n(n), t(4 * n) {}

    void build(const vector<long long> &a) { build(1, 1, n, a); }
    void update(int pos, long long val) { update(1, 1, n, pos, val); }
    Node query(int l, int r) { return query(1, 1, n, l, r); }

private:
    void build(int v, int tl, int tr, const vector<long long> &a) {
        if (tl == tr) {
            t[v] = leaf(a[tl]);
            return;
        }
        int tm = (tl + tr) / 2;
        build(2 * v, tl, tm, a);
        build(2 * v + 1, tm + 1, tr, a);
        t[v] = merge(t[2 * v], t[2 * v + 1]);
    }

    void update(int v, int tl, int tr, int pos, long long val) {
        if (tl == tr) {
            t[v] = leaf(val);
            return;
        }
        int tm = (tl + tr) / 2;
        if (pos <= tm) {
            update(2 * v, tl, tm, pos, val);
        } else {
            update(2 * v + 1, tm + 1, tr, pos, val);
        }
        t[v] = merge(t[2 * v], t[2 * v + 1]);
    }

    // Called only on nodes that intersect [l, r], so no identity node is needed.
    Node query(int v, int tl, int tr, int l, int r) {
        if (l <= tl && tr <= r) {
            return t[v];
        }
        int tm = (tl + tr) / 2;
        if (r <= tm) {
            return query(2 * v, tl, tm, l, r);
        }
        if (l > tm) {
            return query(2 * v + 1, tm + 1, tr, l, r);
        }
        return merge(query(2 * v, tl, tm, l, r), query(2 * v + 1, tm + 1, tr, l, r));
    }
};

int main() {
    vector<long long> a = {0, 2, -5, 3, 4};  // a[1..4]
    MaxSubarraySegTree st(4);
    st.build(a);
    cout << st.query(1, 4).best << ' ' << st.query(1, 2).best << '\n';  // 7 2
    st.update(2, 5);
    cout << st.query(1, 4).best << '\n';                                // 14
    return 0;
}
