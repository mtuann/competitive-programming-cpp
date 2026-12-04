// Stress test: Edmonds' blossom (vertices 1..n, 0 = unmatched) vs brute force and an independent randomized method.
// Claims checked: (1) match[] is symmetric and every matched pair is an edge; (2) the size equals the brute-force
// maximum (DP over vertex masks, n <= 12); (3) the Tutte-Berge formula: size = min over U of (n + |U| - odd(G - U)) / 2
// (every U enumerated, n <= 10); (4) for n up to 90 the size equals rank(random Tutte matrix) / 2, an independent
// algebraic method; (5) fixed graphs: the page's worked example (4 pairs, one blossom, the exact final matching), the
// counterexample (a search that never shrinks finds only 2 of 3 pairs), odd cycles, the Petersen graph, self-loops
// and parallel edges, n = 1;
// (6) n = 500 dense random and a chain of 166 triangles run fast.
#define main template_demo_main
#include "edmonds-blossom.cpp"
#undef main

#include <cassert>
#include <cstdint>
#include <random>
#include <set>
#include <utility>

static mt19937_64 rng(79);
static int rnd(int lo, int hi) { return lo + static_cast<int>(rng() % static_cast<unsigned long long>(hi - lo + 1)); }
using Edges = vector<pair<int, int>>;

static int brute(int n, const Edges &e) {
    vector<int> nb(n + 1, 0);
    for (auto [u, v] : e)
        if (u != v) nb[u] |= 1 << (v - 1), nb[v] |= 1 << (u - 1);
    vector<int> dp(1 << n, 0);  // dp[mask] = maximum matching inside the vertex set mask
    for (int mask = 1; mask < (1 << n); ++mask) {
        int v = __builtin_ctz(mask), rest = mask & (mask - 1);
        dp[mask] = dp[rest];  // lowest vertex v stays unmatched
        for (int w = nb[v + 1] & rest; w; w &= w - 1) dp[mask] = max(dp[mask], 1 + dp[rest & ~(w & -w)]);
    }
    return dp[(1 << n) - 1];
}

static int tutte_berge(int n, const Edges &e) {
    int best = n;
    for (int U = 0; U < (1 << n); ++U) {
        vector<int> comp(n + 1, 0);
        int odd = 0, c = 0;
        for (int s = 1; s <= n; ++s) {
            if (U >> (s - 1) & 1 || comp[s]) continue;
            int size = 0;
            vector<int> st{s};
            comp[s] = ++c;
            while (!st.empty()) {
                int x = st.back();
                st.pop_back();
                ++size;
                for (auto [a, b] : e)
                    for (int t = 0; t < 2; ++t) {
                        int from = t ? b : a, to = t ? a : b;
                        if (from == x && !(U >> (to - 1) & 1) && !comp[to]) comp[to] = c, st.push_back(to);
                    }
            }
            odd += size & 1;
        }
        int u = __builtin_popcount(U);
        best = min(best, (n + u - odd) / 2);  // n + |U| - odd is always even
    }
    return best;
}

static long long pw(long long a, long long e, long long p) {
    long long r = 1;
    for (a %= p; e; e >>= 1, a = a * a % p)
        if (e & 1) r = r * a % p;
    return r;
}
static int tutte_rank_half(int n, const Edges &e) {  // independent check: rank of a random skew-symmetric matrix
    const long long P = 1000000007;
    vector<vector<long long>> t(n, vector<long long>(n, 0));
    for (auto [u, v] : e)
        if (u != v) {
            long long x = rnd(1, 1000000006);
            t[u - 1][v - 1] = x, t[v - 1][u - 1] = P - x;
        }
    int r = 0;
    for (int c = 0; c < n && r < n; ++c) {
        int s = r;
        while (s < n && !t[s][c]) ++s;
        if (s == n) continue;
        swap(t[s], t[r]);
        long long inv = pw(t[r][c], P - 2, P);
        for (int i = r + 1; i < n; ++i)
            if (t[i][c]) {
                long long f = t[i][c] * inv % P;
                for (int j = c; j < n; ++j) t[i][j] = (t[i][j] - f * t[r][j] % P + P) % P;
            }
        ++r;
    }
    return r / 2;
}

static int run(int n, const Edges &e) {
    Blossom bm(n);
    set<pair<int, int>> es;
    for (auto [u, v] : e) bm.add_edge(u, v), es.insert({u, v}), es.insert({v, u});
    int size = bm.max_matching(), cnt = 0;
    assert(bm.match[0] == 0);
    for (int v = 1; v <= n; ++v) {
        int w = bm.match[v];
        if (w == 0) continue;
        assert(w >= 1 && w <= n && w != v && bm.match[w] == v && es.count({v, w}));
        ++cnt;
    }
    assert(cnt == 2 * size);
    return size;
}

