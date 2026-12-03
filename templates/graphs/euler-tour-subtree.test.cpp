// Stress test: euler_tour + SubtreeSum vs a brute force (recursive DFS that marks the subtree and sums it)
// on random relabelled trees (ids do not grow downwards, any root, edges in both directions), with random
// point_set / point_add / subtree_sum operations; plus n = 1, a star, the worked example of the topic page,
// and a path of 10^6 vertices (no recursion in the template). Vertices are 1..n.
#define main template_demo_main
#include "euler-tour-subtree.cpp"
#undef main

#include <algorithm>
#include <cassert>
#include <numeric>
#include <random>

static vector<vector<int>> g;
static vector<char> inside;
static void mark(int u, int p) {
    inside[u] = 1;
    for (int v : g[u])
        if (v != p) mark(v, u);
}

// The structural facts of the tour: order is a permutation, tin/order are inverse, every subtree is the
// interval [tin, tout] and has tout - tin + 1 vertices, and the root gets [1, n].
static void check_tour(const vector<vector<int>> &adj, int root) {
    int n = (int)adj.size() - 1;
    EulerTour e = euler_tour(adj, root);
    g = adj;
    assert(e.tin[root] == 1 && e.tout[root] == n);
    for (int t = 1; t <= n; ++t) assert(e.tin[e.order[t]] == t);
    // parent of each vertex in the rooted tree, by a brute-force BFS
    vector<int> par(n + 1, -1), q = {root};
    par[root] = 0;
    for (size_t i = 0; i < q.size(); ++i)
        for (int v : adj[q[i]])
            if (par[v] < 0) par[v] = q[i], q.push_back(v);
    for (int u = 1; u <= n; ++u) {
        inside.assign(n + 1, 0);
        mark(u, par[u]);
        int cnt = 0;
        for (int v = 1; v <= n; ++v) {
            bool in_interval = e.tin[u] <= e.tin[v] && e.tin[v] <= e.tout[u];
            assert(in_interval == (bool)inside[v]);
            cnt += inside[v];
        }
        assert(cnt == e.tout[u] - e.tin[u] + 1);
    }
}

static long long brute_sum(int u, int p, const vector<long long> &val) {
    long long s = val[u];
    for (int v : g[u])
        if (v != p) s += brute_sum(v, u, val);
    return s;
}

static void check_ops(const vector<vector<int>> &adj, int root, mt19937 &rng) {
    int n = (int)adj.size() - 1;
    vector<long long> val(n + 1, 0);
    for (int v = 1; v <= n; ++v) val[v] = (long long)(rng() % 2000000001) - 1000000000;
    SubtreeSum t(adj, root, val);
    g = adj;
    vector<int> par(n + 1, -1), q = {root};
    par[root] = 0;
    for (size_t i = 0; i < q.size(); ++i)
        for (int v : adj[q[i]])
            if (par[v] < 0) par[v] = q[i], q.push_back(v);
    for (int op = 0; op < 30; ++op) {
        int u = 1 + rng() % n, kind = rng() % 3;
        long long x = (long long)(rng() % 2000000001) - 1000000000;
        if (kind == 0) t.point_set(u, x), val[u] = x;
        else if (kind == 1) t.point_add(u, x), val[u] += x;
        else assert(t.subtree_sum(u) == brute_sum(u, par[u], val));
    }
}

int main() {
    mt19937 rng(20261202);
    check_tour({{}, {}}, 1);
    check_tour({{}, {2, 3, 4}, {1}, {1}, {1}}, 1);
    check_tour({{}, {2, 3, 4}, {1}, {1}, {1}}, 3);
    // the worked example of the topic page: tin = 1 6 2 7 5 3 4 8, tout = 8 6 4 8 8 3 4 8
    vector<vector<int>> ex = {{}, {3, 5}, {5}, {1, 6, 7}, {5, 8}, {1, 2, 4}, {3}, {3}, {4}};
    check_tour(ex, 1);
    EulerTour e = euler_tour(ex, 1);
    assert((e.tin == vector<int>{0, 1, 6, 2, 7, 5, 3, 4, 8}) && (e.tout == vector<int>{0, 8, 6, 4, 8, 8, 3, 4, 8}));
    SubtreeSum ts(ex, 1, {0, 3, 1, 4, 1, 5, 9, 2, 6});
    assert(ts.subtree_sum(1) == 31 && ts.subtree_sum(3) == 15 && ts.subtree_sum(5) == 13);
    ts.point_set(4, 7);
    assert(ts.subtree_sum(5) == 19 && ts.subtree_sum(1) == 37 && ts.subtree_sum(3) == 15);
    for (int round = 0; round < 2000; ++round) {
        int n = 1 + rng() % 12;
        vector<int> lab(n);
        iota(lab.begin(), lab.end(), 1);
        shuffle(lab.begin(), lab.end(), rng);
        vector<vector<int>> adj(n + 1);
        for (int i = 1; i < n; ++i) {
            int a = lab[i], b = lab[rng() % i];
            if (rng() % 2) swap(a, b);
            adj[a].push_back(b);
            adj[b].push_back(a);
        }
        for (auto &l : adj) shuffle(l.begin(), l.end(), rng);
        int root = 1 + rng() % n;
        check_tour(adj, root);
        check_ops(adj, root, rng);
    }
    // a path of 10^6 vertices rooted at one end: depth 10^6 - 1, no recursion allowed
    int n = 1000000;
    vector<vector<int>> path(n + 1);
    for (int v = 1; v < n; ++v) path[v].push_back(v + 1), path[v + 1].push_back(v);
    vector<long long> val(n + 1, 1000000000);
    SubtreeSum tp(path, 1, val);
    assert(tp.e.tin[n] == n && tp.e.tout[1] == n);
    assert(tp.subtree_sum(1) == 1000000000LL * n && tp.subtree_sum(n / 2) == 1000000000LL * (n - n / 2 + 1));
    return 0;
}
