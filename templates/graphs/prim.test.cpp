// Stress test: prim() and prim_dense() vs a brute force over every subset of n - 1 edges (small graphs: negative
// weights, self-loops, parallel edges, ties, disconnected graphs), plus a complete graph on points for prim_dense.
// Vertices are 1..n, as in the template.
// Checks: connected iff the graph is connected; total = the brute-force minimum; parent[1] = 0 and the edges
// parent[v] - v (each with its lightest weight) form a spanning tree of weight total; prim_dense gives the same
// total, or INF when disconnected.
#define main template_demo_main
#include "prim.cpp"
#undef main

#include <array>
#include <cassert>
#include <cstdlib>
#include <numeric>
#include <random>

struct D {
    vector<int> p;
    explicit D(int n) : p(n + 1) { iota(p.begin(), p.end(), 0); }
    int f(int x) { return p[x] == x ? x : p[x] = f(p[x]); }
    bool u(int a, int b) { a = f(a), b = f(b); if (a == b) return false; p[b] = a; return true; }
};

static void check(int n, const vector<array<long long, 3>> &e) {
    int m = e.size();
    long long best = INF;
    for (int mask = 0; mask < (1 << m); ++mask) {
        if (__builtin_popcount(mask) != n - 1) continue;
        D d(n);
        long long s = 0;
        bool ok = true;
        for (int i = 0; i < m && ok; ++i)
            if (mask >> i & 1) ok = d.u(e[i][0], e[i][1]), s += e[i][2];
        if (ok) best = min(best, s);
    }
    vector<vector<Edge>> g(n + 1);
    vector<vector<long long>> w(n + 1, vector<long long>(n + 1, INF));
    for (auto [a, b, c] : e) {
        g[a].push_back({(int)b, c});
        g[b].push_back({(int)a, c});
        if (a != b) w[a][b] = w[b][a] = min(w[a][b], c);
    }
    PrimResult r = prim(g, 1);
    long long dense = prim_dense(n, [&](int u, int v) { return w[u][v]; });
    assert(r.connected == (best != INF));
    assert(dense == best);
    if (best == INF) return;
    assert(r.total == best && r.parent[1] == 0);
    D d(n);
    long long s = 0;
    for (int v = 2; v <= n; ++v) {
        assert(1 <= r.parent[v] && r.parent[v] <= n);
        assert(d.u(v, r.parent[v]));
        s += w[v][r.parent[v]];
    }
    assert(s == best);
}

int main() {
    check(1, {});
    check(1, {{1, 1, 5}});
    check(2, {});
    check(4, {{1, 2, 1}, {3, 4, 1}, {2, 3, 2}, {1, 3, 5}});
    check(4, {{1, 2, 1}, {3, 4, 2}});
    check(3, {{1, 2, -5}, {2, 3, -1}, {1, 3, -7}});
    check(3, {{1, 2, 4}, {1, 2, 1}, {2, 3, 2}, {2, 2, -9}});
    check(4, {{1, 2, 1}, {2, 3, 1}, {3, 4, 2}, {1, 4, 2}});  // square: MST 4 (the shortest-path tree from 1 weighs 4 too here)
    check(4, {{1, 2, 1}, {2, 3, 1}, {3, 4, 1}, {1, 4, 2}});  // square: MST 3, shortest-path tree from 1 weighs 4
    {
        vector<vector<Edge>> g(6);
        for (int v = 1; v < 5; ++v) g[v].push_back({v + 1, 1000000000}), g[v + 1].push_back({v, 1000000000});
        PrimResult r = prim(g, 1);
        assert(r.connected && r.total == 4000000000LL);
    }
    mt19937_64 rng(777);
    for (int it = 0; it < 4000; ++it) {
        int n = rng() % 6 + 1, m = rng() % 10;
        long long range = rng() % 3 == 0 ? 3 : 20;
        vector<array<long long, 3>> e;
        for (int i = 0; i < m; ++i)
            e.push_back({(long long)(rng() % n) + 1, (long long)(rng() % n) + 1, (long long)(rng() % (2 * range + 1)) - range});
        check(n, e);
    }
    // complete graph on points, Manhattan distance, no matrix: prim_dense vs prim on the explicit graph
    for (int it = 0; it < 200; ++it) {
        int n = rng() % 40 + 1;
        vector<long long> x(n + 1), y(n + 1);
        for (int v = 1; v <= n; ++v) x[v] = rng() % 1000, y[v] = rng() % 1000;
        auto dist = [&](int u, int v) { return llabs(x[u] - x[v]) + llabs(y[u] - y[v]); };
        vector<vector<Edge>> g(n + 1);
        for (int u = 1; u <= n; ++u)
            for (int v = 1; v <= n; ++v)
                if (u != v) g[u].push_back({v, dist(u, v)});
        assert(prim_dense(n, dist) == prim(g, 1).total);
    }
    cout << "prim: all tests passed\n";
    return 0;
}
