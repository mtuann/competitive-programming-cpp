// Problem: New Roads Queries
// Judge: CSES
// Source URL: https://cses.fi/problemset/task/2101
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/data-structures/parallel-binary-search/newroadsqueries/
// Topic: https://mtuann.github.io/competitive-programming-cpp/topics/data-structures/kruskal-reconstruction-tree/
// Idea: Kruskal reconstruction tree, answered online. Road t gets weight t, so the roads already come sorted by
// weight. A road that joins two components creates a new node with value t whose children are the two roots.
// The first day after which a and b are connected is the bottleneck of (a, b): the value of their LCA
// (0 when a = b, -1 when they are in different trees).
// Convention: cities 1..n are the leaves, internal nodes n+1..cnt (at most 2n - 1 nodes), node 0 = none.
// Complexity: O((n + m) alpha(n) + n log n) to build, O(log n) per query; O(n log n) memory (the lifting table).
// Kit: the gen and brute of newroadsqueries (included by newroadsqueries-krt.gen.cpp / .brute.cpp).

#include <iostream>
#include <numeric>
#include <string>
#include <vector>

using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int n, m, q;
    cin >> n >> m >> q;
    int total = 2 * n;  // leaves 1..n, internal nodes n+1..2n-1, index 0 unused
    vector<int> dsu(total), par(total, 0), val(total, 0);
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
    int cnt = n;
    for (int t = 1; t <= m; ++t) {  // roads in day order = increasing weight
        int a, b;
        cin >> a >> b;
        a = find(a), b = find(b);
        if (a == b) continue;  // a and b were already connected: no new node
        int w = ++cnt;
        val[w] = t;
        par[a] = par[b] = w;
        dsu[a] = dsu[b] = w;
    }

    // a child always has a smaller id than its parent: depths in one pass from the top
    vector<int> depth(cnt + 1, 0);
    for (int v = cnt; v >= 1; --v) depth[v] = par[v] ? depth[par[v]] + 1 : 0;
    int LOG = 1;
    while ((1 << LOG) <= cnt) ++LOG;
    vector<vector<int>> up(LOG, vector<int>(cnt + 1));
    for (int v = 1; v <= cnt; ++v) up[0][v] = par[v] ? par[v] : v;  // a root points to itself
    for (int k = 1; k < LOG; ++k)
        for (int v = 1; v <= cnt; ++v) up[k][v] = up[k - 1][up[k - 1][v]];

    auto lca = [&](int u, int v) {
        if (depth[u] < depth[v]) swap(u, v);
        for (int k = LOG - 1; k >= 0; --k)
            if (depth[u] - (1 << k) >= depth[v]) u = up[k][u];
        if (u == v) return u;
        for (int k = LOG - 1; k >= 0; --k)
            if (up[k][u] != up[k][v]) u = up[k][u], v = up[k][v];
        return par[u] == par[v] ? par[u] : 0;  // 0: different trees
    };

    string out;
    for (int j = 0; j < q; ++j) {
        int a, b;
        cin >> a >> b;
        int w = lca(a, b);  // a leaf (a = b) has val 0
        out += to_string(w == 0 ? -1 : val[w]) + '\n';
    }
    cout << out;
    return 0;
}
