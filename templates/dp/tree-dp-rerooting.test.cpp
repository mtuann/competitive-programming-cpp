// Stress test: TreeDistanceRerooting vs a BFS from every vertex on random relabelled trees (vertices 1..n,
// any first root), plus n = 1, the demo tree and a path of 2 * 10^5 vertices (no recursion).
#define main template_demo_main
#include "tree-dp-rerooting.cpp"
#undef main

#include <cassert>
#include <numeric>
#include <random>

static vector<long long> brute(int n, const vector<pair<int, int>> &edges) {
    vector<vector<int>> adj(n + 1);
    for (auto [a, b] : edges) adj[a].push_back(b), adj[b].push_back(a);
    vector<long long> res(n + 1, 0);
    for (int s = 1; s <= n; ++s) {
        vector<int> d(n + 1, -1), q = {s};
        d[s] = 0;
        for (int i = 0; i < (int)q.size(); ++i)
            for (int v : adj[q[i]])
                if (d[v] < 0) d[v] = d[q[i]] + 1, q.push_back(v);
        for (int v = 1; v <= n; ++v) res[s] += d[v];
    }
    return res;
}

int main() {
    {  // demo tree: 6 9 5 8 8
        TreeDistanceRerooting t(5);
        t.add_edge(1, 2), t.add_edge(1, 3), t.add_edge(3, 4), t.add_edge(3, 5);
        t.solve(1);
        assert((t.all_dist == vector<long long>{0, 6, 9, 5, 8, 8}));
    }
    {  // n = 1
        TreeDistanceRerooting t(1);
        t.solve(1);
        assert(t.all_dist[1] == 0);
    }
    mt19937_64 rng(7);
    for (int it = 0; it < 2000; ++it) {
        int n = 1 + rng() % 30;
        vector<int> lab(n + 1);
        iota(lab.begin(), lab.end(), 0);
        shuffle(lab.begin() + 1, lab.end(), rng);
        vector<pair<int, int>> edges;
        for (int v = 2; v <= n; ++v) edges.push_back({lab[1 + rng() % (v - 1)], lab[v]});
        TreeDistanceRerooting t(n);
        for (auto [a, b] : edges) t.add_edge(a, b);
        t.solve(1 + rng() % n);
        auto b = brute(n, edges);
        for (int v = 1; v <= n; ++v) assert(t.all_dist[v] == b[v]);
    }
    {  // path 1 - 2 - ... - n: sum of distances from vertex 1 is n(n-1)/2 (needs long long)
        int n = 200000;
        TreeDistanceRerooting t(n);
        for (int v = 1; v < n; ++v) t.add_edge(v, v + 1);
        t.solve(n);
        assert(t.all_dist[1] == (long long)n * (n - 1) / 2);
        assert(t.all_dist[n / 2] == (long long)(n / 2 - 1) * (n / 2) / 2 + (long long)(n / 2) * (n / 2 + 1) / 2);
    }
    cout << "tree-dp-rerooting: all tests passed\n";
    return 0;
}
