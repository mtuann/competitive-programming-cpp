// Stress test: topo_sort (Kahn) vs a brute force on random directed graphs, vertices 1..n.
// Claims checked: (1) if the brute force finds no cycle (no vertex reaches itself), the result is a permutation of
// 1..n with every edge going forward; (2) if there is a cycle, the result is shorter than n, and the missing
// vertices are exactly those reachable from a vertex on a cycle; (3) a path of 10^6 vertices and a 10^6 star work.
#define main template_demo_main
#include "toposort-kahn.cpp"
#undef main

#include <algorithm>
#include <cassert>
#include <random>

static mt19937_64 rng(20261202);
static int rnd(int lo, int hi) { return lo + static_cast<int>(rng() % static_cast<unsigned long long>(hi - lo + 1)); }

static void check(int n, const vector<vector<int>> &adj) {
    // brute force: reach[u][v] = there is a path of >= 1 edge from u to v (transitive closure).
    vector<vector<char>> reach(n + 1, vector<char>(n + 1, 0));
    for (int u = 1; u <= n; ++u)
        for (int v : adj[u]) reach[u][v] = 1;
    for (int k = 1; k <= n; ++k)
        for (int i = 1; i <= n; ++i)
            if (reach[i][k])
                for (int j = 1; j <= n; ++j)
                    if (reach[k][j]) reach[i][j] = 1;
    vector<char> bad(n + 1, 0);  // on a cycle or reachable from one
    for (int c = 1; c <= n; ++c)
        if (reach[c][c]) {
            bad[c] = 1;
            for (int v = 1; v <= n; ++v)
                if (reach[c][v]) bad[v] = 1;
        }
    int nbad = 0;
    for (int v = 1; v <= n; ++v) nbad += bad[v];

    vector<int> order = topo_sort(adj);
    assert(static_cast<int>(order.size()) == n - nbad);
    vector<int> pos(n + 1, -1);
    for (int i = 0; i < static_cast<int>(order.size()); ++i) {
        int v = order[i];
        assert(1 <= v && v <= n && pos[v] == -1 && !bad[v]);
        pos[v] = i;
    }
    for (int u = 1; u <= n; ++u)
        for (int v : adj[u])
            if (!bad[v]) assert(pos[u] < pos[v]);  // !bad[v] implies !bad[u]
}

int main() {
    for (int t = 0; t < 3000; ++t) {
        int n = rnd(1, 9);
        bool dag = t % 2 == 0;
        vector<int> perm(n + 1);
        for (int i = 1; i <= n; ++i) perm[i] = i;
        shuffle(perm.begin() + 1, perm.end(), rng);  // hidden order: DAG edges go forward in it
        vector<vector<int>> adj(n + 1);
        int m = rnd(0, 2 * n);
        for (int i = 0; i < m; ++i) {
            int a = rnd(1, n), b = rnd(1, n);
            if (dag) {
                if (a == b) continue;
                if (a > b) swap(a, b);
                adj[perm[a]].push_back(perm[b]);
            } else {
                adj[a].push_back(b);  // self-loops and parallel edges allowed
            }
        }
        check(n, adj);
    }
    const int N = 1000000;
    vector<vector<int>> path(N + 1), star(N + 1);
    for (int v = N; v > 1; --v) path[v].push_back(v - 1);  // N -> N-1 -> ... -> 1
    for (int v = 2; v <= N; ++v) star[1].push_back(v);
    vector<int> o = topo_sort(path);
    assert(static_cast<int>(o.size()) == N && o[0] == N && o[N - 1] == 1);
    assert(static_cast<int>(topo_sort(star).size()) == N);
    cout << "toposort-kahn: all tests passed\n";
    return 0;
}
