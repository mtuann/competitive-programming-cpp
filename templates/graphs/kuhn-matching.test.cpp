// Stress test: Kuhn's maximum matching and König's vertex cover vs a brute force, left 1..nl, right 1..nr.
// Claims checked: (1) match_l / match_r are inverse and every matched pair is an edge; (2) the size equals the brute-force
// maximum (DP over the left vertices with a bitmask of used right vertices); (3) vertex_cover() touches every edge and
// has exactly max_matching() vertices (König), so it is minimum; (4) the page's worked example gives 3 with one re-route;
// (5) max_matching() again, with and without new edges, returns the full size; (6) a staircase with nl = nr = 2000 (long augmenting paths) and a 500 x 500 random graph run fast.
#define main template_demo_main
#include "kuhn-matching.cpp"
#undef main

#include <algorithm>
#include <cassert>
#include <random>
#include <set>

static mt19937_64 rng(1696);
static int rnd(int lo, int hi) { return lo + static_cast<int>(rng() % static_cast<unsigned long long>(hi - lo + 1)); }

static int brute(int nl, int nr, const vector<pair<int, int>> &e) {
    vector<vector<int>> adj(nl + 1);
    for (auto [u, v] : e) adj[u].push_back(v);
    vector<int> dp(1 << nr, -1);  // dp over masks of used right vertices, filled row by row
    dp[0] = 0;
    for (int u = 1; u <= nl; ++u) {
        vector<int> nd = dp;
        for (int mask = 0; mask < (1 << nr); ++mask) {
            if (dp[mask] < 0) continue;
            for (int v : adj[u])
                if (!(mask >> (v - 1) & 1)) nd[mask | 1 << (v - 1)] = max(nd[mask | 1 << (v - 1)], dp[mask] + 1);
        }
        dp = nd;
    }
    return *max_element(dp.begin(), dp.end());
}

static int check(int nl, int nr, const vector<pair<int, int>> &e, bool with_brute) {
    Kuhn km(nl, nr);
    set<pair<int, int>> es(e.begin(), e.end());
    for (auto [u, v] : e) km.add_edge(u, v);
    int size = km.max_matching();
    int cnt = 0;
    for (int u = 1; u <= nl; ++u)
        if (km.match_l[u]) {
            ++cnt;
            assert(km.match_r[km.match_l[u]] == u);
            assert(es.count({u, km.match_l[u]}));
        }
    for (int v = 1; v <= nr; ++v)
        if (km.match_r[v]) assert(km.match_l[km.match_r[v]] == v);
    assert(cnt == size);
    auto [cl, cr] = km.vertex_cover();
    assert(static_cast<int>(cl.size() + cr.size()) == size);
    vector<char> inl(nl + 1, 0), inr(nr + 1, 0);
    for (int u : cl) inl[u] = 1;
    for (int v : cr) inr[v] = 1;
    for (auto [u, v] : e) assert(inl[u] || inr[v]);
    if (with_brute) assert(size == brute(nl, nr, e));
    return size;
}

int main() {
    // the worked example of the page: boys 1..4, girls 1..4
    assert(check(4, 4, {{1, 4}, {2, 4}, {2, 3}, {2, 2}, {3, 3}, {3, 1}, {4, 4}}, true) == 3);
    for (int it = 0; it < 3000; ++it) {
        int nl = rnd(1, 7), nr = rnd(1, 7), m = rnd(0, 14);
        vector<pair<int, int>> e;
        for (int i = 0; i < m; ++i) e.push_back({rnd(1, nl), rnd(1, nr)});
        check(nl, nr, e, true);
    }
    for (int it = 0; it < 2000; ++it) {  // edges arrive in three batches, one call after each batch and one more
        int nl = rnd(1, 7), nr = rnd(1, 7);
        Kuhn km(nl, nr);
        vector<pair<int, int>> e;
        for (int batch = 0; batch < 3; ++batch) {
            for (int i = rnd(0, 5); i > 0; --i) {
                e.push_back({rnd(1, nl), rnd(1, nr)});
                km.add_edge(e.back().first, e.back().second);
            }
            int expected = brute(nl, nr, e);
            assert(km.max_matching() == expected);
            assert(km.max_matching() == expected);
            auto [cl, cr] = km.vertex_cover();
            assert(static_cast<int>(cl.size() + cr.size()) == expected);
        }
    }
    {  // staircase: left i likes right i - 1 first, then right i: search i walks down the whole prefix first
        int n = 2000;
        vector<pair<int, int>> e;
        for (int i = 1; i <= n; ++i) {
            if (i > 1) e.push_back({i, i - 1});
            e.push_back({i, i});
        }
        assert(check(n, n, e, false) == n);
    }
    {
        int n = 500;
        vector<pair<int, int>> e;
        for (int i = 0; i < 1000; ++i) e.push_back({rnd(1, n), rnd(1, n)});
        check(n, n, e, false);
    }
    return 0;
}
