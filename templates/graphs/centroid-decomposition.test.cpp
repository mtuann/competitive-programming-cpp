// Stress test: centroid decomposition on random relabelled trees (paths, stars, random parents, n = 1, 2),
// checked by definition: every centroid splits the component of its level into pieces of size <= half,
// levels stay <= floor(log2 n), cpar and anc agree, dist is the tree distance (BFS from each vertex).
// Also the worked example of the topic page and a path of 2 * 10^5 vertices (no recursion). Vertices 1..n.
#define main template_demo_main
#include "centroid-decomposition.cpp"
#undef main

#include <algorithm>
#include <cassert>
#include <numeric>
#include <random>

static vector<int> bfs_dist(const vector<vector<int>>& adj, int s) {
    vector<int> d(adj.size(), -1);
    vector<int> q = {s};
    d[s] = 0;
    for (int i = 0; i < (int)q.size(); ++i)
        for (int v : adj[q[i]])
            if (d[v] < 0) d[v] = d[q[i]] + 1, q.push_back(v);
    return d;
}

// size of the piece containing s among vertices with level > lv (or level >= lv when include_eq)
static int piece(const vector<vector<int>>& adj, const vector<int>& level, int s, int lv, bool include_eq,
                 vector<int>* out = nullptr) {
    vector<char> seen(adj.size(), 0);
    vector<int> q = {s};
    seen[s] = 1;
    for (int i = 0; i < (int)q.size(); ++i)
        for (int v : adj[q[i]])
            if (!seen[v] && (level[v] > lv || (include_eq && level[v] == lv))) seen[v] = 1, q.push_back(v);
    if (out) *out = q;
    return (int)q.size();
}

static void check(const vector<vector<int>>& adj, bool full) {
    int n = (int)adj.size() - 1;
    CentroidDecomposition cd(adj);
    int lg = 0;
    while ((2 << lg) <= n) ++lg;  // floor(log2 n)
    for (int v = 1; v <= n; ++v) {
        assert(cd.level[v] >= 0 && cd.level[v] <= lg);
        assert((int)cd.anc[v].size() == cd.level[v] + 1 && (int)cd.dist[v].size() == cd.level[v] + 1);
        assert(cd.anc[v].back() == v && cd.dist[v].back() == 0);
        for (int i = cd.level[v], x = v; i >= 0; --i, x = cd.cpar[x]) assert(cd.anc[v][i] == x && cd.level[x] == i);
        assert((cd.level[v] == 0) == (cd.cpar[v] == 0));
    }
    if (!full) return;
    for (int c = 1; c <= n; ++c) {
        vector<int> comp;
        int total = piece(adj, cd.level, c, cd.level[c], false, &comp);
        // the component of c is c plus the vertices of larger level reachable from it
        for (int v : comp) assert(v == c || cd.level[v] > cd.level[c]);
        for (int v : adj[c])
            if (cd.level[v] > cd.level[c]) assert(2 * piece(adj, cd.level, v, cd.level[c], false) <= total);
        vector<int> d = bfs_dist(adj, c);
        for (int v : comp) assert(cd.dist[v][cd.level[c]] == d[v] && cd.anc[v][cd.level[c]] == c);
    }
}

static vector<vector<int>> make(int n, const vector<int>& parent_of_index, mt19937& rng) {
    vector<int> lab(n);
    iota(lab.begin(), lab.end(), 1);
    shuffle(lab.begin(), lab.end(), rng);
    vector<vector<int>> adj(n + 1);
    for (int i = 1; i < n; ++i) adj[lab[i]].push_back(lab[parent_of_index[i]]), adj[lab[parent_of_index[i]]].push_back(lab[i]);
    for (auto& l : adj) shuffle(l.begin(), l.end(), rng);
    return adj;
}

int main() {
    check({{}, {}}, true);
    check({{}, {2}, {1}}, true);
    {  // the worked example of the topic page
        int E[][2] = {{1, 2}, {2, 3}, {3, 4}, {4, 5}, {4, 6}, {6, 7}, {6, 8}, {3, 9}, {9, 10}, {1, 11}, {8, 12}, {2, 13}};
        int n = 13;
        vector<vector<int>> adj(n + 1);
        for (auto& e : E) adj[e[0]].push_back(e[1]), adj[e[1]].push_back(e[0]);
        for (auto& l : adj) sort(l.begin(), l.end());
        check(adj, true);
    }
    mt19937 rng(20261203);
    for (int round = 0; round < 1500; ++round) {
        int n = 1 + rng() % 40;
        vector<int> par(n, 0);
        for (int i = 1; i < n; ++i)
            par[i] = round % 4 == 0 ? i - 1 : round % 4 == 1 ? 0 : round % 4 == 2 ? (int)(rng() % i) : max(0, i - 1 - (int)(rng() % 3));
        check(make(n, par, rng), true);
    }
    {  // a path of 2 * 10^5 vertices: 18 levels, no recursion
        int n = 200000;
        vector<int> par(n);
        for (int i = 1; i < n; ++i) par[i] = i - 1;
        auto adj = make(n, par, rng);
        check(adj, false);
        CentroidDecomposition cd(adj);
        assert(*max_element(cd.level.begin() + 1, cd.level.end()) == 17);
    }
    return 0;
}
