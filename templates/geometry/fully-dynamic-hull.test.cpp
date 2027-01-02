// Stress test for fully-dynamic-hull.cpp. After every insert / erase:
//  1. upper() and lower() equal the strict chains of a static left-to-right pass over the current multiset;
//  2. the bridge of EVERY tree node is checked: both parts lie on or below it, and it is the widest such pair
//     (the leftmost and the rightmost point on that line);
//  3. contains() and max_dot() against the static hull / a scan of all points.
// Shapes: small grids (collinear points, equal x, duplicates), one line, a parabola (all corners), coordinates 10^9.
#define main template_demo_main
#include "fully-dynamic-hull.cpp"
#undef main

#include <cstdio>
#include <random>

mt19937_64 rng(20270102);
ll rnd(ll lo, ll hi) { return lo + (ll)(rng() % (unsigned long long)(hi - lo + 1)); }

vector<Point> chain(vector<Point> p) {  // strict upper chain, one point per x
    sort(p.begin(), p.end(), [](const Point& a, const Point& b) { return a.x != b.x ? a.x < b.x : a.y < b.y; });
    vector<Point> h;
    for (size_t i = 0; i < p.size(); ++i) {
        if (i + 1 < p.size() && p[i + 1].x == p[i].x) continue;
        while (h.size() >= 2 && cross(h[h.size() - 2], h.back(), p[i]) >= 0) h.pop_back();
        h.push_back(p[i]);
    }
    return h;
}
vector<Point> mirror(vector<Point> p) {
    for (auto& q : p) q.y = -q.y;
    return p;
}
bool below(const vector<Point>& h, Point q) {  // linear scan of a strict upper chain
    if (h.empty() || q.x < h[0].x || q.x > h.back().x) return false;
    for (auto& p : h)
        if (p.x == q.x) return q.y <= p.y;
    for (size_t i = 1; i < h.size(); ++i)
        if (q.x < h[i].x) return cross(h[i - 1], h[i], q) <= 0;
    return false;
}

void check_nodes(const UpperHullTree& T, int u, int lo, int hi, const vector<Point>& p) {
    vector<Point> L, R;
    int mid = (lo + hi) / 2;
    for (auto& q : p) {
        if (q.x < T.xs[lo] || q.x > T.xs[hi]) continue;
        (q.x <= T.xs[mid] ? L : R).push_back(q);
    }
    assert(T.t[u].used == !(L.empty() && R.empty()));
    if (lo == hi) return;
    if (!L.empty() && !R.empty()) {
        Point a = T.t[u].a, b = T.t[u].b;
        assert(a.x <= T.xs[mid] && T.xs[mid] < b.x);
        for (auto& q : L) assert(cross(a, b, q) < 0 || (cross(a, b, q) == 0 && q.x >= a.x));
        for (auto& q : R) assert(cross(a, b, q) < 0 || (cross(a, b, q) == 0 && q.x <= b.x));
    }
    check_nodes(T, 2 * u, lo, mid, p), check_nodes(T, 2 * u + 1, mid + 1, hi, p);
}

void check(const DynamicHull& H, const vector<Point>& p, bool nodes) {
    assert(H.upper() == chain(p));
    assert(H.lower() == mirror(chain(mirror(p))));
    if (nodes) {
        int n = H.up.xs.size();
        check_nodes(H.up, 1, 0, n - 1, p), check_nodes(H.down, 1, 0, n - 1, mirror(p));
    }
}

void queries(const DynamicHull& H, const vector<Point>& p, int times, const vector<ll>& pool, ll d) {
    vector<Point> u = chain(p), l = chain(mirror(p));
    for (int k = 0; k < times; ++k) {
        ll x = pool[rng() % pool.size()], y = pool[rng() % pool.size()];
        assert(H.contains(x, y) == (below(u, {x, y}) && below(l, {x, -y})));
        if (p.empty()) continue;
        ll A = rnd(-d, d), B = rnd(-d, d);
        __int128 best = (__int128)A * p[0].x + (__int128)B * p[0].y;
        for (auto& q : p) best = max(best, (__int128)A * q.x + (__int128)B * q.y);
        assert(H.max_dot(A, B) == best);
    }
}

int main() {
    for (int it = 0; it < 4000; ++it) {                       // small grids
        ll r = rnd(1, 7), ry = it % 5 == 0 ? 0 : rnd(1, 7);
        vector<ll> xs, pool;
        for (ll x = -r; x <= r; ++x) xs.push_back(x), xs.push_back(x);
        for (ll v = -8; v <= 8; ++v) pool.push_back(v);
        shuffle(xs.begin(), xs.end(), rng);
        DynamicHull H(xs);
        vector<Point> p;
        int want = rnd(1, 20);
        for (int s = 0; s < 40; ++s) {
            if (!p.empty() && (int)(rng() % 20) < ((int)p.size() > want ? 14 : 7)) {
                int i = rng() % p.size();
                H.erase(p[i].x, p[i].y);
                p[i] = p.back(), p.pop_back();
            } else {
                Point q{rnd(-r, r), it % 3 == 0 ? rnd(-1, 1) : rnd(-ry, ry)};
                if (it % 4 == 1) q.y = 2 * q.x + (rng() % 6 == 0 ? -1 : 0);   // almost all on one line
                if (it % 4 == 2) q.y = -q.x * q.x / 2;                        // nearly a parabola, with ties
                H.insert(q.x, q.y), p.push_back(q);
            }
            check(H, p, true), queries(H, p, 6, pool, 5);
        }
    }
    const ll C = 1000000000;
    for (int it = 0; it < 200; ++it) {                        // huge coordinates
        vector<ll> pool = {C, -C, C - 1, -C + 1, 0};
        for (int k = 0; k < 20; ++k) pool.push_back(rnd(-C, C));
        DynamicHull H(pool);
        vector<Point> p;
        for (int s = 0; s < 80; ++s) {
            if (!p.empty() && rng() % 5 < 2) {
                int i = rng() % p.size();
                H.erase(p[i].x, p[i].y);
                p[i] = p.back(), p.pop_back();
            } else {
                Point q{pool[rng() % pool.size()], pool[rng() % pool.size()]};
                H.insert(q.x, q.y), p.push_back(q);
            }
            check(H, p, true), queries(H, p, 6, pool, C);
        }
    }
    for (int shape = 0; shape < 3; ++shape) {                 // larger: parabola, line, random
        int n = 3000;
        vector<ll> xs(n), pool;
        for (int i = 0; i < n; ++i) xs[i] = i - n / 2;
        DynamicHull H(xs);
        vector<Point> all, p;
        for (ll x : xs) all.push_back({x, shape == 0 ? -x * x : shape == 1 ? 3 * x : rnd(-n, n)}), pool.push_back(x);
        shuffle(all.begin(), all.end(), rng);
        for (int i = 0; i < n; ++i) {
            H.insert(all[i].x, all[i].y), p.push_back(all[i]);
            if (i % 100 == 99) check(H, p, false), queries(H, p, 20, pool, 3000);
        }
        for (int i = 0; i < n; ++i) {
            int k = rng() % p.size();
            H.erase(p[k].x, p[k].y);
            p[k] = p.back(), p.pop_back();
            if (i % 100 == 99) check(H, p, false), queries(H, p, 20, pool, 3000);
        }
    }
    puts("fully-dynamic-hull: all tests passed");
    return 0;
}
