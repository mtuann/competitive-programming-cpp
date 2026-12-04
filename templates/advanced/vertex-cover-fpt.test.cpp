// Stress test for vertex-cover-fpt.cpp on small random graphs (n <= 9, repeated edges allowed):
//  1. vertex_cover_at_most_k answers "yes" exactly when the minimum vertex cover (brute force over all subsets)
//     has at most k vertices, and a returned set is a vertex cover with at most k distinct vertices;
//  2. buss_kernel: every forced vertex lies in EVERY vertex cover of size <= k (brute force), the kernel keeps at
//     most k'^2 edges, every kernel vertex has degree <= k', and a "no" from the kernel is a real "no";
//  3. the page's worked example: k = 3 forces vertex 1 and the search finds {1, 2, 6};
//  4. the duplicate-edge trap: edges 1-2 three times, 3-4, 2-5 with k = 2 has the cover {2, 3}.
#define main template_demo_main
#include "vertex-cover-fpt.cpp"
#undef main

#include <cassert>
#include <random>

mt19937_64 trng(20261203);
int rnd(int lo, int hi) { return lo + (int)(trng() % (unsigned long long)(hi - lo + 1)); }

bool covers(int mask, const vector<pair<int, int>>& e) {
    for (auto [u, v] : e)
        if (!(mask >> u & 1) && !(mask >> v & 1)) return false;
    return true;
}
int min_cover(int n, const vector<pair<int, int>>& e) {
    int best = n;
    for (int mask = 0; mask < (1 << (n + 1)); mask += 2)  // bit v = vertex v, vertices 1..n
        if (covers(mask, e)) best = min(best, __builtin_popcount(mask));
    return best;
}

int main() {
    // 3. worked example
    {
        vector<pair<int, int>> e = {{1, 2}, {1, 3}, {1, 4}, {1, 5}, {2, 3}, {4, 6}, {6, 7}};
        vector<pair<int, int>> ke = e;
        int k = 3;
        vector<int> forced;
        assert(buss_kernel(7, ke, k, forced));
        assert(forced == vector<int>({1}) && k == 2);
        assert((ke == vector<pair<int, int>>{{2, 3}, {4, 6}, {6, 7}}));
        auto c = vertex_cover_at_most_k(7, e, 3);
        assert((c && *c == vector<int>{1, 2, 6}));
        assert(!vertex_cover_at_most_k(7, e, 2));
    }
    // 4. duplicate edges
    {
        vector<pair<int, int>> e = {{1, 2}, {1, 2}, {2, 1}, {3, 4}, {2, 5}};
        auto c = vertex_cover_at_most_k(5, e, 2);
        assert(c && c->size() <= 2);
    }
    // 1-2. random graphs
    for (int it = 0; it < 30000; ++it) {
        int n = rnd(1, 9);
        int m = n == 1 ? 0 : rnd(0, 14);
        vector<pair<int, int>> e;
        for (int i = 0; i < m; ++i) {
            int u = rnd(1, n), v = rnd(1, n);
            if (u == v) continue;
            e.push_back({u, v});
            if (rnd(0, 5) == 0) e.push_back({v, u});  // a repeated edge
        }
        int k = rnd(0, n);
        int opt = min_cover(n, e);
        auto c = vertex_cover_at_most_k(n, e, k);
        assert((bool)c == (opt <= k));
        if (c) {
            int mask = 0;
            for (int v : *c) {
                assert(1 <= v && v <= n && !(mask >> v & 1));
                mask |= 1 << v;
            }
            assert((int)c->size() <= k && covers(mask, e));
        }
        vector<pair<int, int>> ke = e;
        int kk = k;
        vector<int> forced;
        bool ok = buss_kernel(n, ke, kk, forced);
        if (!ok) assert(opt > k);
        if (ok) {
            assert((int)ke.size() <= kk * kk && kk + (int)forced.size() == k);
            vector<int> deg(n + 1);
            for (auto [u, v] : ke) ++deg[u], ++deg[v];
            for (int v = 1; v <= n; ++v) assert(deg[v] <= kk);
            for (int f : forced)                       // f is in every cover of size <= k
                for (int mask = 0; mask < (1 << (n + 1)); mask += 2)
                    if (__builtin_popcount(mask) <= k && covers(mask, e)) assert(mask >> f & 1);
        }
    }
    puts("vertex-cover-fpt: all tests passed");
    return 0;
}
