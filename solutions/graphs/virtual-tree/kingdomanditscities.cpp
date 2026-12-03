// Problem: Kingdom and its Cities
// Judge: Codeforces
// Source URL: https://codeforces.com/problemset/problem/613/D
// Topic: virtual tree, greedy on the virtual tree
// Idea: for each plan, -1 if two important cities are adjacent (an important city whose virtual parent is important
// and one level higher). Otherwise build the virtual tree and go bottom-up, counting the children whose subtree still
// sends an important city upwards ("open"). An important city cuts every open child (one captured city each, on the
// compressed edge); a non-important node with two or more open children is captured itself; with exactly one it
// stays open. The number of captures is the answer.
// Vertices 1..n are used as given; the virtual tree is the template's, unchanged.

#include <algorithm>
#include <iostream>
#include <string>
#include <vector>

using namespace std;

// ---- templates/graphs/virtual-tree.cpp (unchanged) ----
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
// ---- end of template ----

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
    vector<char> key(n + 1, 0), open(n + 1, 0);
    vector<int> cnt(n + 1, 0);  // open children of a node of the virtual tree
    int q;
    cin >> q;
    string out;
    while (q--) {
        int k;
        cin >> k;
        vector<int> keys(k);
        for (int& x : keys) cin >> x, key[x] = 1;
        auto b = vt.build(keys);
        int m = static_cast<int>(b.nodes.size()), ans = 0;
        for (int i = 1; i < m; ++i)  // two important cities joined by a road: nothing can separate them
            if (key[b.nodes[i]] && key[b.par[i]] && vt.depth[b.nodes[i]] == vt.depth[b.par[i]] + 1) ans = -1;
        for (int i = m - 1; i >= 0 && ans >= 0; --i) {  // children before parents
            int v = b.nodes[i];
            if (key[v]) ans += cnt[v], open[v] = 1;  // cut every open child below v
            else if (cnt[v] >= 2) ++ans, open[v] = 0;  // capture v itself
            else open[v] = cnt[v] == 1;
            if (i > 0 && open[v]) ++cnt[b.par[i]];
        }
        out += to_string(ans) + '\n';
        for (int v : b.nodes) key[v] = open[v] = 0, cnt[v] = 0;
    }
    cout << out;
    return 0;
}
