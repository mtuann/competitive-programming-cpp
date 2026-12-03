// Stress test: max_weight_closure against brute force over all subsets (random weights and random rule graphs,
// including cycles of rules and zero weights), the page's worked example, the reported set is closed and has the
// reported weight, min_cut_side gives a cut whose capacity equals the max flow, and Konig: a minimum vertex cover
// of a bipartite graph read from the min cut has the brute-force minimum size and covers every edge.
#define main template_demo_main
#include "max-weight-closure.cpp"
#undef main

#include <array>
#include <cassert>
#include <random>

int main() {
    mt19937_64 rng(2026);
    auto rnd = [&](long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); };

    {  // worked example
        vector<long long> w = {0, -4, 3, -2, 5, 1, 1};
        vector<pair<int, int>> needs;
        for (int i = 2; i <= 6; ++i)
            for (int d = 1; d < i; ++d)
                if (i % d == 0) needs.push_back({i, d});
        auto [best, chosen] = max_weight_closure(w, needs);
        assert(best == 5);
        assert((chosen == vector<bool>{false, true, true, false, true, true, false}));
    }

    for (int it = 0; it < 3000; ++it) {
        int n = (int)rnd(1, 12);
        vector<long long> w(n + 1);
        long long big = it % 3 == 0 ? 1000000000LL : 9;
        for (int i = 1; i <= n; ++i) w[i] = rnd(-big, big);
        vector<pair<int, int>> needs;
        int m = (int)rnd(0, 2 * n);
        for (int e = 0; e < m; ++e) needs.push_back({(int)rnd(1, n), (int)rnd(1, n)});  // self-loops and cycles allowed
        long long want = 0;
        for (int mask = 0; mask < (1 << n); ++mask) {
            bool ok = true;
            for (auto [i, j] : needs)
                if ((mask >> (i - 1) & 1) && !(mask >> (j - 1) & 1)) ok = false;
            if (!ok) continue;
            long long s = 0;
            for (int i = 1; i <= n; ++i)
                if (mask >> (i - 1) & 1) s += w[i];
            want = max(want, s);
        }
        auto [best, chosen] = max_weight_closure(w, needs);
        assert(best == want);
        long long s = 0;
        for (int i = 1; i <= n; ++i)
            if (chosen[i]) s += w[i];
        assert(s == best);
        for (auto [i, j] : needs) assert(!chosen[i] || chosen[j]);
    }

    for (int it = 0; it < 500; ++it) {  // the residual-BFS side is a minimum cut
        int n = (int)rnd(2, 9), m = (int)rnd(0, 20);
        Dinic d(n);
        vector<array<long long, 3>> edges;
        for (int e = 0; e < m; ++e) {
            int u = (int)rnd(0, n - 1), v = (int)rnd(0, n - 1);
            long long c = rnd(0, 9);
            edges.push_back({u, v, c});
            d.add_edge(u, v, c);
        }
        long long f = d.max_flow(0, n - 1);
        vector<bool> side = d.min_cut_side(0);
        assert(side[0] && !side[n - 1]);
        long long cut = 0;
        for (auto [u, v, c] : edges)
            if (side[u] && !side[v]) cut += c;
        assert(cut == f);
    }

    for (int it = 0; it < 500; ++it) {  // Konig: minimum vertex cover of a bipartite graph from a min cut
        int L = (int)rnd(1, 6), R = (int)rnd(1, 6), m = (int)rnd(0, 12);
        vector<pair<int, int>> edges;  // left 1..L, right 1..R
        for (int e = 0; e < m; ++e) edges.push_back({(int)rnd(1, L), (int)rnd(1, R)});
        int s = 0, t = L + R + 1;
        Dinic d(L + R + 2);
        for (int x = 1; x <= L; ++x) d.add_edge(s, x, 1);
        for (int y = 1; y <= R; ++y) d.add_edge(L + y, t, 1);
        for (auto [x, y] : edges) d.add_edge(x, L + y, L + R + 1);  // INF: never cut a graph edge
        long long matching = d.max_flow(s, t);
        vector<bool> side = d.min_cut_side(s);
        int cover = 0;
        for (int x = 1; x <= L; ++x) cover += !side[x];      // left vertex on the sink side: s -> x is cut
        for (int y = 1; y <= R; ++y) cover += side[L + y];   // right vertex on the source side: y -> t is cut
        assert(cover == matching);
        for (auto [x, y] : edges) assert(!side[x] || side[L + y]);
        int want = L + R;
        for (int mask = 0; mask < (1 << (L + R)); ++mask) {
            bool ok = true;
            for (auto [x, y] : edges) ok = ok && ((mask >> (x - 1) & 1) || (mask >> (L + y - 1) & 1));
            if (ok) want = min(want, __builtin_popcount(mask));
        }
        assert(cover == want);
    }
    cout << "max-weight-closure: all tests passed\n";
    return 0;
}
