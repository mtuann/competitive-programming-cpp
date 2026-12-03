// Stress test: the virtual tree by definition. On random relabelled trees (any root; paths, stars, caterpillars,
// binary trees, random parents) and random key sets: the nodes are exactly the keys plus the LCAs of all pairs, in
// tin order without duplicates, at most 2k - 1 of them; the virtual parent of every node is its nearest proper
// ancestor among the nodes (0 for the first); lca and is_anc agree with climbing parent pointers. Also the worked
// example of the topic page and a 2 * 10^5 path (deep LCAs, no recursion).
#define main template_demo_main
#include "virtual-tree.cpp"
#undef main

#include <cassert>
#include <numeric>
#include <random>
#include <set>

static vector<int> P, D;
static void root_at(const vector<vector<int>>& adj, int root) {
    int n = static_cast<int>(adj.size()) - 1;
    P.assign(n + 1, 0);
    D.assign(n + 1, 0);
    vector<int> q = {root};
    for (int i = 0; i < static_cast<int>(q.size()); ++i)
        for (int v : adj[q[i]])
            if (v != P[q[i]]) P[v] = q[i], D[v] = D[q[i]] + 1, q.push_back(v);
}
static int slow_lca(int a, int b) {
    while (D[a] > D[b]) a = P[a];
    while (D[b] > D[a]) b = P[b];
    while (a != b) a = P[a], b = P[b];
    return a;
}

static void check(const vector<vector<int>>& adj, int root, mt19937& rng, int queries) {
    int n = static_cast<int>(adj.size()) - 1;
    VirtualTree vt(adj, root);
    root_at(adj, root);
    for (int v = 1; v <= n; ++v) assert(vt.depth[v] == D[v]);
    for (int t = 0; t < 30; ++t) {
        int a = 1 + rng() % n, b = 1 + rng() % n;
        assert(vt.lca(a, b) == slow_lca(a, b));
        assert(vt.is_anc(a, b) == (slow_lca(a, b) == a));
    }
    for (int t = 0; t < queries; ++t) {
        int k = 1 + rng() % min(n, 8);
        vector<int> all(n);
        iota(all.begin(), all.end(), 1);
        shuffle(all.begin(), all.end(), rng);
        vector<int> keys(all.begin(), all.begin() + k);
        set<int> want(keys.begin(), keys.end());
        for (int a : keys)
            for (int b : keys) want.insert(slow_lca(a, b));
        auto b = vt.build(keys);
        int m = static_cast<int>(b.nodes.size());
        assert(set<int>(b.nodes.begin(), b.nodes.end()) == want && m == static_cast<int>(want.size()));
        assert(m <= 2 * k - 1);
        for (int i = 0; i + 1 < m; ++i) assert(vt.tin[b.nodes[i]] < vt.tin[b.nodes[i + 1]]);
        for (int i = 0; i < m; ++i) {
            int x = P[b.nodes[i]];
            while (x != 0 && !want.count(x)) x = P[x];
            assert(b.par[i] == x);
            assert((i == 0) == (x == 0));
        }
    }
}

int main() {
    mt19937 rng(20261203);
    for (int it = 0; it < 1500; ++it) {
        int n = 1 + rng() % 14, shape = rng() % 5;
        vector<int> lab(n + 1);
        iota(lab.begin(), lab.end(), 0);
        shuffle(lab.begin() + 1, lab.end(), rng);
        vector<vector<int>> adj(n + 1);
        for (int v = 2; v <= n; ++v) {
            int p = shape == 0 ? 1 + rng() % (v - 1) : shape == 1 ? v - 1 : shape == 2 ? 1 : shape == 3 ? v / 2
                                                                                                     : (v % 2 ? v - 2 : v - 1);
            if (p < 1) p = 1;
            adj[lab[v]].push_back(lab[p]);
            adj[lab[p]].push_back(lab[v]);
        }
        check(adj, 1 + rng() % n, rng, 20);
    }

    {  // the worked example of the topic page
        vector<vector<int>> adj(15);
        int E[13][2] = {{1, 2}, {1, 3}, {2, 4}, {2, 5}, {4, 6}, {4, 7}, {5, 8}, {3, 9}, {3, 10}, {9, 11}, {9, 12}, {10, 13}, {7, 14}};
        for (auto& e : E) adj[e[0]].push_back(e[1]), adj[e[1]].push_back(e[0]);
        VirtualTree vt(adj, 1);
        vector<int> tin = {0, 1, 2, 9, 3, 7, 4, 5, 8, 10, 13, 11, 12, 14, 6};
        for (int v = 1; v <= 14; ++v) assert(vt.tin[v] == tin[v]);
        auto b = vt.build({13, 6, 2, 14, 8});
        assert((b.nodes == vector<int>{1, 2, 4, 6, 14, 8, 13}));
        assert((b.par == vector<int>{0, 1, 2, 4, 4, 2, 1}));
        auto b6 = vt.build({13, 6, 11, 2, 14, 8});
        assert((b6.nodes == vector<int>{1, 2, 4, 6, 14, 8, 3, 11, 13}));
        assert((b6.par == vector<int>{0, 1, 2, 4, 4, 2, 1, 3, 3}));
        auto c = vt.build({7});
        assert((c.nodes == vector<int>{7} && c.par == vector<int>{0}));
    }

    {  // a 2 * 10^5 path rooted at one end: deep LCAs, no recursion
        int n = 200000;
        vector<vector<int>> adj(n + 1);
        for (int v = 2; v <= n; ++v) adj[v].push_back(v - 1), adj[v - 1].push_back(v);
        VirtualTree vt(adj, 1);
        assert(vt.lca(n, n / 2) == n / 2 && vt.lca(3, n) == 3 && vt.depth[n] == n - 1);
        auto b = vt.build({n, 1, n / 2});
        assert((b.nodes == vector<int>{1, n / 2, n} && b.par == vector<int>{0, 1, n / 2}));
    }
    cout << "virtual-tree: all tests passed\n";
    return 0;
}
