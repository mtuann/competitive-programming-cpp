// Stress test: kosaraju vs a brute force on random directed graphs, vertices 1..n.
// Claims checked: (1) comp[u] == comp[v] exactly when u and v reach each other (transitive closure);
// (2) the ids are 1..count, all used; (3) every edge u -> v has comp[u] <= comp[v] (topological numbering);
// (4) a path and a cycle of 10^6 vertices run without recursion.
#define main template_demo_main
#include "scc-kosaraju.cpp"
#undef main

#include <cassert>
#include <random>

static mt19937_64 rng(1683);
static int rnd(int lo, int hi) { return lo + static_cast<int>(rng() % static_cast<unsigned long long>(hi - lo + 1)); }

static void check(int n, const vector<vector<int>> &adj) {
    vector<vector<char>> reach(n + 1, vector<char>(n + 1, 0));
    for (int u = 1; u <= n; ++u) {
        reach[u][u] = 1;
        for (int v : adj[u]) reach[u][v] = 1;
    }
    for (int k = 1; k <= n; ++k)
        for (int i = 1; i <= n; ++i)
            if (reach[i][k])
                for (int j = 1; j <= n; ++j)
                    if (reach[k][j]) reach[i][j] = 1;
    SCC r = kosaraju(adj);
    assert(static_cast<int>(r.comp.size()) == n + 1);
    vector<char> used(r.count + 1, 0);
    for (int v = 1; v <= n; ++v) {
        assert(1 <= r.comp[v] && r.comp[v] <= r.count);
        used[r.comp[v]] = 1;
    }
    for (int c = 1; c <= r.count; ++c) assert(used[c]);
    for (int u = 1; u <= n; ++u)
        for (int v = 1; v <= n; ++v) assert((r.comp[u] == r.comp[v]) == (reach[u][v] && reach[v][u]));
    for (int u = 1; u <= n; ++u)
        for (int v : adj[u]) assert(r.comp[u] <= r.comp[v]);
}

int main() {
    for (int t = 0; t < 3000; ++t) {
        int n = rnd(1, 10);
        vector<vector<int>> adj(n + 1);
        int m = rnd(0, t % 3 == 0 ? 3 * n : n + 2);
        for (int i = 0; i < m; ++i) adj[rnd(1, n)].push_back(rnd(1, n));
        check(n, adj);
    }
    const int N = 1000000;
    vector<vector<int>> path(N + 1), cyc(N + 1);
    for (int v = 1; v < N; ++v) path[v].push_back(v + 1);
    for (int v = 1; v <= N; ++v) cyc[v].push_back(v % N + 1);
    SCC a = kosaraju(path), b = kosaraju(cyc);
    assert(a.count == N && a.comp[1] == 1 && a.comp[N] == N);
    assert(b.count == 1);
    cout << "scc-kosaraju: all tests passed\n";
    return 0;
}
