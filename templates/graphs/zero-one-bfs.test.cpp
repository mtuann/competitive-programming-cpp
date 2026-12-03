// Stress test: zero_one_bfs() vs Bellman-Ford relaxation on random directed graphs with weights 0 and 1
// (zero cycles, parallel edges, self-loops, unreachable vertices). Vertices are 1..n, as in the template.
// Checks dist (INF = unreachable) and that parent[v] closes a tight edge into v.
#define main template_demo_main
#include "zero-one-bfs.cpp"
#undef main

#include <cassert>
#include <random>
#include <tuple>

static void check(int n, const vector<tuple<int, int, int>> &e, int s) {
    vector<vector<Edge>> g(n + 1);
    for (auto [a, b, w] : e) g[a].push_back({b, w});
    ZeroOneBFSResult r = zero_one_bfs(g, s);
    vector<int> d(n + 1, INF);
    d[s] = 0;
    for (int round = 1; round < n; ++round)
        for (auto [a, b, w] : e)
            if (d[a] != INF && d[a] + w < d[b]) d[b] = d[a] + w;
    for (int v = 1; v <= n; ++v) {
        assert(r.dist[v] == d[v]);
        if (v == s || d[v] == INF) {
            assert(r.parent[v] == 0);
            continue;
        }
        bool ok = false;
        for (auto [a, b, w] : e)
            if (a == r.parent[v] && b == v && r.dist[a] + w == r.dist[v]) ok = true;
        assert(ok);
    }
}

int main() {
    check(1, {}, 1);
    check(3, {{1, 2, 1}, {2, 3, 1}, {1, 3, 1}}, 1);             // plain BFS
    check(4, {{1, 2, 1}, {1, 3, 0}, {3, 2, 0}, {2, 4, 1}}, 1);  // a 0-edge found later improves a vertex already queued
    check(3, {{1, 2, 0}, {2, 1, 0}, {2, 3, 0}}, 1);             // zero cycle
    check(3, {{2, 3, 0}}, 1);                                   // unreachable
    // a weight 2 breaks the invariant (vertex 2 is expanded twice), but this re-pushing version still ends right: dist[3] = 3
    check(4, {{1, 2, 2}, {2, 3, 2}, {1, 4, 1}, {3, 4, 0}, {4, 2, 0}}, 1);
    mt19937_64 rng(20261202);
    for (int t = 0; t < 4000; ++t) {
        int n = 1 + rng() % 9;
        int m = rng() % 22;
        vector<tuple<int, int, int>> e;
        for (int i = 0; i < m; ++i) e.emplace_back(1 + rng() % n, 1 + rng() % n, (int)(rng() % 2));
        check(n, e, 1 + rng() % n);
    }
    return 0;
}
