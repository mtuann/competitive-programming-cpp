// Problem: COMPANYQUERIES2 - Company Queries II
// Judge: CSES
// URL: https://cses.fi/problemset/task/1688
// Topic: LCA, Euler tour + sparse table (variant of the binary-lifting solution)
// Idea: write the vertices in DFS order, repeating a vertex every time the walk comes back to it (2n - 1 entries).
// Between the first visits of a and b the walk passes through lca(a, b) and never above it, so the LCA is the
// shallowest vertex of that window: a range-minimum query by depth, O(1) with a sparse table built in
// O(n log n). Same input and output as companyqueries2.cpp; vertices 1..n, root 1.

#include <iostream>
#include <vector>

using namespace std;

struct EulerLCA {
    vector<int> first, depth, euler;   // euler: vertices in DFS visiting order (2n - 1 entries)
    vector<vector<int>> sp;            // sp[k][i] = the shallowest vertex of euler[i .. i + 2^k - 1]

    int shallower(int a, int b) const { return depth[a] <= depth[b] ? a : b; }

    EulerLCA(const vector<vector<int>>& adj, int root) {
        int n = static_cast<int>(adj.size()) - 1;  // vertices 1..n
        first.assign(n + 1, -1);
        depth.assign(n + 1, 0);
        vector<int> parent(n + 1, 0), next(n + 1, 0);  // next[u] = index of the next neighbor to try
        vector<int> st = {root};  // iterative DFS: a chain of 2 * 10^5 vertices must not recurse
        first[root] = 0;
        euler.push_back(root);
        while (!st.empty()) {
            int u = st.back();
            if (next[u] < static_cast<int>(adj[u].size())) {
                int v = adj[u][next[u]++];
                if (v == parent[u]) continue;
                parent[v] = u;
                depth[v] = depth[u] + 1;
                first[v] = static_cast<int>(euler.size());
                euler.push_back(v);
                st.push_back(v);
            } else {
                st.pop_back();
                if (!st.empty()) euler.push_back(st.back());  // back in the parent
            }
        }
        int m = static_cast<int>(euler.size());
        int LOG = 1;
        while ((1 << LOG) <= m) ++LOG;
        sp.assign(LOG, vector<int>(m));
        sp[0] = euler;
        for (int k = 1; k < LOG; ++k)
            for (int i = 0; i + (1 << k) <= m; ++i)
                sp[k][i] = shallower(sp[k - 1][i], sp[k - 1][i + (1 << (k - 1))]);
    }

    int query(int a, int b) const {  // the shallowest vertex between the first visits of a and b
        int l = first[a], r = first[b];
        if (l > r) swap(l, r);
        int k = 31 - __builtin_clz(static_cast<unsigned>(r - l + 1));  // floor(log2(length))
        return shallower(sp[k][l], sp[k][r - (1 << k) + 1]);
    }

    int dist(int a, int b) const { return depth[a] + depth[b] - 2 * depth[query(a, b)]; }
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
    EulerLCA t(adj, 1);
    while (q--) {
        int a, b;
        cin >> a >> b;
        cout << t.query(a, b) << '\n';
    }
    return 0;
}
