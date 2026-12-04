// Stress test: maximum matching size by the rank of a random Tutte matrix (vertices 1..n) vs exact methods.
// Claims checked: (1) small graphs (n <= 12): the size equals the brute-force maximum (DP over vertex masks) for every
// one of 3000 graphs and seeds; (2) n up to 150: the size equals Edmonds' blossom (templates/graphs/edmonds-blossom.cpp);
// (3) the result is never above the true maximum (one-sided error) and odd / even cases: two disjoint triangles (2),
// a perfect matching on the Petersen graph (5), no edges (0), self-loops ignored; (4) the error bound: over a small
// prime the method really can fail, and the failure rate stays below the Schwartz-Zippel bound n / (p - 1).
#define main tutte_demo_main
#include "tutte-matrix-matching.cpp"
#undef main
#define main blossom_demo_main
#include "edmonds-blossom.cpp"
#undef main

#include <cassert>

static mt19937_64 gen(6113);
static int rnd(int lo, int hi) { return lo + static_cast<int>(gen() % static_cast<unsigned long long>(hi - lo + 1)); }
using Edges = vector<pair<int, int>>;

static int brute(int n, const Edges &e) {
    vector<int> nb(n + 1, 0);
    for (auto [u, v] : e)
        if (u != v) nb[u] |= 1 << (v - 1), nb[v] |= 1 << (u - 1);
    vector<int> dp(1 << n, 0);
    for (int mask = 1; mask < (1 << n); ++mask) {
        int v = __builtin_ctz(mask), rest = mask & (mask - 1);
        dp[mask] = dp[rest];
        for (int w = nb[v + 1] & rest; w; w &= w - 1) dp[mask] = max(dp[mask], 1 + dp[rest & ~(w & -w)]);
    }
    return dp[(1 << n) - 1];
}

static Edges random_graph(int n, int percent) {
    Edges e;
    for (int u = 1; u <= n; ++u)
        for (int v = u + 1; v <= n; ++v)
            if (rnd(1, 100) <= percent) e.push_back({u, v});
    return e;
}

// The same rank computation over a tiny prime p, to see the one-sided error happen.
static int rank_half_mod(int n, const Edges &e, long long p) {
    vector<vector<long long>> t(n, vector<long long>(n, 0));
    for (auto [u, v] : e) {
        long long x = rnd(1, (int)p - 1);
        t[u - 1][v - 1] = x, t[v - 1][u - 1] = p - x;
    }
    int r = 0;
    for (int c = 0; c < n && r < n; ++c) {
        int s = r;
        while (s < n && !t[s][c]) ++s;
        if (s == n) continue;
        swap(t[s], t[r]);
        long long inv = 1;
        for (long long b = t[r][c], k = p - 2; k; k >>= 1, b = b * b % p)
            if (k & 1) inv = inv * b % p;
        for (int i = r + 1; i < n; ++i)
            if (t[i][c]) {
                long long f = t[i][c] * inv % p;
                for (int j = c; j < n; ++j) t[i][j] = ((t[i][j] - f * t[r][j]) % p + p) % p;
            }
        ++r;
    }
    return r / 2;
}

int main() {
    assert(tutte_matching_size(1, {}, 1) == 0);
    assert(tutte_matching_size(4, {{1, 1}, {3, 3}}, 2) == 0);
    assert(tutte_matching_size(6, {{1, 2}, {2, 3}, {3, 1}, {4, 5}, {5, 6}, {6, 4}}, 3) == 2);  // a symmetric matrix gives 3
    Edges pet;
    for (int i = 0; i < 5; ++i) pet.push_back({i + 1, (i + 1) % 5 + 1}), pet.push_back({i + 1, i + 6}), pet.push_back({i + 6, (i + 2) % 5 + 6});
    assert(tutte_matching_size(10, pet, 4) == 5);

    for (int it = 0; it < 3000; ++it) {
        int n = rnd(1, 12);
        Edges e = random_graph(n, rnd(5, 70));
        assert(tutte_matching_size(n, e, gen()) == brute(n, e));
    }
    for (int it = 0; it < 60; ++it) {
        int n = rnd(20, 150);
        Edges e = random_graph(n, rnd(1, 8));
        Blossom bm(n);
        for (auto [u, v] : e) bm.add_edge(u, v);
        assert(tutte_matching_size(n, e, gen()) == bm.max_matching());
    }
    // over p = 13 the random values often hit a root of the determinant: the answer drops, never rises
    {
        Edges e = {{1, 2}, {2, 3}, {3, 4}, {4, 5}, {5, 6}, {6, 1}};  // C6, perfect matching of size 3
        int low = 0, trials = 20000;
        for (int t = 0; t < trials; ++t) {
            int r = rank_half_mod(6, e, 13);
            assert(r <= 3);
            low += r < 3;
        }
        assert(low > 0);                      // the error is real
        assert(low * 12 <= trials * 6);       // and at most n / (p - 1) = 6 / 12 of the time
        int low_big = 0;
        for (int t = 0; t < trials; ++t) low_big += rank_half_mod(6, e, 1000003) < 3;
        assert(low_big * 1000002LL <= 6LL * trials * 3);  // about n / (p - 1) * trials, with slack 3
    }
    cout << "tutte-matrix-matching: all tests passed\n";
    return 0;
}
