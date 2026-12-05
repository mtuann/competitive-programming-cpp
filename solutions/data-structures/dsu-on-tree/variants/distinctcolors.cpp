// Problem: Distinct Colors
// Judge: CSES
// Source URL: https://cses.fi/problemset/task/1139/
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/data-structures/dsu-on-tree/distinctcolors/
// Idea: the sack (DSU on tree, keep the heavy child), templates/data-structures/dsu-on-tree-sack.cpp unchanged.
// Colors are compressed to 0..k-1 and counted in one global array cnt; a vertex keeps the counts of its heavy
// child's subtree, adds itself and its light subtrees again, reads the number of nonzero counts, and empties the
// sack when it is a light child. Every vertex is added O(log n) times (once per light edge above it).
// Vertices 1..n are read directly. O(n log n) time, O(n) memory, no recursion.

#include <algorithm>
#include <iostream>
#include <vector>

using namespace std;

vector<int> sack_distinct(const vector<vector<int>>& adj, vector<int> color, int root) {
    int n = (int)adj.size() - 1;
    vector<int> vals(color.begin() + 1, color.end());  // compress colors to 0..k-1
    sort(vals.begin(), vals.end());
    vals.erase(unique(vals.begin(), vals.end()), vals.end());
    for (int v = 1; v <= n; ++v) color[v] = int(lower_bound(vals.begin(), vals.end(), color[v]) - vals.begin());

    vector<int> parent(n + 1, 0), order = {root}, sz(n + 1, 1), heavy(n + 1, 0);
    for (int i = 0; i < (int)order.size(); ++i)
        for (int v : adj[order[i]])
            if (v != parent[order[i]]) parent[v] = order[i], order.push_back(v);
    for (int i = n - 1; i > 0; --i) sz[parent[order[i]]] += sz[order[i]];
    for (int i = n - 1; i > 0; --i) {
        int v = order[i], p = parent[v];
        if (heavy[p] == 0 || sz[v] > sz[heavy[p]]) heavy[p] = v;
    }
    // preorder with the heavy child FIRST: subtree of u = ver[tin[u] .. tin[u] + sz[u] - 1];
    // read backwards it is a postorder with the heavy child LAST
    vector<int> ver, tin(n + 1), st = {root};
    while (!st.empty()) {
        int u = st.back();
        st.pop_back();
        tin[u] = (int)ver.size();
        ver.push_back(u);
        for (int v : adj[u])
            if (v != parent[u] && v != heavy[u]) st.push_back(v);
        if (heavy[u]) st.push_back(heavy[u]);  // pushed last, popped first
    }

    vector<int> cnt(vals.size(), 0), ans(n + 1, 0);
    int distinct = 0;
    auto add = [&](int v) { if (cnt[color[v]]++ == 0) ++distinct; };
    auto remove = [&](int v) { if (--cnt[color[v]] == 0) --distinct; };
    for (int i = n - 1; i >= 0; --i) {
        int u = ver[i];  // the sack holds exactly the subtree of heavy[u]
        add(u);
        for (int v : adj[u])
            if (v != parent[u] && v != heavy[u])
                for (int j = tin[v]; j < tin[v] + sz[v]; ++j) add(ver[j]);  // a light subtree, again
        ans[u] = distinct;                                                   // the sack holds the subtree of u
        if (u != root && heavy[parent[u]] != u)                              // u is a light child: empty the sack
            for (int j = tin[u]; j < tin[u] + sz[u]; ++j) remove(ver[j]);
    }
    return ans;
}

int main() {
    int n;
    if (!(cin >> n)) return 0;
    vector<int> color(n + 1);
    for (int v = 1; v <= n; ++v) cin >> color[v];
    vector<vector<int>> adj(n + 1);
    for (int i = 0; i < n - 1; ++i) {
        int a, b;
        cin >> a >> b;
        adj[a].push_back(b);
        adj[b].push_back(a);
    }
    vector<int> ans = sack_distinct(adj, color, 1);
    for (int v = 1; v <= n; ++v) cout << ans[v] << (v == n ? '\n' : ' ');
    return 0;
}
