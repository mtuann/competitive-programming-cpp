// Stress test: Hopcroft-Karp vs a brute force and vs Kuhn, left 1..nl, right 1..nr.
// Claims checked: (1) match_l / match_r are inverse and every matched pair is an edge; (2) the size equals the brute-force
// maximum on small graphs and Kuhn's size on larger ones; (3) the number of phases is at most 2 * sqrt(nl + nr) + 2
// (the phase bound proved on the page); (4) 10^5 + 10^5 vertices with 2 * 10^5 edges (Library Checker limits) run fast.
#define main template_demo_main
#include "hopcroft-karp.cpp"
#undef main
#define main kuhn_demo_main
#include "kuhn-matching.cpp"
#undef main

#include <cassert>
#include <cmath>
#include <random>
#include <set>

static mt19937_64 rng(2129);
static int rnd(int lo, int hi) { return lo + static_cast<int>(rng() % static_cast<unsigned long long>(hi - lo + 1)); }

static int brute(int nl, int nr, const vector<pair<int, int>> &e) {
    vector<int> dp(1 << nr, -1);
    dp[0] = 0;
    for (int u = 1; u <= nl; ++u) {
        vector<int> nd = dp;
        for (int mask = 0; mask < (1 << nr); ++mask) {
            if (dp[mask] < 0) continue;
            for (auto [a, v] : e)
                if (a == u && !(mask >> (v - 1) & 1)) nd[mask | 1 << (v - 1)] = max(nd[mask | 1 << (v - 1)], dp[mask] + 1);
        }
        dp = nd;
    }
    int best = 0;
    for (int x : dp) best = max(best, x);
    return best;
}

static int check(int nl, int nr, const vector<pair<int, int>> &e, int expected) {
    HopcroftKarp hk(nl, nr);
    for (auto [u, v] : e) hk.add_edge(u, v);
    int size = 0, phases = 0;
    while (hk.bfs()) {
        ++phases;
        for (int u = 1; u <= nl; ++u)
            if (hk.match_l[u] == 0 && hk.dfs(u)) ++size;
    }
    assert(phases <= 2 * sqrt(double(nl + nr)) + 2);
    set<pair<int, int>> es(e.begin(), e.end());
    int cnt = 0;
    for (int u = 1; u <= nl; ++u)
        if (hk.match_l[u]) {
            ++cnt;
            assert(hk.match_r[hk.match_l[u]] == u && es.count({u, hk.match_l[u]}));
        }
    assert(cnt == size);
    if (expected >= 0) assert(size == expected);
    return size;
}

int main() {
    assert(check(4, 4, {{1, 1}, {1, 2}, {2, 1}, {3, 2}, {3, 3}, {4, 3}}, 3) == 3);
    for (int it = 0; it < 3000; ++it) {
        int nl = rnd(1, 7), nr = rnd(1, 7), m = rnd(0, 14);
        vector<pair<int, int>> e;
        for (int i = 0; i < m; ++i) e.push_back({rnd(1, nl), rnd(1, nr)});
        check(nl, nr, e, brute(nl, nr, e));
    }
    for (int it = 0; it < 200; ++it) {
        int nl = rnd(1, 60), nr = rnd(1, 60), m = rnd(0, 300);
        vector<pair<int, int>> e;
        for (int i = 0; i < m; ++i) e.push_back({rnd(1, nl), rnd(1, nr)});
        Kuhn km(nl, nr);
        for (auto [u, v] : e) km.add_edge(u, v);
        check(nl, nr, e, km.max_matching());
    }
    {  // max_matching() itself, and the staircase (long augmenting paths)
        int n = 3000;
        HopcroftKarp hk(n, n);
        for (int i = 1; i <= n; ++i) {
            if (i > 1) hk.add_edge(i, i - 1);
            hk.add_edge(i, i);
        }
        assert(hk.max_matching() == n);
        assert(hk.max_matching() == n);  // a second call returns the full size, not the 0 new pairs
    }
    for (int it = 0; it < 1000; ++it) {  // edges in two batches, one max_matching() after each
        int nl = rnd(1, 7), nr = rnd(1, 7);
        HopcroftKarp hk(nl, nr);
        vector<pair<int, int>> e;
        for (int batch = 0; batch < 2; ++batch) {
            for (int i = rnd(0, 7); i > 0; --i) {
                e.push_back({rnd(1, nl), rnd(1, nr)});
                hk.add_edge(e.back().first, e.back().second);
            }
            assert(hk.max_matching() == brute(nl, nr, e));
        }
    }
    {
        int n = 100000, m = 200000;
        vector<pair<int, int>> e;
        for (int i = 0; i < m; ++i) e.push_back({rnd(1, n), rnd(1, n)});
        check(n, n, e, -1);
    }
    return 0;
}
