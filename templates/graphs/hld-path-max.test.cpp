// Stress test: HLD path maximum vs walking the path with parent pointers, on random relabelled trees (any root,
// paths, stars, caterpillars, random parents) with random updates and queries; also the structure itself:
// chains are intervals, subtrees are [pos, pos + sz - 1], heavy[u] has the largest subtree, and every query path
// crosses at most floor(log2 n) light edges per side. The worked example of the topic page and a 2 * 10^5 path.
#define main template_demo_main
#include "hld-path-max.cpp"
#undef main

#include <cassert>
#include <numeric>
#include <random>

static vector<int> P, D;
static void root_at(const vector<vector<int>>& adj, int root) {
    int n = (int)adj.size() - 1;
    P.assign(n + 1, 0), D.assign(n + 1, -1);
    vector<int> q = {root};
    D[root] = 0;
    for (int i = 0; i < (int)q.size(); ++i)
        for (int v : adj[q[i]])
            if (D[v] < 0) D[v] = D[q[i]] + 1, P[v] = q[i], q.push_back(v);
}
static long long brute(const vector<long long>& val, int u, int v) {
    long long r = max(val[u], val[v]);
    while (u != v) {
        if (D[u] < D[v]) swap(u, v);
        u = P[u];
        r = max(r, val[u]);
    }
    return r;
}

static void check(const vector<vector<int>>& adj, int root, mt19937& rng, int ops) {
    int n = (int)adj.size() - 1;
    vector<long long> val(n + 1);
    for (int v = 1; v <= n; ++v) val[v] = (long long)(rng() % 2000000001) - 1000000000;
    HLD h(adj, val, root);
    root_at(adj, root);
    int lg = 0;
    while ((2 << lg) <= n) ++lg;
    vector<int> seen(n + 2, 0);
    for (int v = 1; v <= n; ++v) {
        assert(h.parent[v] == P[v] && h.depth[v] == D[v]);
        assert(h.pos[v] >= 1 && h.pos[v] <= n && !seen[h.pos[v]]++);
        if (h.heavy[v]) assert(h.parent[h.heavy[v]] == v && h.pos[h.heavy[v]] == h.pos[v] + 1 && h.head[h.heavy[v]] == h.head[v]);
        for (int c : adj[v])
            if (c != P[v]) assert(h.sz[c] <= h.sz[h.heavy[v]]);
        if (v != root && h.head[v] == v) assert(h.heavy[P[v]] != v && 2 * h.sz[v] <= h.sz[P[v]]);  // light edge halves
    }
    for (int v = 1; v <= n; ++v)  // subtree = [pos, pos + sz - 1]
        for (int x = v; ; x = P[x]) {
            int a = h.pos[x];
            assert(a <= h.pos[v] && h.pos[v] <= a + h.sz[x] - 1);
            if (x == root) break;
        }
    for (int it = 0; it < ops; ++it) {
        int u = 1 + rng() % n, v = 1 + rng() % n;
        if (rng() % 3 == 0) {
            long long x = (long long)(rng() % 2000000001) - 1000000000;
            h.set(u, x), val[u] = x;
        } else {
            assert(h.query(u, v) == brute(val, u, v));
            int light = 0;  // light edges crossed on the way from u up to the root
            for (int x = u; x != root; x = P[x]) light += h.heavy[P[x]] != x;
            assert(light <= lg);
        }
    }
}

int main() {
    mt19937 rng(20261203);
    check({{}, {}}, 1, rng, 10);
    check({{}, {2}, {1}}, 2, rng, 20);
    {  // the worked example of the topic page
        vector<vector<int>> adj(13);
        int E[][2] = {{1, 2}, {1, 3}, {2, 4}, {2, 5}, {4, 6}, {4, 7}, {5, 8}, {3, 9}, {3, 10}, {9, 11}, {6, 12}};
        for (auto& e : E) adj[e[0]].push_back(e[1]), adj[e[1]].push_back(e[0]);
        vector<long long> val = {0, 5, 3, 8, 2, 7, 1, 4, 6, 9, 2, 3, 5};
        HLD h(adj, val, 1);
        int expect_pos[] = {0, 1, 2, 9, 3, 7, 4, 6, 8, 10, 12, 11, 5};
        for (int v = 1; v <= 12; ++v) assert(h.pos[v] == expect_pos[v]);
        assert(h.query(8, 11) == 9 && h.query(12, 10) == 8 && h.query(7, 8) == 7);
        h.set(9, 0);
        assert(h.query(8, 11) == 8);
        check(adj, 1, rng, 300);
    }
    for (int round = 0; round < 1500; ++round) {
        int n = 1 + rng() % 40;
        vector<int> lab(n);
        iota(lab.begin(), lab.end(), 1);
        shuffle(lab.begin(), lab.end(), rng);
        vector<vector<int>> adj(n + 1);
        for (int i = 1; i < n; ++i) {
            int p = round % 4 == 0 ? i - 1 : round % 4 == 1 ? 0 : round % 4 == 2 ? (int)(rng() % i) : max(0, i - 1 - (int)(rng() % 3));
            adj[lab[i]].push_back(lab[p]), adj[lab[p]].push_back(lab[i]);
        }
        for (auto& l : adj) shuffle(l.begin(), l.end(), rng);
        check(adj, 1 + rng() % n, rng, 60);
    }
    {  // a path of 2 * 10^5 vertices: one chain, no recursion
        int n = 200000;
        vector<vector<int>> adj(n + 1);
        for (int v = 2; v <= n; ++v) adj[v].push_back(v - 1), adj[v - 1].push_back(v);
        vector<long long> val(n + 1);
        for (int v = 1; v <= n; ++v) val[v] = v;
        HLD h(adj, val, 1);
        assert(h.head[n] == 1 && h.query(1, n) == n && h.query(5, 7) == 7);
    }
    return 0;
}
