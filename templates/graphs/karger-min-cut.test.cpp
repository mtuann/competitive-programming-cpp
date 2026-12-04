// Stress test for karger-min-cut.cpp: on random graphs with up to 8 vertices (weights 0..9, parallel edges,
// self-loops, disconnected graphs) the best of 600 trials must equal the brute-force minimum over every vertex subset,
// and the returned side must be a proper nonempty set containing vertex 1 with exactly that cut weight. One trial
// succeeds with probability at least 2 / (8 * 7) = 1/28, so 600 trials fail with probability below e^-21 per graph
// (the seed is fixed, so the run is reproducible). Also: the measured success rate of a single trial on a cycle of
// n = 8 vertices (every pair of edges is a minimum cut, success = 1), on the worked example (at least the bound),
// and on a weighted graph where only weight-proportional contraction succeeds often.
#define main template_demo_main
#include "karger-min-cut.cpp"
#undef main

#include <cassert>
#include <climits>

using Edge = tuple<int, int, long long>;

long long cut_of(const vector<Edge> &es, const vector<char> &in) {
    long long c = 0;
    for (auto [u, v, w] : es)
        if (in[u] != in[v]) c += w;
    return c;
}

long long brute(int n, const vector<Edge> &es) {
    long long best = LLONG_MAX;
    for (int mask = 1; mask + 1 < (1 << n); ++mask) {
        vector<char> in(n + 1, 0);
        for (int v = 1; v <= n; ++v) in[v] = mask >> (v - 1) & 1;
        best = min(best, cut_of(es, in));
    }
    return best;
}

int main() {
    mt19937_64 rng(99);
    auto rnd = [&](long long lo, long long hi) { return lo + static_cast<long long>(rng() % (hi - lo + 1)); };
    for (int it = 0; it < 1500; ++it) {
        int n = static_cast<int>(rnd(2, 8));
        int m = static_cast<int>(rnd(0, 2 * n));
        vector<Edge> es;
        KargerMinCut km(n);
        for (int i = 0; i < m; ++i) {
            es.emplace_back(rnd(1, n), rnd(1, n), rnd(0, 9));
            km.add_edge(get<0>(es.back()), get<1>(es.back()), get<2>(es.back()));
        }
        auto [value, side] = km.min_cut(600);
        assert(value == brute(n, es));
        vector<char> in(n + 1, 0);
        for (int v : side) in[v] = 1;
        assert(in[1] && static_cast<int>(side.size()) < n);
        assert(cut_of(es, in) == value);
    }
    // Single-trial success rates.
    {
        KargerMinCut km(8);
        for (int v = 1; v <= 8; ++v) km.add_edge(v, v % 8 + 1, 1);
        for (int t = 0; t < 200; ++t) assert(km.trial().first == 2);
    }
    {
        int es[12][3] = {{1, 2, 2}, {1, 5, 3}, {2, 3, 3}, {2, 5, 2}, {2, 6, 2}, {3, 4, 4},
                         {3, 7, 2}, {4, 7, 2}, {4, 8, 2}, {5, 6, 3}, {6, 7, 1}, {7, 8, 3}};
        KargerMinCut km(8);
        for (auto &e : es) km.add_edge(e[0], e[1], e[2]);
        int hits = 0, trials = 20000;
        for (int t = 0; t < trials; ++t) hits += km.trial().first == 4;
        double rate = static_cast<double>(hits) / trials;
        printf("worked example: single-trial success rate %.3f (bound 1/28 = %.3f)\n", rate, 1.0 / 28);
        assert(rate >= 1.0 / 28);
    }
    {
        // Weights matter: two paths of weight-100 edges, 1..4 and 5..8, joined by all 16 cross edges of weight 1.
        // The minimum cut (16) is the cross edges. Contracting by weight seldom picks a cross edge (the
        // success rate is about 0.69); picking edges uniformly (16 of 22 are cross edges) almost always does.
        KargerMinCut km(8);
        for (int v = 1; v <= 3; ++v) km.add_edge(v, v + 1, 100), km.add_edge(v + 4, v + 5, 100);
        for (int a = 1; a <= 4; ++a)
            for (int b = 5; b <= 8; ++b) km.add_edge(a, b, 1);
        int hits = 0, trials = 4000;
        for (int t = 0; t < trials; ++t) hits += km.trial().first == 16;
        double rate = static_cast<double>(hits) / trials;
        printf("two paths: single-trial success rate %.3f\n", rate);
        assert(rate >= 0.5);
    }
    printf("karger: all tests passed\n");
    return 0;
}
