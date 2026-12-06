// Problem: Range Kth Smallest
// Judge: Library Checker
// Source URL: https://judge.yosupo.jp/problem/range_kth_smallest
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/data-structures/wavelet-tree/rangekthsmallest/
// Idea (persistent segment tree instead of a wavelet tree): compress the values to ranks 1..m; version i is a count
// tree over ranks holding a[1..i] (templates/data-structures/persistent-segment-tree-kth.cpp). The counts of a[i..j]
// are root[j] minus root[i - 1], node by node, so the k-th smallest is one walk down both versions.
// The judge's query "l r k" (0-based [l, r), 0-based k) is a[l + 1..r] with the (k + 1)-th smallest here.
// Complexity: O(N log N) build, O(log N) per query, N * (ceil(log2 N) + 1) nodes (3.8e6 nodes, 46 MB at N = 2e5).

#include <algorithm>
#include <cstdio>
#include <vector>

using namespace std;

struct PersistentCountTree {
    int m;
    vector<int> lc, rc, cnt;  // node 0 is the empty tree: cnt 0, children 0

    PersistentCountTree(int m, int max_inserts = 0) : m(m), lc(1, 0), rc(1, 0), cnt(1, 0) {
        int depth = 1;
        while ((1 << (depth - 1)) < m) ++depth;
        size_t cap = (size_t)max_inserts * depth + 1;
        lc.reserve(cap), rc.reserve(cap), cnt.reserve(cap);
    }

    int insert(int root, int rank) { return insert(root, 1, m, rank); }

    // u = root[l - 1], v = root[r]: the counts of a[l..r] are cnt[v] - cnt[u], node by node.
    int kth(int u, int v, int k) const {
        int tl = 1, tr = m;
        while (tl < tr) {
            int tm = (tl + tr) / 2;
            int left = cnt[lc[v]] - cnt[lc[u]];  // values of a[l..r] with rank in [tl, tm]
            if (k <= left) {
                u = lc[u], v = lc[v], tr = tm;
            } else {
                k -= left;
                u = rc[u], v = rc[v], tl = tm + 1;
            }
        }
        return tl;
    }

private:
    int insert(int v, int tl, int tr, int rank) {
        int l = lc[v], r = rc[v];
        if (tl < tr) {
            int tm = (tl + tr) / 2;
            if (rank <= tm) l = insert(l, tl, tm, rank);
            else r = insert(r, tm + 1, tr, rank);
        }
        lc.push_back(l), rc.push_back(r), cnt.push_back(cnt[v] + 1);
        return (int)cnt.size() - 1;
    }
};


int main() {
    int n, q;
    if (scanf("%d %d", &n, &q) != 2) return 0;
    vector<int> a(n + 1);
    for (int i = 1; i <= n; ++i) scanf("%d", &a[i]);
    vector<int> vals(a.begin() + 1, a.end());
    sort(vals.begin(), vals.end());
    vals.erase(unique(vals.begin(), vals.end()), vals.end());
    int m = (int)vals.size();
    PersistentCountTree t(m, n);
    vector<int> root(n + 1, 0);  // root[0] = node 0, the empty tree
    for (int i = 1; i <= n; ++i) {
        int rank = int(lower_bound(vals.begin(), vals.end(), a[i]) - vals.begin()) + 1;
        root[i] = t.insert(root[i - 1], rank);
    }
    while (q--) {
        int l, r, k;
        scanf("%d %d %d", &l, &r, &k);
        printf("%d\n", vals[t.kth(root[l], root[r], k + 1) - 1]);  // a[l + 1..r] in 1-based terms
    }
    return 0;
}
