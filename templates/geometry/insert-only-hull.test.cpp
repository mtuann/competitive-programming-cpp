// Stress test for insert-only-hull.cpp against a hull rebuilt from scratch (Andrew's chain) after every insertion:
//  1. both chains are exactly the strict corners; add() returns whether the corner set changed;
//  2. contains() on every grid point against a supporting-line test that uses all input points, O(n^2) per query;
//  3. twice_area() exactly and perimeter() to 1e-9, including one point, segments and vertical segments;
//  4. coordinates of 10^9 (the largest cross products), and 60 001 corners on a parabola erased by one point.
#define main template_demo_main
#include "insert-only-hull.cpp"
#undef main

#include <algorithm>
#include <cassert>
#include <cstdio>
#include <random>
#include <utility>
#include <vector>

using P = pair<ll, ll>;
mt19937_64 rng(20270101);
ll rnd(ll lo, ll hi) { return lo + (ll)(rng() % (unsigned long long)(hi - lo + 1)); }
__int128 cr(P a, P b, P c) {
    return (__int128)(b.first - a.first) * (c.second - a.second) - (__int128)(b.second - a.second) * (c.first - a.first);
}

// Strict upper chain, one point per x, by a static left-to-right pass.
vector<P> upper(vector<P> p) {
    sort(p.begin(), p.end());
    vector<P> h;
    for (size_t i = 0; i < p.size(); ++i) {
        if (i + 1 < p.size() && p[i + 1].first == p[i].first) continue;  // only the highest point of each x
        while (h.size() >= 2 && cr(h[h.size() - 2], h.back(), p[i]) >= 0) h.pop_back();
        h.push_back(p[i]);
    }
    return h;
}

// q is in the hull <=> no line through two input points (or through one of them and q) separates it strictly.
bool inside(const vector<P>& p, P q) {
    for (auto& a : p)
        if (a == q) return true;
    // outside <=> all directions p - q fit strictly in a half-plane, or in a closed one that misses q on its line
    for (auto& a : p) {
        bool left = true;            // every point strictly left of q -> a, or on the ray from q through a
        for (auto& b : p) {
            __int128 c = cr(q, a, b);
            __int128 d = (__int128)(a.first - q.first) * (b.first - q.first) + (__int128)(a.second - q.second) * (b.second - q.second);
            if (c < 0 || (c == 0 && d < 0)) left = false;
        }
        if (left) return false;
    }
    return true;
}

void check(const InsertHull& H, const vector<P>& p) {
    vector<P> u = upper(p), m = p;
    for (auto& q : m) q.second = -q.second;
    vector<P> d = upper(m);
    assert(vector<P>(H.up.h.begin(), H.up.h.end()) == u);
    assert(vector<P>(H.down.h.begin(), H.down.h.end()) == d);
    vector<P> poly;                                   // counter-clockwise, vertical edges included
    for (auto& q : d) poly.push_back({q.first, -q.second});
    for (size_t i = u.size(); i-- > 0;) poly.push_back(u[i]);
    __int128 area = 0;
    long double per = 0;
    for (size_t i = 0; i < poly.size(); ++i) {
        P a = poly[i], b = poly[(i + 1) % poly.size()];
        area += (__int128)a.first * b.second - (__int128)a.second * b.first;
        per += hypotl(a.first - b.first, a.second - b.second);
    }
    assert(H.twice_area() == area);
    assert(fabsl(H.perimeter() - per) <= 1e-9L * max(1.0L, per));
}

int main() {
    for (int it = 0; it < 6000; ++it) {
        int n = rnd(1, 14);
        ll r = rnd(1, 5), sx = it % 7 == 0 ? 0 : 1, sy = it % 11 == 0 ? 0 : 1;   // also vertical / horizontal sets
        InsertHull H;
        vector<P> p;
        assert(!H.contains(0, 0) && H.perimeter() == 0 && H.twice_area() == 0);
        for (int i = 0; i < n; ++i) {
            P q{sx * rnd(-r, r), sy * rnd(-r, r)};
            vector<P> bu(H.up.h.begin(), H.up.h.end()), bd(H.down.h.begin(), H.down.h.end());
            bool changed = H.add(q.first, q.second);
            p.push_back(q);
            check(H, p);
            assert(changed == (bu != vector<P>(H.up.h.begin(), H.up.h.end()) || bd != vector<P>(H.down.h.begin(), H.down.h.end())));
        }
        for (ll x = -r - 1; x <= r + 1; ++x)
            for (ll y = -r - 1; y <= r + 1; ++y) assert(H.contains(x, y) == inside(p, {x, y}));
    }
    const ll C = 1000000000;
    for (int it = 0; it < 300; ++it) {                // huge coordinates, many on the border of the box
        InsertHull H;
        vector<P> p;
        for (int i = 0; i < 40; ++i) {
            auto v = [&] { int k = rnd(0, 4); return k == 0 ? C : k == 1 ? -C : k == 2 ? rnd(-C, -C + 2) : k == 3 ? rnd(C - 2, C) : rnd(-C, C); };
            P q{v(), v()};
            H.add(q.first, q.second), p.push_back(q);
            P t{v(), v()};
            assert(H.contains(t.first, t.second) == inside(p, t));
        }
        check(H, p);
    }
    {                                                 // 60 001 corners, then one point that erases almost all
        InsertHull H;
        vector<P> p;
        for (ll x = -30000; x <= 30000; ++x) p.push_back({x, -x * x});
        shuffle(p.begin(), p.end(), rng);
        for (auto& q : p) H.add(q.first, q.second);
        check(H, p);
        assert(H.up.h.size() == 60001);
        p.push_back({0, C});
        H.add(0, C);
        check(H, p);
        assert(H.up.h.size() == 3);
    }
    puts("insert-only-hull: all tests passed");
    return 0;
}
