// Template: k-th smallest in a range with a persistent segment tree over values (one version per prefix)
// Signal: "k-th smallest of a[l..r]", "median of a subarray", "how many values of a[l..r] are <= x", online, no updates.
// Assumes: 1-based a[1..n]; values compressed to ranks 1..m (sorted distinct values: vals[rank - 1]); the tree is over
//          ranks [1, m]; version i (root[i]) counts the ranks of a[1..i], root[0] = node 0 = the empty tree (count 0,
//          children 0, so it is its own child); 1 <= l <= r <= n and 1 <= k <= r - l + 1.
// Exposes: PersistentCountTree(m, n), insert(root, rank) -> new root, kth(root[l - 1], root[r], k) -> rank of the
//          k-th smallest of a[l..r], count_le(root[l - 1], root[r], x) -> how many of a[l..r] have rank <= x.
// Complexity: O(log m) time and at most ceil(log2 m) + 1 new nodes per insert (n log m nodes in total, 12 bytes
//          each); O(log m) per query.
// Main trap: subtracting the counts of root[l] instead of root[l - 1] drops a[l] from the range.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/data-structures/persistent-data-structures/

#include <algorithm>
#include <iostream>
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

    int count_le(int u, int v, int x) const { return count_le(u, v, 1, m, x); }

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

    int count_le(int u, int v, int tl, int tr, int x) const {
        if (x < tl) return 0;
        if (tr <= x) return cnt[v] - cnt[u];
        int tm = (tl + tr) / 2;
        return count_le(lc[u], lc[v], tl, tm, x) + count_le(rc[u], rc[v], tm + 1, tr, x);
    }
};

int main() {
    vector<int> a = {0, 5, 1, 4, 1, 3};  // a[1..5]
    int n = 5;
    vector<int> vals(a.begin() + 1, a.end());
    sort(vals.begin(), vals.end());
    vals.erase(unique(vals.begin(), vals.end()), vals.end());  // 1 3 4 5
    int m = (int)vals.size();
    PersistentCountTree t(m, n);
    vector<int> root(n + 1, 0);
    for (int i = 1; i <= n; ++i) {
        int rank = int(lower_bound(vals.begin(), vals.end(), a[i]) - vals.begin()) + 1;
        root[i] = t.insert(root[i - 1], rank);
    }
    cout << vals[t.kth(root[1], root[5], 2) - 1] << ' ';      // a[2..5] = 1 4 1 3: 2nd smallest = 1
    cout << vals[t.kth(root[0], root[3], 3) - 1] << ' ';      // a[1..3] = 5 1 4: 3rd smallest = 5
    cout << t.count_le(root[1], root[4], 2) << '\n';           // a[2..4] = 1 4 1: ranks <= 2 (values <= 3): 2
    return 0;
}
