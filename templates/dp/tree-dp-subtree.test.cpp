// Stress test: tree_matching vs brute force over all edge subsets on random relabelled trees (vertices 1..n,
// any root), bfs_order (parents first), the recursive dfs sizes, the worked example, and a path of 2 * 10^5
// vertices in decreasing id order (no recursion in tree_matching).
#define main template_demo_main
#include "tree-dp-subtree.cpp"
#undef main

#include <cassert>
#include <numeric>
#include <random>

// Largest set of edges with no shared vertex: try every subset of the n - 1 edges.
static int brute_matching(int n, const vector<pair<int, int>> &edges) {
    int m = (int)edges.size(), best = 0;
    for (int mask = 0; mask < (1 << m); ++mask) {
        vector<int> used(n + 1, 0);
        bool ok = true;
        for (int e = 0; e < m && ok; ++e)
            if (mask >> e & 1) {
                auto [a, b] = edges[e];
                if (used[a] || used[b]) ok = false;
                used[a] = used[b] = 1;
            }
        if (ok) best = max(best, __builtin_popcount(mask));
    }
    return best;
}

static vector<vector<int>> build(int n, const vector<pair<int, int>> &edges) {
    vector<vector<int>> adj(n + 1);
    for (auto [a, b] : edges) adj[a].push_back(b), adj[b].push_back(a);
    return adj;
}

int main() {
    {  // worked example
        vector<pair<int, int>> e = {{1, 3}, {1, 5}, {3, 6}, {3, 7}, {5, 2}, {5, 4}, {4, 8}};
        auto adj = build(8, e);
        assert(tree_matching(adj, 1) == 3);
        for (int r = 1; r <= 8; ++r) assert(tree_matching(adj, r) == 3);  // any root
        vector<int> parent;
        auto order = bfs_order(adj, 1, parent);
        assert((order == vector<int>{1, 3, 5, 6, 7, 2, 4, 8}));
        assert(parent[1] == 0 && parent[2] == 5 && parent[8] == 4);
    }
    // n = 1, n = 2, the path 1-2-3 (the one-state counterexample: answer 1, not 2), a star.
    assert(tree_matching(build(1, {}), 1) == 0);
    assert(tree_matching(build(2, {{1, 2}}), 1) == 1);
    assert(tree_matching(build(3, {{1, 2}, {2, 3}}), 1) == 1);
    assert(tree_matching(build(6, {{1, 2}, {1, 3}, {1, 4}, {1, 5}, {1, 6}}), 1) == 1);

    mt19937_64 rng(2026);
    for (int it = 0; it < 3000; ++it) {
        int n = 1 + rng() % 12;
        vector<int> lab(n + 1);
        iota(lab.begin(), lab.end(), 0);
        shuffle(lab.begin() + 1, lab.end(), rng);  // ids do not grow downwards
        vector<pair<int, int>> edges;
        for (int v = 2; v <= n; ++v) edges.push_back({lab[1 + rng() % (v - 1)], lab[v]});
        auto adj = build(n, edges);
        int root = 1 + rng() % n;
        assert(tree_matching(adj, root) == brute_matching(n, edges));
        // bfs_order: a permutation, root first, every parent before its child
        vector<int> parent;
        auto order = bfs_order(adj, root, parent);
        vector<int> pos(n + 1, -1);
        for (int i = 0; i < (int)order.size(); ++i) pos[order[i]] = i;
        assert((int)order.size() == n && order[0] == root && parent[root] == 0);
        for (int v = 1; v <= n; ++v) assert(pos[v] >= 0 && (v == root || pos[parent[v]] < pos[v]));
        // recursive sizes: sub_size[v] = 1 + number of vertices whose ancestor chain reaches v
        g = adj;
        sub_size.assign(n + 1, 0);
        dfs(root, 0);
        vector<int> sz(n + 1, 1);
        for (int i = n - 1; i > 0; --i) sz[parent[order[i]]] += sz[order[i]];
        for (int v = 1; v <= n; ++v) assert(sub_size[v] == sz[v]);
    }
    {  // a path of 2 * 10^5 vertices in decreasing id order: answer n / 2, no stack overflow
        int n = 200000;
        vector<pair<int, int>> e;
        for (int v = n; v > 1; --v) e.push_back({v, v - 1});
        assert(tree_matching(build(n, e), n) == n / 2);
    }
    cout << "tree-dp-subtree: all tests passed\n";
    return 0;
}
