// Template: LCA by binary lifting, iterative (no recursion)
// Signal: one static tree, many queries about ancestors, lowest common ancestors or distances.
// Assumes: vertices 1..n (index 0 unused), adj has size n + 1 and is an undirected adjacency list of a tree
//          (connected, n - 1 edges), read directly from a 1-based input; the root is given.
//          The root is its own parent: up[k][root] = root for every k, so a jump past the root stops at the root.
// Exposes: LCA t(adj, root); t.depth[v]; t.up[k][v] = the 2^k-th ancestor of v;
//          t.lift(v, k) = the k-th ancestor of v for 0 <= k <= n (the root if k > depth[v]); t.query(a, b) = lca(a, b);
//          t.dist(a, b) = number of edges on the path a - b.
// Complexity: O(n log n) time and memory to build (LOG = floor(log2 n) + 1 rows of n + 1 ints), O(log n) per query.
// Main trap: jumping both vertices before their depths are equal, or jumping when up[k][a] == up[k][b]
//            (that ancestor is common, but maybe above the lowest one).
// Demo input: n, then n - 1 edges "a b" (vertices 1..n), the root, q, then q queries "a b".
// Demo output: one line per query: lca(a, b) and dist(a, b).
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/graphs/lca/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/graphs/lca/companyqueries2/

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
    int n;
    cin >> n;
    vector<vector<int>> adj(n + 1);
    for (int i = 0; i < n - 1; ++i) {
        int a, b;
        cin >> a >> b;
        adj[a].push_back(b);
        adj[b].push_back(a);
    }
    int root, q;
    cin >> root >> q;
    LCA t(adj, root);
    while (q--) {
        int a, b;
        cin >> a >> b;
        cout << t.query(a, b) << ' ' << t.dist(a, b) << '\n';
    }
    return 0;
}
