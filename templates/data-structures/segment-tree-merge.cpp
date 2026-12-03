// Template: segment tree merging and splitting (a forest of dynamic count trees over one value range)
// Signal: every vertex / group owns a multiset of values in [1, m]; groups are united (subtree answers, DSU-like unions)
//         or cut by value, and each group is asked counts or the k-th value.
// Assumes: values are integers in [1, m], inclusive; every tree is recursive over [1, m], node v over [tl, tr] splits at
//          tm = (tl + tr) / 2 into [tl, tm] and [tm + 1, tr]; a tree is the index of its root, 0 = empty tree.
//          Nodes live in one pool shared by all trees; node 0 is the null node (no children, count 0).
// Exposes: SegForest(m, reserve_nodes); insert(root, x, c) returns the new root after adding c copies of x;
//          merge(a, b) returns the root of the union (destroys both inputs); split(root, x) returns {values <= x, values > x};
//          count(root, l, r) = number of values in [l, r]; kth(root, k) = k-th smallest value (1-based k, k <= total).
// Complexity: insert O(log m) and at most ceil(log2 m) + 1 new nodes; all merges together O(nodes ever created);
//          split O(log m) with at most ceil(log2 m) new nodes; 16 bytes per node.
// Main trap: merge reuses the nodes of a and b; after merge(a, b) neither old root may be used again.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/data-structures/segment-tree-dynamic-merging/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/data-structures/segment-tree-dynamic-merging/lomsatgelral/

#include <iostream>
#include <utility>
#include <vector>

using namespace std;

struct SegForest {
    int m;
    vector<int> L, R;       // children; 0 = null
    vector<long long> cnt;  // cnt[v] = how many values of the tree lie in the range of node v; cnt[0] = 0

    SegForest(int m, int reserve_nodes = 0) : m(m), L(1, 0), R(1, 0), cnt(1, 0) {
        L.reserve(reserve_nodes + 1);
        R.reserve(reserve_nodes + 1);
        cnt.reserve(reserve_nodes + 1);
    }

    int nodes() const { return (int)L.size() - 1; }
    int insert(int root, int x, long long c = 1) { return insert(root, 1, m, x, c); }
    int merge(int a, int b) { return merge(a, b, 1, m); }
    pair<int, int> split(int root, int x) { return split(root, 1, m, x); }
    long long count(int root, int l, int r) const { return count(root, 1, m, l, r); }
    int kth(int root, long long k) const { return kth(root, 1, m, k); }

private:
    int new_node() {
        L.push_back(0);
        R.push_back(0);
        cnt.push_back(0);
        return (int)L.size() - 1;
    }
    void pull(int v) { cnt[v] = cnt[L[v]] + cnt[R[v]]; }

    int insert(int v, int tl, int tr, int x, long long c) {
        if (v == 0) v = new_node();
        if (tl == tr) {
            cnt[v] += c;
            return v;
        }
        int tm = (tl + tr) / 2;
        if (x <= tm) {
            int ch = insert(L[v], tl, tm, x, c);
            L[v] = ch;
        } else {
            int ch = insert(R[v], tm + 1, tr, x, c);
            R[v] = ch;
        }
        pull(v);
        return v;
    }

    int merge(int a, int b, int tl, int tr) {
        if (a == 0 || b == 0) return a ^ b;  // one side is empty: keep the other subtree as it is
        if (tl == tr) {
            cnt[a] += cnt[b];  // two leaves of the same value: add the counts; node b is dropped
            return a;
        }
        int tm = (tl + tr) / 2;
        L[a] = merge(L[a], L[b], tl, tm);  // merge never creates nodes, so L stays where it is
        R[a] = merge(R[a], R[b], tm + 1, tr);
        pull(a);
        return a;
    }

    pair<int, int> split(int v, int tl, int tr, int x) {
        if (v == 0) return {0, 0};
        if (tr <= x) return {v, 0};  // the whole node is <= x
        if (x < tl) return {0, v};   // the whole node is > x
        int u = new_node();          // u takes the part > x; v keeps the part <= x
        int tm = (tl + tr) / 2;
        if (x <= tm) {
            pair<int, int> s = split(L[v], tl, tm, x);
            L[v] = s.first;
            L[u] = s.second;
            R[u] = R[v];
            R[v] = 0;
        } else {
            pair<int, int> s = split(R[v], tm + 1, tr, x);
            R[v] = s.first;
            R[u] = s.second;
        }
        pull(v);
        pull(u);
        return {v, u};
    }

    long long count(int v, int tl, int tr, int l, int r) const {
        if (v == 0 || r < tl || tr < l) return 0;
        if (l <= tl && tr <= r) return cnt[v];
        int tm = (tl + tr) / 2;
        return count(L[v], tl, tm, l, r) + count(R[v], tm + 1, tr, l, r);
    }

    int kth(int v, int tl, int tr, long long k) const {
        if (tl == tr) return tl;
        int tm = (tl + tr) / 2;
        if (k <= cnt[L[v]]) return kth(L[v], tl, tm, k);
        return kth(R[v], tm + 1, tr, k - cnt[L[v]]);
    }
};

int main() {
    SegForest f(8);
    int a = 0, b = 0;
    for (int x : {2, 5, 5}) a = f.insert(a, x);  // a = {2, 5, 5}
    for (int x : {5, 7}) b = f.insert(b, x);     // b = {5, 7}
    int c = f.merge(a, b);                       // c = {2, 5, 5, 5, 7}
    cout << f.count(c, 5, 5) << ' ' << f.kth(c, 4) << '\n';  // 3 5
    pair<int, int> s = f.split(c, 4);            // {2} and {5, 5, 5, 7}
    cout << f.count(s.first, 1, 8) << ' ' << f.count(s.second, 1, 8) << ' ' << f.kth(s.second, 4) << '\n';  // 1 4 7
    return 0;
}
