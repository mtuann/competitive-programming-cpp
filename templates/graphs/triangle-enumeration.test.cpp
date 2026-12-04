// Stress test: triangle-enumeration.cpp against brute forces, vertices 1..n.
// Claims checked: (1) on 3000 random simple graphs with n <= 9 (densities from empty to complete), for_each_triangle
// reports every triangle exactly once and nothing else, count_4cycles, count_k4 and count_triangles_bitset equal
// brute-force counts over all triples / 4-tuples, and degeneracy_order returns a permutation whose k equals the
// largest minimum degree over all 2^n vertex subsets; (2) every out-degree of orient_by_degree is at most sqrt(2m)
// and every out-degree of the degeneracy orientation is at most k; (3) at full size: the clique K447
// (C(447,3) triangles, 3 C(447,4) 4-cycles, C(447,4) K4s, degeneracy 446), a hub joined to all 10^5 - 1 other
// vertices plus a path (n - 2 triangles), and a triangulated 300 x 300 grid (planar, degeneracy <= 5).
#define main template_demo_main
#include "triangle-enumeration.cpp"
#undef main

#include <cassert>
#include <cmath>
#include <random>
#include <set>
#include <tuple>

static mt19937_64 rng(442);
static int rnd(int lo, int hi) { return lo + static_cast<int>(rng() % static_cast<unsigned long long>(hi - lo + 1)); }

static void check_out_degrees(const vector<vector<int>>& out, long long bound) {
    for (const auto& o : out) assert(static_cast<long long>(o.size()) <= bound);
}

int main() {
    for (int iter = 0; iter < 3000; ++iter) {
        int n = rnd(1, 9);
        int p = rnd(0, 100);
        vector<vector<int>> A(n + 1, vector<int>(n + 1, 0));
        vector<pair<int, int>> edges;
        for (int u = 1; u <= n; ++u)
            for (int v = u + 1; v <= n; ++v)
                if (rnd(1, 100) <= p) A[u][v] = A[v][u] = 1, edges.push_back(rng() % 2 ? make_pair(u, v) : make_pair(v, u));
        shuffle(edges.begin(), edges.end(), rng);
        int m = static_cast<int>(edges.size());

        set<tuple<int, int, int>> brute3;
        long long brute4 = 0, bruteK4 = 0;
        for (int a = 1; a <= n; ++a)
            for (int b = a + 1; b <= n; ++b)
                for (int c = b + 1; c <= n; ++c) {
                    if (A[a][b] && A[a][c] && A[b][c]) brute3.insert({a, b, c});
                    for (int d = c + 1; d <= n; ++d) {
                        // the three 4-cycles on {a, b, c, d}: a-b-c-d, a-b-d-c, a-c-b-d
                        brute4 += A[a][b] && A[b][c] && A[c][d] && A[d][a];
                        brute4 += A[a][b] && A[b][d] && A[d][c] && A[c][a];
                        brute4 += A[a][c] && A[c][b] && A[b][d] && A[d][a];
                        bruteK4 += A[a][b] && A[a][c] && A[a][d] && A[b][c] && A[b][d] && A[c][d];
                    }
                }

        auto out = orient_by_degree(n, edges);
        check_out_degrees(out, static_cast<long long>(sqrt(2.0 * m)) + 0);
        set<tuple<int, int, int>> got;
        for_each_triangle(out, [&](int a, int b, int c) {
            int t[3] = {a, b, c};
            sort(t, t + 3);
            assert(got.insert({t[0], t[1], t[2]}).second);  // reported once
        });
        assert(got == brute3);
        assert(count_4cycles(n, edges) == brute4);
        assert(count_triangles_bitset(n, A) == static_cast<long long>(brute3.size()));

        int k = -1;
        auto order = degeneracy_order(n, edges, k);
        vector<int> sorted_order = order;
        sort(sorted_order.begin(), sorted_order.end());
        for (int i = 0; i < n; ++i) assert(sorted_order[i] == i + 1);
        int best = 0;  // degeneracy = max over vertex subsets of the minimum degree inside the subset
        for (int mask = 1; mask < (1 << n); ++mask) {
            int mn = n;
            for (int u = 1; u <= n; ++u)
                if (mask >> (u - 1) & 1) {
                    int d = 0;
                    for (int v = 1; v <= n; ++v)
                        if (mask >> (v - 1) & 1) d += A[u][v];
                    mn = min(mn, d);
                }
            best = max(best, mn);
        }
        assert(k == best);
        auto dout = orient_by_order(n, edges, order);
        check_out_degrees(dout, k);
        assert(count_k4(dout) == bruteK4);
    }

    {  // K447: m = 99681
        int n = 447;
        vector<pair<int, int>> edges;
        for (int u = 1; u <= n; ++u)
            for (int v = u + 1; v <= n; ++v) edges.push_back({u, v});
        long long t = 0;
        for_each_triangle(orient_by_degree(n, edges), [&](int, int, int) { ++t; });
        long long c3 = 1LL * n * (n - 1) * (n - 2) / 6, c4 = c3 * (n - 3) / 4;
        assert(t == c3);
        assert(count_4cycles(n, edges) == 3 * c4);
        int k = 0;
        auto order = degeneracy_order(n, edges, k);
        assert(k == n - 1);
        assert(count_k4(orient_by_order(n, edges, order)) == c4);
    }
    {  // a hub in the middle of the id order, joined to everybody, plus the path 1-2-...-n without the hub
        int n = 100000, hub = n / 2;
        vector<pair<int, int>> edges;
        for (int v = 1; v <= n; ++v)
            if (v != hub) edges.push_back({hub, v});
        for (int v = 1; v < n; ++v)
            if (v != hub && v + 1 != hub) edges.push_back({v, v + 1});
        edges.push_back({hub - 1, hub + 1});
        long long t = 0;
        for_each_triangle(orient_by_degree(n, edges), [&](int, int, int) { ++t; });
        assert(t == n - 2);  // one triangle per path edge: n - 1 path vertices give n - 2 path edges
        int k = 0;
        degeneracy_order(n, edges, k);
        assert(k == 2);
    }
    {  // triangulated grid: planar, so the degeneracy is at most 5
        int R = 300, C = 300, n = R * C;
        auto id = [&](int r, int c) { return r * C + c + 1; };
        vector<pair<int, int>> edges;
        for (int r = 0; r < R; ++r)
            for (int c = 0; c < C; ++c) {
                if (c + 1 < C) edges.push_back({id(r, c), id(r, c + 1)});
                if (r + 1 < R) edges.push_back({id(r, c), id(r + 1, c)});
                if (r + 1 < R && c + 1 < C) edges.push_back({id(r, c), id(r + 1, c + 1)});
            }
        int k = 0;
        auto order = degeneracy_order(n, edges, k);
        assert(k <= 5);
        long long t = 0;
        for_each_triangle(orient_by_degree(n, edges), [&](int, int, int) { ++t; });
        assert(t == 2LL * (R - 1) * (C - 1));
        assert(count_k4(orient_by_order(n, edges, order)) == 0);
    }
    cout << "triangle-enumeration: all tests passed\n";
}
