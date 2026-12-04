// Problem: MST + 1 (ABC 235 E)
// Judge: AtCoder
// Source URL: https://atcoder.jp/contests/abc235/tasks/abc235_e
// Topic: MST, cycle property, maximum edge on a tree path by binary lifting
// Idea: all weights are distinct, so the MST T of G is unique. A query edge (u, v, w) enters the MST of G + e iff it
// is not the heaviest edge of the cycle it closes with T: iff u != v and w < (largest edge on the T-path u - v).
// (If w is larger, e is the strict maximum of that cycle: no MST contains it. If smaller, swapping out the path
// maximum gives a lighter tree, so the unique MST of G + e uses e.) The queries do not change G.
// Vertices 1..n read directly; the tree is rooted at 1; O((M + Q) log N).

#include <algorithm>
#include <iostream>
#include <numeric>
#include <vector>

using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n, m, q;
    cin >> n >> m >> q;
    vector<int> a(m), b(m), order(m);
    vector<long long> c(m);
    for (int i = 0; i < m; ++i) cin >> a[i] >> b[i] >> c[i];
    iota(order.begin(), order.end(), 0);
    sort(order.begin(), order.end(), [&](int x, int y) { return c[x] < c[y]; });
    vector<int> dsu(n + 1);
    iota(dsu.begin(), dsu.end(), 0);
    auto find = [&](int x) {
        while (dsu[x] != x) x = dsu[x] = dsu[dsu[x]];
        return x;
    };
    vector<vector<pair<int, long long>>> adj(n + 1);
    for (int i : order) {
        int x = find(a[i]), y = find(b[i]);
        if (x == y) continue;
        dsu[x] = y;
        adj[a[i]].push_back({b[i], c[i]});
        adj[b[i]].push_back({a[i], c[i]});
    }

    int LOG = 1;
    while ((1 << LOG) <= n) ++LOG;
    vector<int> depth(n + 1, 0);
    vector<vector<int>> up(LOG, vector<int>(n + 1, 1));
    vector<vector<long long>> mx(LOG, vector<long long>(n + 1, 0));  // weights are >= 1, so 0 means "no edge"
    vector<int> bfs = {1};
    vector<char> seen(n + 1, 0);
    seen[1] = 1;
    for (size_t h = 0; h < bfs.size(); ++h) {
        int x = bfs[h];
        for (auto [y, w] : adj[x]) {
            if (seen[y]) continue;
            seen[y] = 1;
            up[0][y] = x;
            depth[y] = depth[x] + 1;
            mx[0][y] = w;
            bfs.push_back(y);
        }
    }
    for (int k = 1; k < LOG; ++k)
        for (int x : bfs) {
            up[k][x] = up[k - 1][up[k - 1][x]];
            mx[k][x] = max(mx[k - 1][x], mx[k - 1][up[k - 1][x]]);
        }
    auto path_max = [&](int u, int v) {
        long long r = 0;
        if (depth[u] < depth[v]) swap(u, v);
        for (int k = LOG - 1; k >= 0; --k)
            if (depth[u] - (1 << k) >= depth[v]) r = max(r, mx[k][u]), u = up[k][u];
        if (u == v) return r;
        for (int k = LOG - 1; k >= 0; --k)
            if (up[k][u] != up[k][v]) {
                r = max({r, mx[k][u], mx[k][v]});
                u = up[k][u], v = up[k][v];
            }
        return max({r, mx[0][u], mx[0][v]});
    };

    string out;
    while (q--) {
        int u, v;
        long long w;
        cin >> u >> v >> w;
        out += (u != v && w < path_max(u, v)) ? "Yes\n" : "No\n";
    }
    cout << out;
    return 0;
}
