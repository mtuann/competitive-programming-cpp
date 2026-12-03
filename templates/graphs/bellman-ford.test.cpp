// Stress test: bellman_ford() vs brute force on random directed graphs with negative weights and cycles.
// Brute force (n <= 7): Floyd-Warshall finds the vertices on negative cycles (d[c][c] < 0); v is -infinity iff
// the source reaches such a c and c reaches v; otherwise the distance is the best simple path, found by DFS.
// Checks dist (INF / NEG_INF / value), has_negative_cycle, and that parent[v] closes a tight edge for finite v.
#define main template_demo_main
#include "bellman-ford.cpp"
#undef main

#include <cassert>
#include <functional>
#include <random>

static void check(int n, const vector<Edge> &e, int s) {
    BellmanFordResult r = bellman_ford(n, e, s);
    vector<vector<long long>> d(n + 1, vector<long long>(n + 1, INF));
    vector<vector<bool>> reach(n + 1, vector<bool>(n + 1, false));
    for (int v = 1; v <= n; ++v) d[v][v] = 0, reach[v][v] = true;
    for (const Edge &x : e) d[x.from][x.to] = min(d[x.from][x.to], x.weight), reach[x.from][x.to] = true;
    for (int k = 1; k <= n; ++k)
        for (int i = 1; i <= n; ++i)
            for (int j = 1; j <= n; ++j) {
                if (reach[i][k] && reach[k][j]) reach[i][j] = true;
                if (d[i][k] < INF && d[k][j] < INF) d[i][j] = min(d[i][j], d[i][k] + d[k][j]);
            }
    vector<long long> best(n + 1, INF);
    vector<bool> on(n + 1, false);
    function<void(int, long long)> dfs = [&](int u, long long len) {
        best[u] = min(best[u], len);
        on[u] = true;
        for (const Edge &x : e)
            if (x.from == u && !on[x.to]) dfs(x.to, len + x.weight);
        on[u] = false;
    };
    dfs(s, 0);
    bool anyCycle = false;
    for (int v = 1; v <= n; ++v) {
        bool minusInf = false;
        for (int c = 1; c <= n; ++c)
            if (d[c][c] < 0 && reach[s][c] && reach[c][v]) minusInf = true;
        if (minusInf) anyCycle = true;
        if (minusInf) {
            assert(r.dist[v] == NEG_INF);
        } else {
            assert(r.dist[v] == best[v]);
            if (best[v] != INF && v != s) {
                bool ok = false;
                for (const Edge &x : e)
                    if (x.from == r.parent[v] && x.to == v && r.dist[x.from] != NEG_INF && r.dist[x.from] + x.weight == r.dist[v]) ok = true;
                assert(ok);
            }
        }
    }
    assert(r.has_negative_cycle == anyCycle);
}

int main() {
    check(1, {}, 1);                                                      // one vertex
    check(1, {{1, 1, -1}}, 1);                                            // negative self-loop at the source
    check(3, {{2, 3, -5}}, 1);                                            // negative edge, unreachable
    check(4, {{2, 3, -1}, {3, 2, -1}, {1, 4, 3}}, 1);                    // negative cycle the source cannot reach
    check(4, {{1, 2, 1}, {2, 3, -2}, {3, 2, 1}, {1, 4, 7}}, 1);          // cycle reachable, 4 not spoiled
    check(5, {{1, 2, 1}, {2, 3, -2}, {3, 2, 1}, {3, 4, 1}, {4, 5, 1}}, 1);  // spoiled downstream
    check(4, {{3, 4, -1}, {2, 3, -1}, {1, 2, -1}}, 1);                   // reverse order: needs all n - 1 rounds
    // after n - 1 rounds no edge into 8 improves (the chain costs 1000), yet 8 is -infinity: only spreading finds it
    check(8, {{1, 8, -100}, {7, 8, 1}, {6, 7, 1}, {5, 6, 1}, {4, 5, 1}, {3, 4, 1000}, {1, 2, 1}, {2, 3, -2}, {3, 2, 1}}, 1);
    check(5, {{1, 2, -1000000000}, {2, 3, -1000000000}, {3, 4, -1000000000}, {4, 5, -1000000000}}, 1);
    mt19937_64 rng(20261202);
    for (int t = 0; t < 4000; ++t) {
        int n = 1 + rng() % 7;
        int m = rng() % 14;
        long long maxw = t % 2 ? 10 : 1000000000;
        vector<Edge> e;
        for (int i = 0; i < m; ++i) {
            long long w = (long long)(rng() % (2 * maxw + 1)) - maxw;
            if (t % 3 == 0) w = (long long)(rng() % (maxw + 1)) - maxw / 4;  // mostly positive
            e.push_back({1 + (int)(rng() % n), 1 + (int)(rng() % n), w});
        }
        check(n, e, 1 + rng() % n);
    }
    return 0;
}
