// Stress test: kruskal() vs a brute force over every subset of n - 1 edges (small graphs: negative weights,
// self-loops, parallel edges, ties, disconnected graphs). Vertices are 1..n, as in the template.
// Checks: connected iff the graph is connected; total = the brute-force minimum; chosen holds n - 1 distinct input
// positions that form a spanning tree of weight total; equal weights are taken in input order (the first tree
// found by a stable scan); the n - 1 edges of 1e9 do not overflow.
#define main template_demo_main
#include "kruskal.cpp"
#undef main

#include <cassert>
#include <array>
#include <random>

static_assert(sizeof(Edge) == 24, "Edge {int, int, long long, int} is padded to 24 bytes (memory numbers on the page)");

const long long INF_CHECK = (long long)4e18;

static long long brute(int n, const vector<Edge> &e, bool &connected) {
    int m = e.size();
    long long best = INF_CHECK;
    connected = false;
    for (int mask = 0; mask < (1 << m); ++mask) {
        if (__builtin_popcount(mask) != n - 1) continue;
        DSU d(n);
        long long s = 0;
        bool ok = true;
        for (int i = 0; i < m && ok; ++i)
            if (mask >> i & 1) {
                ok = d.unite(e[i].u, e[i].v);
                s += e[i].w;
            }
        if (ok) connected = true, best = min(best, s);
    }
    return best;
}

static void check(int n, const vector<Edge> &e) {
    KruskalResult r = kruskal(n, e);
    bool conn;
    long long best = brute(n, e, conn);
    assert(r.connected == conn);
    if (!conn) return;
    assert(r.total == best);
    assert((int)r.chosen.size() == n - 1);
    DSU d(n);
    long long s = 0;
    for (int id : r.chosen) {
        assert(0 <= id && id < (int)e.size());
        assert(d.unite(e[id].u, e[id].v));  // distinct, no cycle
        s += e[id].w;
    }
    assert(s == r.total);
    // ties in input order: among equal weights, the chosen positions increase
    for (size_t k = 1; k < r.chosen.size(); ++k)
        if (e[r.chosen[k - 1]].w == e[r.chosen[k]].w) assert(r.chosen[k - 1] < r.chosen[k]);
}

static vector<Edge> E(vector<array<long long, 3>> v) {
    vector<Edge> e;
    for (auto &a : v) e.push_back({(int)a[0], (int)a[1], a[2], (int)e.size()});
    return e;
}

int main() {
    check(1, {});                                                      // one vertex, no edge
    check(1, E({{1, 1, 5}}));                                          // one vertex, a self-loop
    check(2, {});                                                      // disconnected
    check(4, E({{1, 2, 1}, {3, 4, 1}, {2, 3, 2}, {1, 3, 5}}));          // old sample, total 4
    check(4, E({{1, 2, 1}, {3, 4, 2}}));                               // two components: IMPOSSIBLE
    check(3, E({{1, 2, -5}, {2, 3, -1}, {1, 3, -7}}));                 // negative weights
    check(3, E({{1, 2, 4}, {1, 2, 1}, {2, 3, 2}, {2, 2, -9}}));        // parallel edges, negative self-loop
    check(4, E({{1, 2, 1}, {2, 3, 1}, {3, 4, 1}, {4, 1, 1}}));          // all equal: ties in input order
    {
        KruskalResult r = kruskal(5, E({{1, 2, 1000000000}, {2, 3, 1000000000}, {3, 4, 1000000000}, {4, 5, 1000000000}}));
        assert(r.connected && r.total == 4000000000LL);               // overflows int
    }
    {
        // the worked example of the page (7 vertices, 11 edges): total 39, edges 2 6 8 1 5 10 in this order
        KruskalResult r = kruskal(7, E({{1, 2, 7}, {1, 4, 5}, {2, 3, 8}, {2, 4, 9}, {2, 5, 7}, {3, 5, 5}, {4, 5, 15},
                                        {4, 6, 6}, {5, 6, 8}, {5, 7, 9}, {6, 7, 11}}));
        assert(r.connected && r.total == 39);
        assert((r.chosen == vector<int>{1, 5, 7, 0, 4, 9}));
    }
    mt19937_64 rng(12345);
    for (int it = 0; it < 4000; ++it) {
        int n = rng() % 6 + 1;
        int m = rng() % 10;
        vector<Edge> e;
        long long range = rng() % 3 == 0 ? 3 : 20;  // small range: many ties
        for (int i = 0; i < m; ++i)
            e.push_back({(int)(rng() % n) + 1, (int)(rng() % n) + 1, (long long)(rng() % (2 * range + 1)) - range, i});
        check(n, e);
    }
    cout << "kruskal: all tests passed\n";
    return 0;
}
