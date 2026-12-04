// Stress test for stoer-wagner-global-mincut.cpp: min_cut() against a brute force over every vertex subset on
// random graphs with up to 10 vertices (zero weights, parallel edges, self-loops, disconnected graphs), the side it
// returns must be a proper nonempty subset whose cut weight equals the value; calling min_cut() twice gives the same
// answer. Also: the worked example, the POJ 2914 samples, the counterexample of the page (an arbitrary order would
// answer 10), and n = 500 with weights up to 10^9 (two dense halves joined by a few known edges).
#define main template_demo_main
#include "stoer-wagner-global-mincut.cpp"
#undef main

#include <cassert>
#include <random>
#include <tuple>

using Edge = tuple<int, int, long long>;

long long cut_of(int n, const vector<Edge> &es, const vector<char> &in) {
    long long c = 0;
    for (auto [u, v, w] : es)
        if (in[u] != in[v]) c += w;
    (void)n;
    return c;
}

long long brute(int n, const vector<Edge> &es) {
    long long best = LLONG_MAX;
    for (int mask = 1; mask + 1 < (1 << n); ++mask) {
        vector<char> in(n + 1, 0);
        for (int v = 1; v <= n; ++v) in[v] = mask >> (v - 1) & 1;
        best = min(best, cut_of(n, es, in));
    }
    return best;
}

long long solve_and_check(int n, const vector<Edge> &es) {
    StoerWagner sw(n);
    for (auto [u, v, w] : es) sw.add_edge(u, v, w);
    auto [value, side] = sw.min_cut();
    assert(!side.empty() && static_cast<int>(side.size()) < n);
    vector<char> in(n + 1, 0);
    for (int v : side) {
        assert(1 <= v && v <= n && !in[v]);
        in[v] = 1;
    }
    assert(cut_of(n, es, in) == value);
    assert(sw.min_cut().first == value);
    return value;
}

int main() {
    mt19937_64 rng(4242);
    auto rnd = [&](long long lo, long long hi) { return lo + static_cast<long long>(rng() % (hi - lo + 1)); };
    for (int it = 0; it < 20000; ++it) {
        int n = static_cast<int>(rnd(2, it < 10000 ? 6 : 10));
        int m = static_cast<int>(rnd(0, n * (n - 1)));
        long long maxw = it % 3 == 0 ? 1 : it % 3 == 1 ? 5 : 1000000000;
        vector<Edge> es;
        for (int i = 0; i < m; ++i) es.emplace_back(rnd(1, n), rnd(1, n), rnd(0, maxw));
        long long want = brute(n, es);
        long long got = solve_and_check(n, es);
        if (want != got) {
            printf("mismatch n=%d want %lld got %lld\n", n, want, got);
            for (auto [u, v, w] : es) printf("%d %d %lld\n", u, v, w);
            return 1;
        }
    }
    // The worked example.
    vector<Edge> ex = {{1, 2, 2}, {1, 5, 3}, {2, 3, 3}, {2, 5, 2}, {2, 6, 2}, {3, 4, 4},
                       {3, 7, 2}, {4, 7, 2}, {4, 8, 2}, {5, 6, 3}, {6, 7, 1}, {7, 8, 3}};
    assert(solve_and_check(8, ex) == 4);
    // POJ 2914 samples (shifted to 1-based).
    assert(solve_and_check(3, {{1, 2, 1}, {2, 3, 1}, {3, 1, 1}}) == 2);
    assert(solve_and_check(4, {{1, 2, 1}, {2, 3, 1}, {3, 4, 1}}) == 1);
    vector<Edge> s3 = {{1, 2, 1}, {1, 3, 1}, {1, 4, 1}, {2, 3, 1}, {2, 4, 1}, {3, 4, 1}, {5, 6, 1},
                       {5, 7, 1}, {5, 8, 1}, {6, 7, 1}, {6, 8, 1}, {7, 8, 1}, {5, 1, 1}, {8, 4, 1}};
    assert(solve_and_check(8, s3) == 2);
    // Counterexample of the page: an index-order phase would merge 3 and 4 first and answer 10.
    assert(solve_and_check(4, {{1, 3, 10}, {2, 4, 10}, {3, 4, 1}}) == 1);
    // Disconnected and edgeless graphs.
    assert(solve_and_check(2, {}) == 0);
    assert(solve_and_check(5, {{1, 2, 7}, {3, 4, 9}, {4, 5, 1}}) == 0);
    // n = 500: two halves, each a dense graph with weights near 10^9, joined by 5 edges of weight 10^9 - 1.
    {
        int n = 500;
        vector<Edge> es;
        for (int u = 1; u <= n; ++u)
            for (int v = u + 1; v <= n; ++v)
                if ((u <= 250) == (v <= 250)) es.emplace_back(u, v, 1000000000);
        for (int k = 0; k < 5; ++k) es.emplace_back(static_cast<int>(rnd(1, 250)), static_cast<int>(rnd(251, 500)), 999999999);
        StoerWagner sw(n);
        for (auto [u, v, w] : es) sw.add_edge(u, v, w);
        auto [value, side] = sw.min_cut();
        assert(value == 5LL * 999999999);
        assert(side.size() == 250);
    }
    printf("stoer-wagner: all tests passed\n");
    return 0;
}
