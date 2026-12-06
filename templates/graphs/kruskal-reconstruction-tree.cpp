// Template: Kruskal reconstruction tree (KRT)
// Signal: an undirected weighted graph and queries "smallest possible maximum edge on a path from u to v"
// (bottleneck), "is v reachable from u using only edges of weight <= x", or "how many / which vertices are
// reachable from v with edges <= x", answered online after one build.
// Assumes: vertices 1..n are the leaves; internal nodes are n+1..cnt, created in Kruskal order (stable_sort by
// weight, ties in input order); val[internal] = the weight of the edge that created it, val[leaf] = 0 ("no
// edge"). Node 0 means "none". Any weights; self-loops and parallel edges allowed.
// Exposes: build(n, edges); lca(u, v) (0 if u and v are in different components); bottleneck(u, v) ->
// val[lca] (0 when u == v, -1 when disconnected: the caller decides what that means); climb(v, x) -> the highest
// ancestor of v with val <= x (its leaves are exactly the vertices reachable from v using edges <= x);
// leaves of node w = ord[lo[w] .. lo[w] + leaves[w] - 1].
// Complexity: O(m log m) for the sort, O(m alpha(n)) for the DSU, O(n log n) time and memory for binary lifting;
// each query O(log n).
// Main trap: an internal node is created only when the edge joins two components (else 2n - 1 nodes overflow),
// and val must be read at the LCA, not at a leaf or at the root.
// Demo: CSES 2101 New Roads Queries on its sample, road i built on day i has weight i (prints 2 -1 4).
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/data-structures/kruskal-reconstruction-tree/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/data-structures/parallel-binary-search/newroadsqueries/

#include <algorithm>
#include <array>
#include <iostream>
#include <numeric>
#include <vector>

using namespace std;

struct KruskalReconstructionTree {
    int n = 0, cnt = 0, LOG = 1;
    vector<long long> val;      // val[v] for v in 1..cnt
    vector<int> par, depth;     // par[root] = 0
    vector<int> leaves, lo, ord;  // leaf count, first leaf position, ord[pos] = leaf at position pos (0-based)
    vector<vector<int>> up;     // up[k][v] = 2^k-th ancestor (a root points to itself)

    void build(int n_, vector<array<long long, 3>> edges) {  // edges (u, v, w), u and v in 1..n
        n = n_, cnt = n;
        int total = 2 * n;  // at most n - 1 internal nodes; index 0 unused
        val.assign(total, 0), par.assign(total, 0), depth.assign(total, 0);
        vector<int> dsu(total);
        iota(dsu.begin(), dsu.end(), 0);
        auto find = [&](int x) {
            int r = x;
            while (dsu[r] != r) r = dsu[r];
            while (dsu[x] != r) {
                int nxt = dsu[x];
                dsu[x] = r;
                x = nxt;
            }
            return r;
        };
        stable_sort(edges.begin(), edges.end(), [](const auto& a, const auto& b) { return a[2] < b[2]; });
        for (const auto& e : edges) {
            int a = find((int)e[0]), b = find((int)e[1]);
            if (a == b) continue;  // already connected by lighter edges: no new node
            int w = ++cnt;         // the new node is the root of the merged component
            val[w] = e[2];
            par[a] = par[b] = w;
            dsu[a] = dsu[b] = w;
        }
        // children have smaller ids than their parent: one pass down gives depths, one pass up gives leaf counts
        for (int v = cnt; v >= 1; --v) depth[v] = par[v] ? depth[par[v]] + 1 : 0;
        leaves.assign(cnt + 1, 0);
        for (int v = 1; v <= cnt; ++v) {
            if (v <= n) leaves[v] = 1;
            if (par[v]) leaves[par[v]] += leaves[v];
        }
        // leaf positions: a root starts after the previous roots, children split their parent's interval
        lo.assign(cnt + 1, 0), ord.assign(n, 0);
        vector<int> used(cnt + 1, 0);  // leaves already placed inside each node
        int next = 0;
        for (int v = cnt; v >= 1; --v) {
            if (par[v] == 0) lo[v] = next, next += leaves[v];
            else lo[v] = lo[par[v]] + used[par[v]], used[par[v]] += leaves[v];
            if (v <= n) ord[lo[v]] = v;
        }
        while ((1 << LOG) <= cnt) ++LOG;
        up.assign(LOG, vector<int>(cnt + 1, 0));
        for (int v = 1; v <= cnt; ++v) up[0][v] = par[v] ? par[v] : v;
        for (int k = 1; k < LOG; ++k)
            for (int v = 1; v <= cnt; ++v) up[k][v] = up[k - 1][up[k - 1][v]];
    }

    int lca(int u, int v) const {
        if (depth[u] < depth[v]) swap(u, v);
        for (int k = LOG - 1; k >= 0; --k)
            if (depth[u] - (1 << k) >= depth[v]) u = up[k][u];
        if (u == v) return u;
        for (int k = LOG - 1; k >= 0; --k)
            if (up[k][u] != up[k][v]) u = up[k][u], v = up[k][v];
        return par[u] == par[v] ? par[u] : 0;  // 0: different trees
    }

    long long bottleneck(int u, int v) const {  // min over u-v paths of the max edge weight
        int w = lca(u, v);
        return w == 0 ? -1 : val[w];
    }

    int climb(int v, long long x) const {  // highest ancestor of v whose val is <= x (vals grow upwards)
        for (int k = LOG - 1; k >= 0; --k)
            if (val[up[k][v]] <= x) v = up[k][v];
        return v;
    }
};

int main() {
    // CSES 2101 sample: road i is built on day i, so its weight is i; the answer is the bottleneck.
    int n = 5;
    vector<array<long long, 3>> edges = {{1, 2, 1}, {2, 3, 2}, {1, 3, 3}, {2, 5, 4}};
    KruskalReconstructionTree krt;
    krt.build(n, edges);
    for (auto [a, b] : vector<pair<int, int>>{{1, 3}, {3, 4}, {3, 5}}) cout << krt.bottleneck(a, b) << ' ';  // 2 -1 4
    cout << '\n';
    return 0;
}
