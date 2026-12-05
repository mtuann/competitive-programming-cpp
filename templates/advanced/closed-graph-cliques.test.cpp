// Stress test for closed-graph-cliques.cpp.
// (1) regrow_min_edges(c) for c = 2..7 equals the brute-force minimum over all edge subsets of K_c whose closure
//     ("add ab when a and b have two common neighbors", repeated) is K_c;
// (2) on random graphs with n <= 9 made closed by that rule, the listed cliques are exactly the maximal cliques with
//     >= 2 vertices reported by bron-kerbosch.cpp, and every edge lies in exactly one of them;
// (3) flower_cutting equals the brute force "largest edge subset whose removal regrows" when m <= 13;
// (4) the official sample (answer 2) and closed graphs at the limits n = 1000, m up to about 10^5 (time).
#define main bk_demo_main
#include "bron-kerbosch.cpp"
#undef main
#define main template_demo_main
#include "closed-graph-cliques.cpp"
#undef main

#include <algorithm>
#include <cassert>
#include <random>

static mt19937_64 rng(2026);
static int rnd(int lo, int hi) { return lo + static_cast<int>(rng() % static_cast<unsigned long long>(hi - lo + 1)); }

// closure of an adjacency matrix (vertices 0..n-1) under the growth rule
static vector<unsigned> closure(int n, vector<unsigned> adj) {
    for (bool grew = true; grew;) {
        grew = false;
        for (int a = 0; a < n; ++a)
            for (int b = a + 1; b < n; ++b)
                if (!(adj[a] >> b & 1) && __builtin_popcount(adj[a] & adj[b]) >= 2) {
                    adj[a] |= 1u << b, adj[b] |= 1u << a, grew = true;
                }
    }
    return adj;
}

static int brute_regrow(int c) {
    vector<pair<int, int>> e;
    for (int a = 0; a < c; ++a)
        for (int b = a + 1; b < c; ++b) e.push_back({a, b});
    int m = static_cast<int>(e.size()), best = m;
    vector<unsigned> full(c, 0);
    for (int a = 0; a < c; ++a) full[a] = ((1u << c) - 1) & ~(1u << a);
    for (int mask = 0; mask < (1 << m); ++mask) {
        int k = __builtin_popcount(mask);
        if (k >= best) continue;
        vector<unsigned> adj(c, 0);
        for (int i = 0; i < m; ++i)
            if (mask >> i & 1) adj[e[i].first] |= 1u << e[i].second, adj[e[i].second] |= 1u << e[i].first;
        if (closure(c, adj) == full) best = k;
    }
    return best;
}

int main() {
    for (int c = 2; c <= 7; ++c) assert(regrow_min_edges(c) == brute_regrow(c));

    {
        vector<pair<int, int>> sample = {{1, 2}, {1, 4}, {1, 5}, {2, 4}, {2, 5}, {3, 4}, {4, 5},
                                         {3, 6}, {4, 6}, {6, 7}, {6, 9}, {7, 9}, {8, 9}, {5, 8}};
        assert(flower_cutting(9, sample) == 2);
    }

    for (int iter = 0; iter < 3000; ++iter) {
        int n = rnd(1, 9), m0 = rnd(0, n + 2);
        vector<unsigned> adj(n, 0);
        for (int i = 0; i < m0; ++i) {
            int a = rnd(0, n - 1), b = rnd(0, n - 1);
            if (a != b) adj[a] |= 1u << b, adj[b] |= 1u << a;
        }
        adj = closure(n, adj);
        vector<pair<int, int>> edges;  // 1-based for the template, in random order
        for (int a = 0; a < n; ++a)
            for (int b = a + 1; b < n; ++b)
                if (adj[a] >> b & 1) edges.push_back({a + 1, b + 1});
        shuffle(edges.begin(), edges.end(), rng);
        auto got = closed_graph_cliques(n, edges);
        sort(got.begin(), got.end());

        vector<VSet> g(n);
        for (int a = 0; a < n; ++a)
            for (int b = 0; b < n; ++b)
                if (adj[a] >> b & 1) g[a].set(b);
        vector<vector<int>> want;
        bron_kerbosch(g, [&](const VSet &R) {
            vector<int> q;
            for (int v = 0; v < n; ++v)
                if (R.test(v)) q.push_back(v + 1);
            if (q.size() >= 2) want.push_back(q);
            return true;
        });
        sort(want.begin(), want.end());
        assert(got == want);
        for (auto [a, b] : edges) {  // each edge in exactly one listed clique
            int cnt = 0;
            for (auto &q : got) cnt += count(q.begin(), q.end(), a) && count(q.begin(), q.end(), b);
            assert(cnt == 1);
        }

        int m = static_cast<int>(edges.size());
        if (m <= 13) {
            int best = 0;
            for (int mask = 0; mask < (1 << m); ++mask) {
                int removed = __builtin_popcount(mask);
                if (removed <= best) continue;
                vector<unsigned> keep(n, 0);
                for (int i = 0; i < m; ++i)
                    if (!(mask >> i & 1)) {
                        int a = edges[i].first - 1, b = edges[i].second - 1;
                        keep[a] |= 1u << b, keep[b] |= 1u << a;
                    }
                if (closure(n, keep) == adj) best = removed;
            }
            assert(flower_cutting(n, edges) == best);
        }
    }

    {  // limits: vertex-disjoint cliques of sizes 1..45 (a closed graph), m about 10^5 at most
        int n = 1000, v = 1;
        vector<pair<int, int>> edges;
        long long expect = 0;
        for (int c = 2; v + c - 1 <= n && edges.size() + c * (c - 1) / 2 <= 100000; ++c) {
            for (int a = v; a < v + c; ++a)
                for (int b = a + 1; b < v + c; ++b) edges.push_back({a, b});
            expect += 1LL * c * (c - 1) / 2 - regrow_min_edges(c);
            v += c;
        }
        shuffle(edges.begin(), edges.end(), rng);
        assert(flower_cutting(n, edges) == expect);
        edges.clear();  // one clique on 447 vertices (99 681 edges) plus a star of triangles through vertex 1
        for (int a = 1; a <= 447; ++a)
            for (int b = a + 1; b <= 447; ++b) edges.push_back({a, b});
        for (int a = 448; a + 1 <= n; a += 2) edges.push_back({1, a}), edges.push_back({1, a + 1}), edges.push_back({a, a + 1});
        expect = 447LL * 446 / 2 - regrow_min_edges(447);  // each triangle needs all 3 of its edges
        assert(static_cast<int>(closed_graph_cliques(n, edges).size()) == 1 + (n - 447) / 2);
        assert(flower_cutting(n, edges) == expect);
    }
    puts("closed-graph-cliques: all tests passed");
    return 0;
}
