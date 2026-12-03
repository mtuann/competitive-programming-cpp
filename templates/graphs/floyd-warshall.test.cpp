// Stress test: floyd_warshall() vs Bellman-Ford from every source on random directed graphs (n <= 8),
// with negative edges. Without a negative cycle every entry must equal Bellman-Ford's distance; and some
// dist[i][i] < 0 must hold exactly when the graph has a negative cycle (a vertex with a negative closed walk).
#define main template_demo_main
#include "floyd-warshall.cpp"
#undef main

#include <cassert>
#include <random>
#include <tuple>

using E = tuple<int, int, long long>;

// Bellman-Ford from s with n - 1 rounds; returns false when an edge still relaxes (negative cycle reachable).
static bool bf(int n, const vector<E> &e, int s, vector<long long> &d) {
    d.assign(n + 1, INF);
    d[s] = 0;
    for (int r = 1; r < n; ++r)
        for (auto [a, b, w] : e)
            if (d[a] != INF && d[a] + w < d[b]) d[b] = d[a] + w;
    for (auto [a, b, w] : e)
        if (d[a] != INF && d[a] + w < d[b]) return false;
    return true;
}

// Does a negative closed walk of at most n edges start at i? Some i has one iff the graph has a negative cycle.
static bool onNegativeCycle(int n, const vector<E> &e, int i) {
    vector<long long> d(n + 1, INF), nd;
    d[i] = 0;
    long long bestBack = INF;
    for (int r = 1; r <= n; ++r) {
        nd = d;
        for (auto [a, b, w] : e)
            if (d[a] != INF && d[a] + w < nd[b]) nd[b] = d[a] + w;
        d = nd;
        bestBack = min(bestBack, d[i]);
    }
    return bestBack < 0;
}

static void check(int n, const vector<E> &e) {
    vector<vector<long long>> dist(n + 1, vector<long long>(n + 1, INF));
    for (int v = 1; v <= n; ++v) dist[v][v] = 0;
    for (auto [a, b, w] : e) dist[a][b] = min(dist[a][b], w);
    floyd_warshall(dist);
    bool anyNeg = false, diagNeg = false;
    for (int i = 1; i <= n; ++i) {
        bool neg = onNegativeCycle(n, e, i);
        anyNeg = anyNeg || neg;
        diagNeg = diagNeg || dist[i][i] < 0;
    }
    assert(anyNeg == diagNeg);
    if (anyNeg) return;
    for (int s = 1; s <= n; ++s) {
        vector<long long> d;
        assert(bf(n, e, s, d));
        for (int v = 1; v <= n; ++v) assert(dist[s][v] == d[v]);
    }
}

int main() {
    check(1, {});
    check(1, {{1, 1, -3}});                                  // negative self-loop
    check(3, {{1, 2, 4}, {1, 2, 1}, {2, 3, 2}});            // parallel edges: the lightest counts
    check(3, {{1, 2, 5}, {2, 1, -5}, {2, 3, -1}});          // zero cycle with a negative edge
    check(4, {{2, 3, -1}, {3, 2, -1}, {1, 4, 3}});          // negative cycle apart from 1 and 4
    check(4, {{1, 2, 1000000000}, {2, 3, 1000000000}, {3, 4, 1000000000}});
    mt19937_64 rng(20261202);
    for (int t = 0; t < 3000; ++t) {
        int n = 1 + rng() % 8;
        int m = rng() % 20;
        long long maxw = t % 2 ? 10 : 1000000000;
        vector<E> e;
        for (int i = 0; i < m; ++i) {
            long long w = (long long)(rng() % (maxw + 1)) - (t % 3 == 0 ? maxw / 3 : 0);
            e.emplace_back(1 + rng() % n, 1 + rng() % n, w);
        }
        check(n, e);
    }
    return 0;
}
