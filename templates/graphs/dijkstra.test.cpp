// Stress test: dijkstra() vs Bellman-Ford relaxation on random directed graphs with weights >= 0
// (zero weights, parallel edges, self-loops, unreachable vertices). Vertices are 1..n, as in the template.
// Checks: dist equals the brute force (INF = unreachable); parent[v] is the tail of an edge into v with
// dist[parent[v]] + w = dist[v]; parent = 0 for the source and for unreachable vertices.
#define main template_demo_main
#include "dijkstra.cpp"
#undef main

#include <cassert>
#include <random>
#include <tuple>

static void check(int n, const vector<tuple<int, int, long long>> &e, int s) {
    vector<vector<Edge>> g(n + 1);
    for (auto [a, b, w] : e) g[a].push_back({b, w});
    DijkstraResult r = dijkstra(g, s);
    assert((int)r.dist.size() == n + 1 && (int)r.parent.size() == n + 1);
    vector<long long> d(n + 1, INF);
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
    check(1, {}, 1);                                              // one vertex
    check(3, {{1, 2, 5}}, 1);                                     // vertex 3 unreachable
    check(3, {{2, 3, 1}, {1, 3, 7}, {1, 2, 1}}, 1);               // a later, longer-looking path is shorter
    check(4, {{1, 2, 0}, {2, 3, 0}, {3, 1, 0}, {3, 4, 2}}, 1);    // zero-weight cycle
    check(3, {{1, 2, 9}, {1, 2, 2}, {2, 2, 1}, {2, 3, 4}}, 1);    // parallel edges and a self-loop
    check(5, {{1, 2, 1000000000}, {2, 3, 1000000000}, {3, 4, 1000000000}, {4, 5, 1000000000}}, 1);  // 4e9 > int
    check(5, {{5, 4, 1}, {4, 3, 1}, {3, 2, 1}, {2, 1, 1}}, 5);    // source n
    mt19937_64 rng(20261202);
    for (int t = 0; t < 3000; ++t) {
        int n = 1 + rng() % 8;
        int m = rng() % 20;
        int maxw = t % 3 == 0 ? 1 : (t % 3 == 1 ? 10 : 1000000000);
        vector<tuple<int, int, long long>> e;
        for (int i = 0; i < m; ++i) e.emplace_back(1 + rng() % n, 1 + rng() % n, (long long)(rng() % (maxw + 1)));
        check(n, e, 1 + rng() % n);
    }
    return 0;
}
