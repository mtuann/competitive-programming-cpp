// Stress test: Dinic max_flow against a brute-force minimum cut (every vertex set S with s in S, t not in S) on
// random directed networks (parallel edges, self-loops, zero and 10^9 capacities, antiparallel pairs), the page's
// worked example (flow 3, cut edges 1->2 and 5->4), and min_cut_side: s inside, t outside, and the capacity of the
// edges leaving the side equals the flow (so the side is a minimum cut).
#define main template_demo_main
#include "dinic.cpp"
#undef main

#include <array>
#include <cassert>
#include <random>

int main() {
    mt19937_64 rng(2026);
    auto rnd = [&](long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); };

    {  // worked example on the topic page, vertices 1..6
        Dinic d(7);
        vector<array<int, 3>> es = {{1, 2, 2}, {1, 5, 3}, {2, 4, 2}, {2, 3, 1}, {3, 6, 3}, {4, 6, 2}, {5, 4, 1}};
        for (auto [u, v, c] : es) d.add_edge(u, v, c);
        assert(d.max_flow(1, 6) == 3);
        vector<bool> side = d.min_cut_side(1);
        assert((side == vector<bool>{false, true, false, false, false, true, false}));
    }

    for (int it = 0; it < 4000; ++it) {
        int n = (int)rnd(2, 9), m = (int)rnd(0, 22);
        int s = (int)rnd(0, n - 1), t = (int)rnd(0, n - 2);
        if (t >= s) ++t;
        long long cmax = it % 3 == 0 ? 1000000000LL : (it % 3 == 1 ? 1 : 9);
        Dinic d(n);
        vector<array<long long, 3>> es;
        for (int e = 0; e < m; ++e) {
            int u = (int)rnd(0, n - 1), v = (int)rnd(0, n - 1);
            long long c = rnd(0, cmax);
            es.push_back({u, v, c});
            d.add_edge(u, v, c);
            if (rnd(0, 3) == 0) {  // undirected edge = two directed edges
                es.push_back({v, u, c});
                d.add_edge(v, u, c);
            }
        }
        long long want = -1;
        for (int mask = 0; mask < (1 << n); ++mask) {
            if (!(mask >> s & 1) || (mask >> t & 1)) continue;
            long long cut = 0;
            for (auto [u, v, c] : es)
                if ((mask >> u & 1) && !(mask >> v & 1)) cut += c;
            if (want < 0 || cut < want) want = cut;
        }
        long long flow = d.max_flow(s, t);
        assert(flow == want);
        vector<bool> side = d.min_cut_side(s);
        assert(side[s] && !side[t]);
        long long cut = 0;
        for (auto [u, v, c] : es)
            if (side[u] && !side[v]) cut += c;
        assert(cut == flow);
    }

    {  // a long chain and a big complete layer: values beyond 32 bits
        int n = 200;
        Dinic d(n + 1);
        for (int v = 2; v < n; ++v) d.add_edge(1, v, 1000000000LL), d.add_edge(v, n, 1000000000LL);
        assert(d.max_flow(1, n) == 198LL * 1000000000LL);
    }
    return 0;
}
