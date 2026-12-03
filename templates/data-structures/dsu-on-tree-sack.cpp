// Template: DSU on tree, "sack" form (keep the heavy child's counts), O(n log n), no recursion
// Signal: one answer per subtree from a statistic with cheap add/remove of one vertex (a count per color, the
//         number of distinct colors, the most frequent color), and n up to 10^6 where the merge version is too slow.
// Assumes: vertices 1..n, adj of size n + 1 (index 0 unused), a tree rooted at `root`; color[1..n] any ints
//          (compressed inside to 0..k-1).
// Exposes: sack_distinct(adj, color, root) returns ans[1..n] = number of distinct colors in the subtree of v.
// How: one global cnt[] (the sack). Vertices are visited in a postorder where the heavy child (largest subtree)
//      comes last among the children; when u is reached, the sack holds exactly the heavy child's subtree. Add u
//      and every light child's subtree (a range of the Euler order), answer u, and empty the sack if u is itself a
//      light child. A vertex is re-added once per light edge above it, and there are at most log2(n) of those.
// Complexity: O(n log n) time, O(n) memory.
// Main trap: keeping a light child's counts (the sack then holds two subtrees), or choosing the heavy child by
//            anything other than subtree size.
// Demo input: n, color[1..n], then n - 1 edges (rooted at 1).   Demo output: ans[1..n].
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/data-structures/dsu-on-tree/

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
