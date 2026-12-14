// Stress test for gomory-hu-tree.cpp on random graphs with up to 7 vertices (capacities 0..4, parallel edges,
// self-loops, disconnected graphs):
//   1. min_cut(u, v) equals the brute-force minimum u-v cut (every vertex subset) for every pair;
//   2. the cut-tree property: removing the tree edge v - parent[v] splits the vertices into two parts whose cut weight
//      in the graph is exactly weight[v];
//   3. parent[] is a tree rooted at 1.
// Also: the worked example (the 6-vertex example of the Wikipedia article), the star where reparenting only later vertices breaks
// property 2, and a 400-vertex graph (time and long long capacities).
#define main template_demo_main
#include "gomory-hu-tree.cpp"
#undef main

#include <cassert>
#include <random>
#include <tuple>

using Edge = tuple<int, int, long long>;

long long cut_of(const vector<Edge> &es, const vector<char> &in) {
    long long c = 0;
    for (auto [u, v, w] : es)
        if (in[u] != in[v]) c += w;
    return c;
}

long long brute_st(int n, const vector<Edge> &es, int s, int t) {
    long long best = LLONG_MAX;
    for (int mask = 0; mask < (1 << n); ++mask) {
        if (!(mask >> (s - 1) & 1) || (mask >> (t - 1) & 1)) continue;
        vector<char> in(n + 1, 0);
        for (int v = 1; v <= n; ++v) in[v] = mask >> (v - 1) & 1;
        best = min(best, cut_of(es, in));
    }
    return best;
}

// The part of the tree on v's side of the edge v - parent[v].
vector<char> subtree_side(const GomoryHu &gh, int v) {
    int n = gh.n;
    vector<char> in(n + 1, 0);
    for (int x = 1; x <= n; ++x) {
        int y = x;
        while (y != 0 && y != v) y = gh.parent[y];
        in[x] = y == v;
    }
    return in;
}

void check(int n, const vector<Edge> &es) {
    GomoryHu gh(n);
    for (auto [u, v, w] : es) gh.add_edge(u, v, w);
    gh.build();
    assert(gh.parent[1] == 0);
    for (int v = 2; v <= n; ++v) {
        int y = v, steps = 0;
        while (y != 1) y = gh.parent[y], ++steps, assert(steps <= n && y != 0);
        assert(cut_of(es, subtree_side(gh, v)) == gh.weight[v]);
    }
    for (int a = 1; a <= n; ++a)
        for (int b = a + 1; b <= n; ++b) assert(gh.min_cut(a, b) == brute_st(n, es, a, b));
}

int main() {
    mt19937_64 rng(343);
    auto rnd = [&](long long lo, long long hi) { return lo + static_cast<long long>(rng() % (hi - lo + 1)); };
    for (int it = 0; it < 6000; ++it) {
        int n = static_cast<int>(rnd(1, 7));
        int m = static_cast<int>(rnd(0, 2 * n));
        vector<Edge> es;
        for (int i = 0; i < m; ++i) es.emplace_back(rnd(1, n), rnd(1, n), rnd(0, 4));
        check(n, es);
    }
    // Worked example: the tree 1-3 (8), 3-5 (6), 5-2 (7), 2-4 (6), 4-6 (8).
    vector<Edge> ex = {{1, 2, 1}, {1, 3, 7}, {2, 3, 1}, {2, 4, 3}, {2, 5, 2}, {3, 5, 4}, {4, 5, 1}, {4, 6, 6}, {5, 6, 2}};
    check(6, ex);
    {
        GomoryHu gh(6);
        for (auto [u, v, w] : ex) gh.add_edge(u, v, w);
        gh.build();
        vector<int> par = {0, 0, 5, 1, 2, 3, 4};
        vector<long long> wt = {0, 0, 7, 8, 6, 6, 8};
        for (int v = 2; v <= 6; ++v) assert(gh.parent[v] == par[v] && gh.weight[v] == wt[v]);
    }
    // The star 1-4, 2-4, 3-4 (weight 1): the tree must be the star itself (2 and 3 move under 4 when s = 4).
    {
        vector<Edge> star = {{3, 4, 1}, {1, 4, 1}, {4, 2, 1}};
        check(4, star);
        GomoryHu gh(4);
        for (auto [u, v, w] : star) gh.add_edge(u, v, w);
        gh.build();
        assert(gh.parent[2] == 4 && gh.parent[3] == 4 && gh.parent[4] == 1);
    }
    // 400 vertices: a cycle with capacities near 10^12 plus 2000 random chords.
    {
        int n = 400;
        GomoryHu gh(n);
        for (int v = 1; v <= n; ++v) gh.add_edge(v, v % n + 1, 1000000000000LL);
        for (int k = 0; k < 2000; ++k) gh.add_edge(static_cast<int>(rnd(1, n)), static_cast<int>(rnd(1, n)), rnd(1, 1000000000000LL));
        gh.build();
        for (int v = 2; v <= n; ++v) assert(gh.weight[v] >= 2000000000000LL);
    }
    printf("gomory-hu: all tests passed\n");
    return 0;
}
