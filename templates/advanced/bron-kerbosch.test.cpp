// Tests for bron-kerbosch.cpp:
//  1. the reported cliques are exactly the maximal cliques found by brute force over all subsets (n <= 13,
//     densities 0..100%), each reported once;
//  2. max_clique has the brute-force maximum size and is a clique;
//  3. Moon-Moser graphs (complete multipartite with parts of size 3, plus one part of size 2 or 4) have exactly
//     3^(n/3), 2 * 3^((n-2)/3), 4 * 3^((n-4)/3) maximal cliques; random graphs never exceed the bound;
//  4. the early stop: report returning false ends the enumeration at once;
//  5. vertices above 63 (the second word): a 128-vertex graph made of two disjoint halves.
#define main template_demo_main
#include "bron-kerbosch.cpp"
#undef main

#include <algorithm>
#include <cassert>
#include <cmath>
#include <random>
#include <set>

static mt19937_64 trng(20261204);

vector<VSet> random_graph(int n, int pct) {
    vector<VSet> adj(n);
    for (int u = 0; u < n; ++u)
        for (int v = u + 1; v < n; ++v)
            if ((int)(trng() % 100) < pct) adj[u].set(v), adj[v].set(u);
    return adj;
}
u64 low_mask(const VSet &s) { return s.w[0]; }           // n <= 64 in the brute-force tests

bool is_clique(const vector<VSet> &adj, u64 s) {
    for (u64 c = s; c; c &= c - 1) {
        int v = __builtin_ctzll(c);
        if ((s & ~(1ULL << v) & ~adj[v].w[0]) != 0) return false;
    }
    return true;
}
long long moon_moser_bound(int n) {
    long long p = 1;
    if (n % 3 == 0) for (int i = 0; i < n / 3; ++i) p *= 3;
    if (n % 3 == 1) { p = n == 1 ? 1 : 4; for (int i = 0; i < (n - 4) / 3; ++i) p *= 3; }
    if (n % 3 == 2) { p = 2; for (int i = 0; i < (n - 2) / 3; ++i) p *= 3; }
    return p;
}

int main() {
    // 1 and 2.
    for (int t = 0; t < 2000; ++t) {
        int n = 1 + (int)(trng() % 13);
        vector<VSet> adj = random_graph(n, (int)(trng() % 101));
        set<u64> want;
        int best = 0;
        for (u64 s = 1; s < (1ULL << n); ++s) {
            if (!is_clique(adj, s)) continue;
            best = max(best, __builtin_popcountll(s));
            bool maximal = true;
            for (int v = 0; v < n && maximal; ++v)
                if (!(s >> v & 1) && is_clique(adj, s | 1ULL << v)) maximal = false;
            if (maximal) want.insert(s);
        }
        vector<u64> got;
        bron_kerbosch(adj, [&](const VSet &R) {
            got.push_back(low_mask(R));
            return true;
        });
        sort(got.begin(), got.end());
        assert(adjacent_find(got.begin(), got.end()) == got.end());           // each clique once
        assert(set<u64>(got.begin(), got.end()) == want);
        assert((long long)got.size() <= moon_moser_bound(n));
        VSet mc = max_clique(adj);
        assert(mc.count() == best && is_clique(adj, low_mask(mc)));
    }
    // 3. Moon-Moser graphs reach the bound.
    for (int n = 2; n <= 30; ++n) {
        vector<int> part(n);
        int parts = n % 3 == 0 ? n / 3 : n % 3 == 1 ? (n - 4) / 3 + 1 : (n - 2) / 3 + 1;
        for (int v = 0; v < n; ++v) part[v] = n % 3 == 1 && v >= n - 4 ? parts - 1 : n % 3 == 2 && v >= n - 2 ? parts - 1 : v / 3;
        vector<VSet> adj(n);
        for (int u = 0; u < n; ++u)
            for (int v = 0; v < n; ++v)
                if (u != v && part[u] != part[v]) adj[u].set(v);
        long long cnt = 0;
        bron_kerbosch(adj, [&](const VSet &R) {
            assert(R.count() == parts);
            ++cnt;
            return true;
        });
        if (n >= 2) assert(cnt == moon_moser_bound(n));
    }
    // 4. early stop.
    {
        vector<VSet> adj(15);                            // no edges: 15 maximal cliques {v}
        int seen = 0;
        bool finished = bron_kerbosch(adj, [&](const VSet &) { return ++seen < 3; });
        assert(!finished && seen == 3);
    }
    // 5. two words.
    {
        int n = 128;
        vector<VSet> adj(n);
        for (int u = 0; u < n; ++u)
            for (int v = 0; v < n; ++v)
                if (u != v && (u < 64) == (v < 64)) adj[u].set(v);
        long long cnt = 0;
        bron_kerbosch(adj, [&](const VSet &R) {
            assert(R.count() == 64);
            ++cnt;
            return true;
        });
        assert(cnt == 2 && max_clique(adj).count() == 64);
        adj[127].reset(126), adj[126].reset(127);        // the second clique splits into two
        cnt = 0;
        bron_kerbosch(adj, [&](const VSet &) { return ++cnt, true; });
        assert(cnt == 3 && max_clique(adj).count() == 64);
    }
    puts("bron-kerbosch: all tests passed");
    return 0;
}