static Edges random_graph(int n, int percent) {
    Edges e;
    for (int u = 1; u <= n; ++u)
        for (int v = u + 1; v <= n; ++v)
            if (rnd(1, 100) <= percent) e.push_back(rng() & 1 ? make_pair(u, v) : make_pair(v, u));
    shuffle(e.begin(), e.end(), rng);
    return e;
}

int main() {
    // fixed graphs
    assert(run(1, {}) == 0);
    assert(run(2, {{1, 1}, {2, 2}}) == 0);                                     // self-loops only
    assert(run(2, {{1, 2}, {2, 1}, {1, 2}}) == 1);                             // parallel edges
    assert(run(3, {{1, 2}, {2, 3}, {3, 1}}) == 1);                             // triangle
    assert(run(5, {{1, 2}, {2, 3}, {3, 4}, {4, 5}, {5, 1}}) == 2);             // C5
    assert(run(7, {{1, 2}, {2, 3}, {3, 4}, {4, 5}, {5, 6}, {6, 7}, {7, 1}}) == 3);
    // the page's worked example: a stem 7-2=1 into the 5-cycle 1-3=4-5=6-1, exit 3-8; search 7 shrinks the cycle
    Edges page = {{1, 2}, {3, 4}, {5, 6}, {1, 3}, {4, 5}, {6, 1}, {2, 7}, {3, 8}};
    assert(run(8, page) == 4 && brute(8, page) == 4);
    {
        Blossom bm(8);
        for (auto [u, v] : page) bm.add_edge(u, v);
        bm.max_matching();
        int want[9] = {0, 6, 7, 8, 5, 4, 1, 2, 3};  // the matching the page prints after the augmentation
        for (int v = 1; v <= 8; ++v) assert(bm.match[v] == want[v]);
    }
    // the page's counterexample: a search that never shrinks finds 2 pairs; the blossom search finds 3
    Edges cex = {{5, 4}, {3, 6}, {3, 4}, {5, 6}, {3, 1}, {5, 2}, {2, 3}, {1, 2}};
    assert(run(6, cex) == 3);
    // Petersen graph: 3-regular, bridgeless, so it has a perfect matching (Petersen's theorem)
    Edges pet;
    for (int i = 0; i < 5; ++i) {
        pet.push_back({i + 1, (i + 1) % 5 + 1});
        pet.push_back({i + 1, i + 6});
        pet.push_back({i + 6, (i + 2) % 5 + 6});
    }
    assert(run(10, pet) == 5);
    // two triangles joined by one edge: 3; a star: 1
    assert(run(6, {{1, 2}, {2, 3}, {3, 1}, {4, 5}, {5, 6}, {6, 4}, {3, 4}}) == 3);
    assert(run(6, {{1, 2}, {1, 3}, {1, 4}, {1, 5}, {1, 6}}) == 1);

    // random small graphs vs brute force and Tutte-Berge
    for (int it = 0; it < 4000; ++it) {
        int n = rnd(1, 12), p = rnd(5, 70);
        Edges e = random_graph(n, p);
        if (rng() % 5 == 0) e.push_back({rnd(1, n), rnd(1, n)});  // maybe a self-loop or a parallel edge
        int got = run(n, e);
        assert(got == brute(n, e));
        if (n <= 10 && it % 4 == 0) assert(got == tutte_berge(n, e));
    }
    // medium graphs vs the Tutte matrix rank (wrong with probability <= n / 10^9 per graph)
    for (int it = 0; it < 150; ++it) {
        int n = rnd(10, 90);
        Edges e = random_graph(n, rnd(1, 12));
        assert(run(n, e) == tutte_rank_half(n, e));
    }
    // speed: n = 500 dense random; a chain of 166 triangles (many blossoms)
    {
        Edges e = random_graph(500, 50);
        assert(run(500, e) == 250);
        Edges ch;
        for (int t = 0; t < 166; ++t) {
            int a = 3 * t + 1;
            ch.push_back({a, a + 1}), ch.push_back({a + 1, a + 2}), ch.push_back({a + 2, a});
            if (t) ch.push_back({a - 1, a});
        }
        assert(run(498, ch) == 249);
    }
    cout << "edmonds-blossom: all tests passed\n";
    return 0;
}
