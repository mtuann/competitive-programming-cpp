// Stress test: Lattice2D against brute force (reachability by BFS, gcd of all 2x2 minors, HAOI2011 rule).
#define main template_demo_main
#include "lattice-2d.cpp"
#undef main

#include <cassert>
#include <cstdlib>
#include <random>
#include <set>
#include <utility>
#include <vector>

static long long gcd_ll(long long a, long long b) {
    a = llabs(a), b = llabs(b);
    while (b) { long long t = a % b; a = b; b = t; }
    return a;
}

// BOI 2024 Portal: -1 when the differences do not span the plane, else the index.
static long long portal(const vector<pair<long long, long long>> &p) {
    Lattice2D L;
    for (size_t i = 1; i < p.size(); ++i) L.add(p[i].first - p[0].first, p[i].second - p[0].second);
    return L.rank() == 2 ? L.index() : -1;
}

int main() {
    // The three samples of BOI 2024 Portal.
    assert(portal({{1, 1}, {1, 3}, {3, 2}}) == 4);
    assert(portal({{0, 0}, {1, 0}, {-1, 0}, {0, 1}, {0, -1}}) == 1);
    assert(portal({{1, -1}}) == -1);

    // The trap on the page: gcd of det(v1, vi) over i alone gives 2, the true index is 1.
    {
        Lattice2D L;
        L.add(2, 0), L.add(0, 1), L.add(1, 0);
        assert(L.index() == 1 && L.a == 1 && L.b == 0 && L.c == 1);
    }

    mt19937_64 rng(20261204);
    auto rnd = [&](long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); };

    // Small random generators: membership against BFS in a box, index against the gcd of all 2x2 minors.
    const int R = 24, CHECK = 8;
    for (int round = 0; round < 3000; ++round) {
        int m = (int)rnd(1, 4);
        vector<pair<long long, long long>> v(m);
        for (auto &[x, y] : v) x = rnd(-3, 3), y = rnd(-3, 3);
        Lattice2D L;
        for (auto [x, y] : v) L.add(x, y);
        // Invariants of the normal form.
        assert(L.a >= 0 && L.c >= 0);
        if (L.a == 0) assert(L.b == 0);
        if (L.c > 0) assert(0 <= L.b && L.b < L.c);
        // Index = gcd of all 2x2 minors (0 when every minor is 0).
        long long g = 0;
        for (int i = 0; i < m; ++i)
            for (int j = i + 1; j < m; ++j) g = gcd_ll(g, v[i].first * v[j].second - v[i].second * v[j].first);
        assert(L.index() == g);
        // Every generator is in the lattice; the basis vectors are in the lattice of the generators (BFS).
        for (auto [x, y] : v) assert(L.contains(x, y));
        set<pair<int, int>> seen = {{0, 0}};
        vector<pair<int, int>> st = {{0, 0}};
        while (!st.empty()) {
            auto [x, y] = st.back();
            st.pop_back();
            for (auto [dx, dy] : v)
                for (int s = -1; s <= 1; s += 2) {
                    int nx = x + s * (int)dx, ny = y + s * (int)dy;
                    if (abs(nx) > R || abs(ny) > R || seen.count({nx, ny})) continue;
                    seen.insert({nx, ny});
                    st.push_back({nx, ny});
                }
        }
        for (int x = -CHECK; x <= CHECK; ++x)
            for (int y = -CHECK; y <= CHECK; ++y) assert(L.contains(x, y) == (seen.count({x, y}) > 0));
    }

    // HAOI2011 Vector (Luogu P2520): values up to 2e9. The classical rule: with d = 2 gcd(a, b), (x, y) is
    // reachable iff one of (x, y), (x + a, y + b), (x + b, y + a), (x + a + b, y + a + b) has both coordinates
    // divisible by d. Checked against the lattice of the four vectors (a, b), (a, -b), (b, a), (b, -a).
    auto haoi_rule = [](long long a, long long b, long long x, long long y) {
        long long d = 2 * gcd_ll(a, b);
        if (d == 0) return x == 0 && y == 0;
        auto ok = [&](i128 p, i128 q) { return p % d == 0 && q % d == 0; };
        return ok(x, y) || ok((i128)x + a, (i128)y + b) || ok((i128)x + b, (i128)y + a) ||
               ok((i128)x + a + b, (i128)y + a + b);
    };
    const long long LIM = 2000000000LL;
    for (int round = 0; round < 200000; ++round) {
        long long a, b, x, y;
        int kind = round % 4;
        if (kind == 0) a = rnd(-LIM, LIM), b = rnd(-LIM, LIM);
        else if (kind == 1) { long long g = rnd(1, 1000); a = g * rnd(-LIM / g, LIM / g), b = g * rnd(-LIM / g, LIM / g); }
        else if (kind == 2) a = rnd(-5, 5), b = rnd(-5, 5);
        else a = (rng() & 1) ? LIM : -LIM, b = (rng() & 1) ? LIM - rnd(0, 3) : -LIM;
        if (round % 3 == 0) {   // a target inside the lattice half of the time
            x = rnd(-3, 3) * a + rnd(-3, 3) * b, y = rnd(-3, 3) * b + rnd(-3, 3) * a;
            if (llabs(x) > LIM || llabs(y) > LIM) x = rnd(-LIM, LIM), y = rnd(-LIM, LIM);
        } else {
            long long d = 2 * gcd_ll(a, b);
            if (d != 0 && d <= LIM && (rng() & 1)) x = d * rnd(-LIM / d, LIM / d), y = d * rnd(-LIM / d, LIM / d);
            else x = rnd(-LIM, LIM), y = rnd(-LIM, LIM);
        }
        Lattice2D L;
        L.add(a, b), L.add(a, -b), L.add(b, a), L.add(b, -a);
        assert(L.contains(x, y) == haoi_rule(a, b, x, y));
        if (a != 0 || b != 0) assert(L.index() == 2LL * gcd_ll(a, b) * gcd_ll(a, b) || L.index() == gcd_ll(a, b) * gcd_ll(a, b));
    }
    // P2520 samples.
    {
        Lattice2D L;
        L.add(2, 1), L.add(2, -1), L.add(1, 2), L.add(1, -2);
        assert(L.contains(3, 3));
        Lattice2D M;
        M.add(1, 1), M.add(1, -1), M.add(1, 1), M.add(1, -1);
        assert(!M.contains(0, 1));
        Lattice2D N;
        N.add(1, 0), N.add(1, 0), N.add(0, 1), N.add(0, -1);
        assert(N.contains(-2, 3));
    }
    // Extreme coordinates: the index of (2e9, 2e9 - 1), (-2e9, 2e9) is 2e9 * (4e9 - 1) ~ 8e18, near LLONG_MAX.
    {
        Lattice2D L;
        L.add(LIM, LIM - 1), L.add(-LIM, LIM);
        i128 det = (i128)LIM * LIM - (i128)(LIM - 1) * (-LIM);
        assert((i128)L.index() == det);
        assert(L.contains(0, 0) && L.contains(LIM, LIM - 1) && L.contains(-LIM, LIM) && !L.contains(1, 0));
    }
    // The overflow case on the page: with long long in the loop, q * y wraps and the index comes out as 1.
    {
        Lattice2D L;
        L.add(-LIM, 1), L.add(LIM - 1, LIM - 1), L.add(-(LIM - 1), 2);
        assert(L.a == 1 && L.b == 1 && L.c == 2000000001LL && L.index() == 2000000001LL);
    }
    // Large random generators: index against the gcd of all minors (computed in __int128).
    for (int round = 0; round < 20000; ++round) {
        int m = (int)rnd(2, 6);
        vector<pair<long long, long long>> v(m);
        for (auto &[x, y] : v) x = rnd(-LIM, LIM), y = rnd(-LIM, LIM);
        if (round % 2) for (auto &[x, y] : v) x = x / 997 * 997, y = y / 991 * 991;
        Lattice2D L;
        for (auto [x, y] : v) L.add(x, y);
        i128 g = 0;
        for (int i = 0; i < m; ++i)
            for (int j = i + 1; j < m; ++j) g = gcd128(g, (i128)v[i].first * v[j].second - (i128)v[i].second * v[j].first);
        assert((i128)L.index() == g);
        for (auto [x, y] : v) assert(L.contains(x, y));
    }
    return 0;
}
