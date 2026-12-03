// Tests for max-independent-set.cpp:
//  1. max_independent_set returns an independent set of maximum size (brute force over all subsets, n <= 16,
//     densities from empty to complete), also for n = 64;
//  2. max_clique and min_vertex_cover against their own brute forces; |cover| = n - |MIS| and it covers every edge;
//  3. the 3-SAT -> independent set reduction, both directions: a random 3-CNF is satisfiable iff the graph has
//     an independent set of size m, and the independent set found gives a satisfying assignment;
//  4. the reduction rules: a path or a forest is solved without branching (one call).
#define main template_demo_main
#include "max-independent-set.cpp"
#undef main

#include <cassert>
#include <random>

static mt19937_64 trng(20261203);

bool independent(const vector<u64> &adj, u64 s) {
    for (u64 c = s; c; c &= c - 1)
        if (adj[__builtin_ctzll(c)] & s) return false;
    return true;
}

vector<u64> random_graph(int n, int pct) {
    vector<u64> adj(n, 0);
    for (int u = 0; u < n; ++u)
        for (int v = u + 1; v < n; ++v)
            if ((int)(trng() % 100) < pct) adj[u] |= 1ULL << v, adj[v] |= 1ULL << u;
    return adj;
}

int main() {
    // 1 and 2.
    for (int t = 0; t < 3000; ++t) {
        int n = 1 + (int)(trng() % 16), pct = (int)(trng() % 101);
        vector<u64> adj = random_graph(n, pct);
        int bestI = 0, bestC = 0, bestV = n;
        for (u64 s = 0; s < (1ULL << n); ++s) {
            int k = __builtin_popcountll(s);
            if (independent(adj, s)) bestI = max(bestI, k);
            bool clique = true, cover = true;
            for (int u = 0; u < n; ++u)
                for (int v = u + 1; v < n; ++v) {
                    bool e = adj[u] >> v & 1, in = (s >> u & 1) && (s >> v & 1);
                    if (in && !e) clique = false;
                    if (e && !(s >> u & 1) && !(s >> v & 1)) cover = false;
                }
            if (clique) bestC = max(bestC, k);
            if (cover) bestV = min(bestV, k);
        }
        u64 I = max_independent_set(adj), C = max_clique(adj), V = min_vertex_cover(adj);
        assert(independent(adj, I) && __builtin_popcountll(I) == bestI);
        assert(__builtin_popcountll(C) == bestC);
        for (u64 c = C; c; c &= c - 1) {                     // every two vertices of C are adjacent
            int v = __builtin_ctzll(c);
            assert((C & ~(1ULL << v) & ~adj[v]) == 0);
        }
        assert(__builtin_popcountll(V) == bestV && bestV == n - bestI);
        for (int u = 0; u < n; ++u) assert((V >> u & 1) || (adj[u] & ~V) == 0);   // every edge has an end in V
    }
    {
        vector<u64> empty64(64, 0);
        assert(max_independent_set(empty64) == ~0ULL);
        vector<u64> big = random_graph(40, 50);
        assert(independent(big, max_independent_set(big)));
    }
    // 3. 3-SAT -> independent set, both directions.
    for (int t = 0; t < 2000; ++t) {
        int vars = 1 + (int)(trng() % 5), m = 1 + (int)(trng() % 6);
        vector<array<int, 3>> f(m);
        for (auto &c : f)
            for (int &lit : c) lit = (1 + (int)(trng() % vars)) * (trng() % 2 ? 1 : -1);
        bool sat = false;
        for (int a = 0; a < (1 << vars) && !sat; ++a) {
            bool ok = true;
            for (auto &c : f) {
                bool cs = false;
                for (int lit : c) cs |= ((a >> (abs(lit) - 1)) & 1) == (lit > 0);
                ok &= cs;
            }
            sat = ok;
        }
        vector<u64> g = sat3_to_graph(f);
        u64 I = max_independent_set(g);
        assert(sat == (__builtin_popcountll(I) == m));
        if (sat) {   // recover an assignment from the chosen literals: one per clause, never x and not x
            int val[6] = {0, 0, 0, 0, 0, 0};   // 0 unset, 1 true, -1 false
            for (u64 c = I; c; c &= c - 1) {
                int a = __builtin_ctzll(c), lit = f[a / 3][a % 3];
                assert(val[abs(lit)] != (lit > 0 ? -1 : 1));
                val[abs(lit)] = lit > 0 ? 1 : -1;
            }
            for (auto &c : f) {
                bool cs = false;
                for (int lit : c) cs |= val[abs(lit)] == (lit > 0 ? 1 : -1);
                assert(cs);
            }
        }
    }
    // 4. paths and forests need no branching.
    {
        vector<u64> path(40, 0);
        for (int v = 0; v + 1 < 40; ++v) path[v] |= 1ULL << (v + 1), path[v + 1] |= 1ULL << v;
        MisSolver s(path);
        s.rec((1ULL << 40) - 1, 0);
        assert(s.calls == 1 && __builtin_popcountll(s.best) == 20);
    }
    puts("max-independent-set: all tests passed");
    return 0;
}
