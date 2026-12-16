// Problem: P1967 - [NOIP 2013] Truck Transport (货车运输)
// Judge: Luogu
// Source URL: https://www.luogu.com.cn/problem/P1967
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/data-structures/kruskal-reconstruction-tree/trucktransport/
// Topic: https://mtuann.github.io/competitive-programming-cpp/topics/data-structures/kruskal-reconstruction-tree/
// Input: n cities (n < 10^4), m roads x y z with weight limit 0 <= z <= 10^5 (parallel roads allowed,
// no loops), then q trucks x y (x != y). Output: for each truck the largest load it can carry from x to y,
// or -1 if y cannot be reached.
// Idea: maximin Kruskal reconstruction tree. Sort the roads by DECREASING limit; a road that joins two
// components creates a node whose value is its limit. Values now decrease towards the root, and the largest
// possible minimum limit on an x-y path is val[lca(x, y)]. lca = 0 (different trees) prints -1; a limit
// can be 0, so test the LCA, never the value.
// Convention: cities 1..n are the leaves, internal nodes n+1..cnt (at most 2n - 1 nodes), node 0 = none.
// Complexity: O(m log m) for the sort, O(m alpha(n)) for the DSU, O(n log n) for binary lifting,
// O(log n) per truck.

#include <algorithm>
#include <array>
#include <iostream>
#include <numeric>
#include <string>
#include <vector>

using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int n, m;
    cin >> n >> m;
    vector<array<int, 3>> roads(m);  // (z, x, y)
    for (auto& r : roads) cin >> r[1] >> r[2] >> r[0];
    sort(roads.begin(), roads.end(), [](const auto& a, const auto& b) { return a[0] > b[0]; });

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
    for (auto [z, x, y] : roads) {  // heaviest limit first
        int a = find(x), b = find(y);
        if (a == b) continue;  // already connected by roads with larger limits
        int k = ++cnt;
        val[k] = z;
        par[a] = par[b] = k;
        dsu[a] = dsu[b] = k;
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

    int q;
    cin >> q;
    string out;
    while (q--) {
        int x, y;
        cin >> x >> y;
        int k = lca(x, y);
        out += to_string(k == 0 ? -1 : val[k]) + '\n';
    }
    cout << out;
    return 0;
}
