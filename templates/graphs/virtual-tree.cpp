// Template: virtual tree (auxiliary tree) of a set of key vertices, iterative (no recursion)
// Signal: one static tree, many queries, each query names a few key vertices (sum of k bounded), and the
//         answer only depends on the key vertices and the paths between them: build the tree of the key
//         vertices and the LCAs where their paths meet, then run a small DP on it.
// Assumes: vertices 1..n (index 0 unused), adj has size n + 1 and is an undirected adjacency list of a tree;
//          the tree is rooted at `root` (default 1). tin is the preorder number 1..n and tout[v] the largest tin in
//          the subtree of v, so u is an ancestor of v (or v itself) iff tin[u] <= tin[v] <= tout[u].
// Exposes: VirtualTree vt(adj, root); vt.lca(u, v); vt.is_anc(u, v); vt.depth[v];
//          auto b = vt.build(keys): b.nodes = the key vertices plus the LCAs, sorted by tin, no duplicates
//          (b.nodes[0] is the top, the LCA of all keys); b.par[i] = the virtual parent of b.nodes[i] (a vertex id,
//          0 for b.nodes[0]). Children come after their parent, so a DP can walk i = m - 1 .. 0.
// Complexity: O(n log n) preprocessing; build O(k log n) for k keys (sort + LCAs); at most 2k - 1 nodes.
// Main trap: adding LCAs of all pairs, or of unsorted neighbours, and forgetting the final sort + unique.
// Demo input: n, n - 1 edges, then k and the k key vertices; prints every node with its virtual parent.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/graphs/virtual-tree/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/graphs/virtual-tree/kingdomanditscities/

#include <algorithm>
#include <iostream>
#include <vector>

using namespace std;

struct VirtualTree {
    int n, LOG;
    vector<int> tin, tout, depth;
    vector<vector<int>> up;  // up[j][v]: the 2^j-th ancestor of v (the root for anything above it)

    VirtualTree(const vector<vector<int>>& adj, int root = 1)
        : n(static_cast<int>(adj.size()) - 1), LOG(1), tin(n + 1, 0), tout(n + 1, 0), depth(n + 1, 0) {
        while ((1 << LOG) < n) ++LOG;
        up.assign(LOG, vector<int>(n + 1, root));
        vector<int> it(n + 1, 0), st = {root};  // iterative DFS: it[u] = next neighbour of u to look at
        int timer = 0;
        tin[root] = ++timer;
        while (!st.empty()) {
            int u = st.back();
            if (it[u] < static_cast<int>(adj[u].size())) {
                int v = adj[u][it[u]++];
                if (v == up[0][u]) continue;
                up[0][v] = u;
                depth[v] = depth[u] + 1;
                tin[v] = ++timer;
                st.push_back(v);
            } else {
                tout[u] = timer;
                st.pop_back();
            }
        }
        for (int j = 1; j < LOG; ++j)
            for (int v = 1; v <= n; ++v) up[j][v] = up[j - 1][up[j - 1][v]];
    }

    bool is_anc(int u, int v) const { return tin[u] <= tin[v] && tin[v] <= tout[u]; }

    int lca(int u, int v) const {
        if (is_anc(u, v)) return u;
        if (is_anc(v, u)) return v;
        for (int j = LOG - 1; j >= 0; --j)
            if (!is_anc(up[j][u], v)) u = up[j][u];
        return up[0][u];
    }

    struct Built {
        vector<int> nodes, par;
    };

    Built build(vector<int> v) const {
        auto by_tin = [&](int a, int b) { return tin[a] < tin[b]; };
        sort(v.begin(), v.end(), by_tin);
        int k = static_cast<int>(v.size());
        for (int i = 0; i + 1 < k; ++i) v.push_back(lca(v[i], v[i + 1]));  // LCAs of neighbours in tin order
        sort(v.begin(), v.end(), by_tin);
        v.erase(unique(v.begin(), v.end()), v.end());
        Built b{v, vector<int>(v.size(), 0)};
        vector<int> st;  // the path from the top to the last node: each is an ancestor of the next
        for (int i = 0; i < static_cast<int>(v.size()); ++i) {
            while (!st.empty() && !is_anc(st.back(), v[i])) st.pop_back();
            if (!st.empty()) b.par[i] = st.back();
            st.push_back(v[i]);
        }
        return b;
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
    VirtualTree vt(adj, 1);
    int k;
    cin >> k;
    vector<int> keys(k);
    for (int& x : keys) cin >> x;
    auto b = vt.build(keys);
    for (int i = 0; i < static_cast<int>(b.nodes.size()); ++i) cout << b.nodes[i] << ' ' << b.par[i] << '\n';
    return 0;
}
