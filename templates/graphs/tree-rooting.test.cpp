// Stress test: root_tree vs a recursive DFS on random relabelled trees (ids do not grow downwards),
// plus n = 1, a star, and a path of 10^6 vertices (no recursion in the template). Vertices are 1..n.
#define main template_demo_main
#include "tree-rooting.cpp"
#undef main

#include <algorithm>
#include <cassert>
#include <numeric>
#include <random>

static vector<vector<int>> g;
static vector<int> P, D, S;
static int dfs(int u, int p, int d) {
    P[u] = p, D[u] = d, S[u] = 1;
    for (int v : g[u])
        if (v != p) S[u] += dfs(v, u, d + 1);
    return S[u];
}

static void check(const vector<vector<int>> &adj, int root) {
    int n = (int)adj.size() - 1;
    RootedTree t = root_tree(adj, root);
    g = adj;
    P.assign(n + 1, 0), D.assign(n + 1, 0), S.assign(n + 1, 0);
    dfs(root, 0, 0);
    for (int v = 1; v <= n; ++v) assert(t.parent[v] == P[v] && t.depth[v] == D[v] && t.sub[v] == S[v]);
    assert((int)t.order.size() == n && t.order[0] == root);
    vector<int> pos(n + 1);
    for (int i = 0; i < n; ++i) pos[t.order[i]] = i;
    for (int v = 1; v <= n; ++v)
        if (v != root) assert(pos[t.parent[v]] < pos[v]);  // parents before children
}

int main() {
    check({{}, {}}, 1);
    check({{}, {2, 3, 4}, {1}, {1}, {1}}, 1);
    check({{}, {2, 3, 4}, {1}, {1}, {1}}, 3);
    // the worked example of the topic page: parent = 0 5 1 5 1 3 3 4
    check({{}, {3, 5}, {5}, {1, 6, 7}, {5, 8}, {1, 2, 4}, {3}, {3}, {4}}, 1);
    mt19937 rng(20261205);
    for (int round = 0; round < 2000; ++round) {
        int n = 1 + rng() % 12;
        vector<int> lab(n);
        iota(lab.begin(), lab.end(), 1);
        shuffle(lab.begin(), lab.end(), rng);
        vector<vector<int>> adj(n + 1);
        for (int i = 1; i < n; ++i) {
            int p = rng() % i;
            adj[lab[i]].push_back(lab[p]);
            adj[lab[p]].push_back(lab[i]);
        }
        check(adj, 1 + rng() % n);
    }
    // a path of 10^6 vertices rooted at one end: depth n - 1, sub = n at the root
    int n = 1000000;
    vector<vector<int>> path(n + 1);
    for (int i = 1; i < n; ++i) path[i].push_back(i + 1), path[i + 1].push_back(i);
    RootedTree t = root_tree(path, 1);
    assert(t.depth[n] == n - 1 && t.sub[1] == n && t.sub[n] == 1);
    cout << "tree-rooting: all tests passed\n";
    return 0;
}
