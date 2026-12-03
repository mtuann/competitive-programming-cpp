// Stress test for manhattan-mst.cpp:
//  1. manhattan_mst total vs O(n^2) Prim on random sets: tiny grids (many ties, collinear and diagonal points),
//     duplicates, n = 1, and |coords| up to 1e9;
//  2. the returned edges form a spanning tree whose weight equals the returned total;
//  3. the sweeps themselves: for every point s and each of the 4 half-open octants of the upper half-plane, the
//     candidate set contains an edge from s to SOME nearest point of that octant (distinct points, brute force).
#define main template_demo_main
#include "manhattan-mst.cpp"
#undef main

#include <cassert>
#include <random>

mt19937_64 trng(20261203);
ll rnd(ll lo, ll hi) { return lo + (ll)(trng() % (unsigned long long)(hi - lo + 1)); }
ll dist(const Point& a, const Point& b) { return llabs(a.x - b.x) + llabs(a.y - b.y); }

ll prim(const vector<Point>& p) {
    int n = p.size();
    vector<ll> d(n, LLONG_MAX);
    vector<bool> in(n);
    d[0] = 0;
    ll total = 0;
    for (int it = 0; it < n; ++it) {
        int v = -1;
        for (int i = 0; i < n; ++i)
            if (!in[i] && (v < 0 || d[i] < d[v])) v = i;
        in[v] = true, total += d[v];
        for (int i = 0; i < n; ++i)
            if (!in[i]) d[i] = min(d[i], dist(p[v], p[i]));
    }
    return total;
}

// the template's 4 half-open octants of direction (dx, dy) from s, or -1 for the lower half-plane (covered by
// the reverse edges): 0 = [0, 45), 1 = [45, 90), 2 = [90, 135), 3 = [135, 180)
int octant(ll dx, ll dy) {
    if (dy >= 0 && dx > dy) return 0;
    if (dx > 0 && dy >= dx) return 1;
    if (dx <= 0 && dy > -dx) return 2;
    if (dx < 0 && -dx >= dy && dy > 0) return 3;
    return -1;
}

int main() {
    for (int it = 0; it < 20000; ++it) {
        ll C = it % 4 == 0 ? 1 : it % 4 == 1 ? 3 : it % 4 == 2 ? 50 : 1000000000;
        int n = rnd(1, it % 10 == 0 ? 60 : 12);
        vector<Point> p(n);
        for (auto& q : p) q = {rnd(-C, C), rnd(-C, C)};
        if (C == 1000000000 && n >= 2) p[0] = {-C, -C}, p[1] = {C, C};
        auto [total, tree] = manhattan_mst(p);
        assert(total == prim(p));
        assert((int)tree.size() == n - 1);
        DSU d(n);
        ll w = 0;
        for (auto [a, b] : tree) assert(d.unite(a, b)), w += dist(p[a], p[b]);
        assert(w == total);
    }
    // sweeps on distinct points: the candidates of s cover a nearest point of each nonempty upper octant
    for (int it = 0; it < 3000; ++it) {
        ll C = it % 2 ? 3 : 20;
        int n = rnd(2, 25);
        vector<Point> p;
        for (int t = 0; t < n; ++t) {
            Point q = {rnd(-C, C), rnd(-C, C)};
            bool dup = false;
            for (auto& r : p) dup |= r.x == q.x && r.y == q.y;
            if (!dup) p.push_back(q);
        }
        n = p.size();
        auto cand = octant_candidates(p);
        vector<vector<int>> nb(n);
        for (auto [w, a, b] : cand) {
            assert(w == dist(p[a], p[b]));
            nb[a].push_back(b);  // the sweep pushes {w, s, nearest of s}
        }
        for (int s = 0; s < n; ++s)
            for (int o = 0; o < 4; ++o) {
                ll best = LLONG_MAX;
                for (int q = 0; q < n; ++q)
                    if (q != s && octant(p[q].x - p[s].x, p[q].y - p[s].y) == o) best = min(best, dist(p[s], p[q]));
                if (best == LLONG_MAX) continue;
                bool ok = false;
                for (int q : nb[s]) ok |= dist(p[s], p[q]) == best;
                assert(ok);
            }
    }
    puts("manhattan-mst: all tests passed");
    return 0;
}
