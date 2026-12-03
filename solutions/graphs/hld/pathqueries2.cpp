// Problem: Path Queries II
// Judge: CSES
// Source URL: https://cses.fi/problemset/task/2134
// Topic: heavy-light decomposition, segment tree, path maximum with point updates
// Idea: lay every heavy chain out as one interval of positions; a query climbs O(log n) chains and asks a segment
// tree for the maximum on each interval, an update changes one position. Vertices 1..n, read directly.
// Complexity: O(n) build, O(log n) per update, O(log^2 n) per query; n, q <= 2 * 10^5, time limit 1 s.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/graphs/hld/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/graphs/hld/pathqueries2/

#include <algorithm>
#include <iostream>
#include <limits>
#include <string>
#include <vector>

using namespace std;

// ---- templates/graphs/hld-path-max.cpp (unchanged) ----
struct HLD {
    static constexpr long long NEG = numeric_limits<long long>::min();
    int n, N;
    vector<int> parent, depth, sz, heavy, head, pos;
    vector<long long> t;  // bottom-up segment tree over positions 0..n (position 0 unused)

    HLD(const vector<vector<int>>& adj, const vector<long long>& val, int root = 1)
        : n(static_cast<int>(adj.size()) - 1), N(n + 1), parent(n + 1, 0), depth(n + 1, 0), sz(n + 1, 1),
          heavy(n + 1, 0), head(n + 1, 0), pos(n + 1, 0), t(2 * N, NEG) {
        vector<int> order = {root};  // BFS order: parents before children
        for (int i = 0; i < static_cast<int>(order.size()); ++i) {
            int u = order[i];
            for (int v : adj[u])
                if (v != parent[u]) {
                    parent[v] = u;
                    depth[v] = depth[u] + 1;
                    order.push_back(v);
                }
        }
        for (int i = n - 1; i > 0; --i) {  // children before parents: sizes and the heavy child
            int v = order[i], u = parent[v];
            sz[u] += sz[v];
            if (heavy[u] == 0 || sz[v] > sz[heavy[u]]) heavy[u] = v;
        }
        int timer = 0;
        vector<int> heads = {root};  // lay out one chain at a time, heavy child right after its parent
        while (!heads.empty()) {
            int h = heads.back();
            heads.pop_back();
            for (int u = h; u != 0; u = heavy[u]) {
                head[u] = h;
                pos[u] = ++timer;
                for (int v : adj[u])
                    if (v != parent[u] && v != heavy[u]) heads.push_back(v);
            }
        }
        for (int v = 1; v <= n; ++v) t[N + pos[v]] = val[v];
        for (int i = N - 1; i > 0; --i) t[i] = max(t[2 * i], t[2 * i + 1]);
    }

    void set(int v, long long x) {
        int i = N + pos[v];
        for (t[i] = x, i >>= 1; i > 0; i >>= 1) t[i] = max(t[2 * i], t[2 * i + 1]);
    }

    long long range(int l, int r) const {  // max over positions [l, r]
        long long res = NEG;
        for (l += N, r += N + 1; l < r; l >>= 1, r >>= 1) {
            if (l & 1) res = max(res, t[l++]);
            if (r & 1) res = max(res, t[--r]);
        }
        return res;
    }

    long long query(int u, int v) const {
        long long res = NEG;
        while (head[u] != head[v]) {
            if (depth[head[u]] < depth[head[v]]) swap(u, v);  // u: the end whose chain head is deeper
            res = max(res, range(pos[head[u]], pos[u]));
            u = parent[head[u]];
        }
        if (depth[u] > depth[v]) swap(u, v);  // same chain: u is the upper end (the LCA)
        return max(res, range(pos[u], pos[v]));
    }
};
// ---- end of template ----

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    int n, q;
    cin >> n >> q;
    vector<long long> val(n + 1);
    for (int v = 1; v <= n; ++v) cin >> val[v];
    vector<vector<int>> adj(n + 1);
    for (int i = 0; i < n - 1; ++i) {
        int a, b;
        cin >> a >> b;
        adj[a].push_back(b);
        adj[b].push_back(a);
    }
    HLD h(adj, val, 1);
    string out;
    while (q--) {
        int type, a, b;
        cin >> type >> a >> b;
        if (type == 1) h.set(a, b);
        else out += to_string(h.query(a, b)) + ' ';
    }
    if (!out.empty()) out.back() = '\n';
    cout << out;
    return 0;
}
