// Stress test: PushRelabel max_flow (highest label + gap heuristic) against a brute-force minimum cut (every vertex
// set S with s in S, t not in S) on random directed networks with parallel edges, self-loops, zero capacities,
// antiparallel pairs and capacities up to 10^9; also against Dinic (dinic.cpp) on bigger random networks.
#define main template_demo_main
#include "push-relabel-max-flow.cpp"
#undef main
#define main dinic_demo_main
#include "dinic.cpp"
#undef main

#include <array>
#include <cassert>
#include <random>

int main() {
    mt19937_64 rng(2027);
    auto rnd = [&](long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); };

    {  // the topic page's worked example, vertices 1..6
        PushRelabel f(7);
        vector<array<int, 3>> es = {{1, 2, 2}, {1, 5, 3}, {2, 4, 2}, {2, 3, 1}, {3, 6, 3}, {4, 6, 2}, {5, 4, 1}};
        for (auto [u, v, c] : es) f.add_edge(u, v, c);
        assert(f.max_flow(1, 6) == 3);
    }

    for (int it = 0; it < 4000; ++it) {
        int n = (int)rnd(2, 9), m = (int)rnd(0, 22);
        int s = (int)rnd(0, n - 1), t = (int)rnd(0, n - 2);
        if (t >= s) ++t;
        long long cmax = it % 3 == 0 ? 1000000000LL : (it % 3 == 1 ? 1 : 9);
        PushRelabel f(n);
        vector<array<long long, 3>> es;
        for (int e = 0; e < m; ++e) {
            int u = (int)rnd(0, n - 1), v = (int)rnd(0, n - 1);
            long long c = rnd(0, cmax);
            es.push_back({u, v, c});
            f.add_edge(u, v, c);
        }
        long long want = -1;
        for (int mask = 0; mask < (1 << n); ++mask) {
            if (!(mask >> s & 1) || (mask >> t & 1)) continue;
            long long cut = 0;
            for (auto [u, v, c] : es)
                if ((mask >> u & 1) && !(mask >> v & 1)) cut += c;
            if (want < 0 || cut < want) want = cut;
        }
        assert(f.max_flow(s, t) == want);
    }

    for (int it = 0; it < 300; ++it) {  // bigger networks: compare with Dinic
        int n = (int)rnd(2, 60), m = (int)rnd(1, 400);
        PushRelabel f(n);
        Dinic d(n);
        for (int e = 0; e < m; ++e) {
            int u = (int)rnd(0, n - 1), v = (int)rnd(0, n - 1);
            long long c = rnd(0, it % 2 ? 3 : 1000000000LL);
            f.add_edge(u, v, c);
            d.add_edge(u, v, c);
        }
        assert(f.max_flow(0, n - 1) == d.max_flow(0, n - 1));
    }
    return 0;
}
