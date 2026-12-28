// Problem: COMPANYQUERIES1 - Company Queries I
// Judge: CSES
// URL: https://cses.fi/problemset/task/1687
// Topic: LCA, binary lifting (k-th ancestor)
// Idea: employee 1 is the root and the bosses give the parent edges. Build up[k][v] = the 2^k-th boss of v
// once (O(n log n)); the k-th boss of x is a jump by the binary digits of k (13 = 8 + 4 + 1), O(log n) per
// query. When k > depth[x] the walk leaves the company: print -1 instead of jumping.
// Vertices are 1..n as in the input; the LCA struct is templates/graphs/lca-binary-lifting.cpp unchanged.

#include <iostream>
#include <vector>

using namespace std;

struct LCA {
    int LOG;
    vector<int> depth;
    vector<vector<int>> up;  // up[k][v] = 2^k-th ancestor of v (root if above the root)

    LCA(const vector<vector<int>>& adj, int root) {
        int n = static_cast<int>(adj.size()) - 1;  // vertices 1..n
        LOG = 1;
        while ((1 << LOG) <= n) ++LOG;  // 2^(LOG-1) <= n < 2^LOG: every jump length fits
        depth.assign(n + 1, 0);
        up.assign(LOG, vector<int>(n + 1, root));
        vector<int> order = {root};  // BFS order: every parent before its children
        for (int i = 0; i < static_cast<int>(order.size()); ++i) {
            int u = order[i];
            for (int v : adj[u]) {
                if (v == up[0][u]) continue;  // the parent (the root's parent is itself, never a neighbor)
                up[0][v] = u;
                depth[v] = depth[u] + 1;
                order.push_back(v);
            }
        }
        for (int k = 1; k < LOG; ++k)
            for (int v = 1; v <= n; ++v)
                up[k][v] = up[k - 1][up[k - 1][v]];  // 2^k = 2^(k-1) + 2^(k-1)
    }

    int lift(int u, int steps) const {
        for (int k = 0; k < LOG; ++k) {
            if (steps & (1 << k)) {
                u = up[k][u];
            }
        }
        return u;
    }

    int query(int a, int b) const {
        if (depth[a] < depth[b]) swap(a, b);
        a = lift(a, depth[a] - depth[b]);  // same depth now
        if (a == b) return a;  // b was an ancestor of a
        for (int k = LOG - 1; k >= 0; --k) {
            if (up[k][a] != up[k][b]) {  // still below the LCA: jump both
                a = up[k][a];
                b = up[k][b];
            }
        }
        return up[0][a];  // a and b are children of the LCA
    }

    int dist(int a, int b) const {
        return depth[a] + depth[b] - 2 * depth[query(a, b)];
    }
};

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n, q;
    cin >> n >> q;
    vector<vector<int>> adj(n + 1);
    for (int v = 2; v <= n; ++v) {
        int boss;
        cin >> boss;
        adj[boss].push_back(v);
        adj[v].push_back(boss);
    }
    LCA t(adj, 1);
    while (q--) {
        int x, k;
        cin >> x >> k;
        if (k > t.depth[x]) {
            cout << -1 << '\n';  // x has only depth[x] bosses above it
        } else {
            cout << t.lift(x, k) << '\n';
        }
    }
    return 0;
}
