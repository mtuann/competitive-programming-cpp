// Stress test: LCA (binary lifting) vs walking up parent pointers, on random relabelled trees (ids do not grow
// downwards, any root), plus n = 1, n = 2, a star, and a path of 2 * 10^5 vertices (no recursion). Vertices 1..n.
#define main template_demo_main
#include "lca-binary-lifting.cpp"
#undef main

#include <algorithm>
#include <cassert>
#include <numeric>
#include <random>

static vector<int> P, D;  // brute-force parent and depth (BFS from the root)

static void brute_root(const vector<vector<int>> &adj, int root) {
    int n = (int)adj.size() - 1;
    P.assign(n + 1, 0), D.assign(n + 1, -1);
    vector<int> q = {root};
    D[root] = 0;
    for (int i = 0; i < (int)q.size(); ++i)
        for (int v : adj[q[i]])
            if (D[v] < 0) D[v] = D[q[i]] + 1, P[v] = q[i], q.push_back(v);
}

static int brute_lca(int a, int b) {
    while (D[a] > D[b]) a = P[a];
    while (D[b] > D[a]) b = P[b];
    while (a != b) a = P[a], b = P[b];
    return a;
}

static void check(const vector<vector<int>> &adj, int root) {
    int n = (int)adj.size() - 1;
    LCA t(adj, root);
    brute_root(adj, root);
    for (int a = 1; a <= n; ++a) {
        assert(t.depth[a] == D[a]);
        // k-th ancestor for every k up to the depth, and the root for k = depth + 1 (<= n)
        int x = a;
        for (int k = 0; k <= D[a] + 1; ++k) {
            assert(t.lift(a, k) == (k <= D[a] ? x : root));
            if (k < D[a]) x = P[x];
        }
        for (int b = 1; b <= n; ++b) {
            int l = brute_lca(a, b);
            assert(t.query(a, b) == l);
            assert(t.dist(a, b) == D[a] + D[b] - 2 * D[l]);
        }
    }
}

int main() {
    check({{}, {}}, 1);
    check({{}, {2}, {1}}, 2);
    check({{}, {2, 3, 4}, {1}, {1}, {1}}, 3);
    // the worked example of the topic page (12 vertices, root 1)
    vector<vector<int>> ex(13);
    int E[11][2] = {{1, 2}, {1, 3}, {2, 4}, {3, 5}, {4, 6}, {5, 7}, {6, 8}, {2, 9}, {8, 10}, {5, 11}, {10, 12}};
    for (auto &e : E) ex[e[0]].push_back(e[1]), ex[e[1]].push_back(e[0]);
    check(ex, 1);
    {
        LCA t(ex, 1);
        assert(t.query(12, 7) == 1 && t.dist(12, 7) == 9);
        assert(t.query(12, 9) == 2 && t.dist(12, 9) == 6);
        assert(t.query(8, 2) == 2 && t.query(7, 11) == 5);
        assert(t.LOG == 4);
    }
    mt19937 rng(20261202);
    for (int round = 0; round < 1500; ++round) {
        int n = 1 + rng() % 40;
        vector<int> lab(n);
        iota(lab.begin(), lab.end(), 1);
        shuffle(lab.begin(), lab.end(), rng);
        vector<vector<int>> adj(n + 1);
        for (int i = 1; i < n; ++i) {
            int p = (round % 3 == 0) ? i - 1 : (int)(rng() % i);  // every third tree is a path
            adj[lab[i]].push_back(lab[p]);
            adj[lab[p]].push_back(lab[i]);
        }
        for (auto &l : adj) shuffle(l.begin(), l.end(), rng);
        check(adj, 1 + rng() % n);
    }
    // a path of 2 * 10^5 vertices rooted at one end: LOG = 18, depth n - 1
    int n = 200000;
    vector<vector<int>> path(n + 1);
    for (int i = 1; i < n; ++i) path[i].push_back(i + 1), path[i + 1].push_back(i);
    LCA t(path, 1);
    assert(t.LOG == 18 && t.depth[n] == n - 1);
    assert(t.query(n, n / 2) == n / 2 && t.dist(1, n) == n - 1);
    assert(t.lift(n, n - 1) == 1 && t.lift(n, 131072) == n - 131072);
    cout << "lca-binary-lifting: all tests passed\n";
    return 0;
}
