// Problem: [BJWC2010] Strict Second-Best Minimum Spanning Tree (严格次小生成树)
// Judge: Luogu
// Source URL: https://www.luogu.com.cn/problem/P4180
// Topic: MST, cycle property, binary lifting with the two largest distinct weights on a jump
// Idea: build an MST T with Kruskal. A strictly heavier tree one swap away from T adds a non-tree edge (u, v, w) and
// removes a tree edge on the path u - v that is STRICTLY lighter than w; the best such edge is the largest path weight
// a if a < w, else the largest weight b strictly below a (a == w gives a tree of the same weight, not a strictly
// heavier one). The cheapest such swap over all non-tree edges is the answer (exchange argument on the page).
// Vertices 1..n, read directly; self-loops are skipped; weights 0..1e9, totals up to ~1e14: long long.

#include <algorithm>
#include <climits>
#include <iostream>
#include <numeric>
#include <utility>
#include <vector>

using namespace std;

const long long NONE = LLONG_MIN;
using P = pair<long long, long long>;  // (largest, largest strictly smaller) on a set of edges

P merge2(P x, P y) {
    if (x.first < y.first) swap(x, y);
    if (x.first == y.first) return {x.first, max(x.second, y.second)};
    return {x.first, max(x.second, y.first)};
}

struct Edge {
    int u, v;
    long long w;
};

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n, m;
    cin >> n >> m;
    vector<Edge> e(m);
    for (Edge &x : e) cin >> x.u >> x.v >> x.w;

    vector<int> order(m);
    iota(order.begin(), order.end(), 0);
    sort(order.begin(), order.end(), [&](int a, int b) { return e[a].w < e[b].w; });
    vector<int> dsu(n + 1);
    iota(dsu.begin(), dsu.end(), 0);
    auto find = [&](int x) {
        while (dsu[x] != x) x = dsu[x] = dsu[dsu[x]];
        return x;
    };
    vector<char> in_tree(m, 0);
    vector<vector<pair<int, long long>>> adj(n + 1);
    long long total = 0;
    for (int i : order) {
        int a = find(e[i].u), b = find(e[i].v);
        if (a == b) continue;
        dsu[a] = b;
        in_tree[i] = 1;
        total += e[i].w;
        adj[e[i].u].push_back({e[i].v, e[i].w});
        adj[e[i].v].push_back({e[i].u, e[i].w});
    }

    int LOG = 1;
    while ((1 << LOG) <= n) ++LOG;
    vector<int> depth(n + 1, 0);
    vector<vector<int>> up(LOG, vector<int>(n + 1, 1));
    vector<vector<P>> mx(LOG, vector<P>(n + 1, {NONE, NONE}));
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
            mx[0][y] = {w, NONE};
            bfs.push_back(y);
        }
    }
    for (int k = 1; k < LOG; ++k)
        for (int x : bfs) {
            int mid = up[k - 1][x];
            up[k][x] = up[k - 1][mid];
            mx[k][x] = merge2(mx[k - 1][x], mx[k - 1][mid]);
        }
    auto path_max2 = [&](int a, int b) {
        P r = {NONE, NONE};
        if (depth[a] < depth[b]) swap(a, b);
        for (int k = LOG - 1; k >= 0; --k)
            if (depth[a] - (1 << k) >= depth[b]) r = merge2(r, mx[k][a]), a = up[k][a];
        if (a == b) return r;
        for (int k = LOG - 1; k >= 0; --k)
            if (up[k][a] != up[k][b]) {
                r = merge2(r, merge2(mx[k][a], mx[k][b]));
                a = up[k][a], b = up[k][b];
            }
        return merge2(r, merge2(mx[0][a], mx[0][b]));
    };

    long long best = LLONG_MAX;
    for (int i = 0; i < m; ++i) {
        if (in_tree[i] || e[i].u == e[i].v) continue;
        auto [a, b] = path_max2(e[i].u, e[i].v);
        long long out = (a < e[i].w) ? a : b;  // the heaviest path edge strictly lighter than w
        if (out == NONE) continue;
        best = min(best, total + e[i].w - out);
    }
    cout << best << '\n';  // the statement guarantees a strict second-best tree exists
    return 0;
}
