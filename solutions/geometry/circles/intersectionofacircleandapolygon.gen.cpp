// Test generator for AOJ CGL_7_H Intersection of a Circle and a Polygon: "n r", then n vertices "x y" in
// counter-clockwise order; 3 <= n <= 100, 1 <= r <= 100, |x|, |y| <= 100, a simple polygon (not necessarily
// convex); the circle is centered at (0, 0).
// Usage: ./gen <seed> [small|edge|max]   (default small).
//   small  n <= 7, coordinates in [-6, 6], r in [1, 6]: a random star-shaped simple polygon
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = 100 (or as many as the shape has), coordinates up to 100; shape by seed % 4: 0 a random star
//          polygon around a random point; 1 a comb with 24 teeth crossing the circle; 2 the 36 lattice points of
//          x^2 + y^2 = 65^2 (every vertex on the circle when r = 65, else r random); 3 a star polygon around
//          the origin with radii close to r (many crossings)
// Edge cases:
//   1. sample 1
//   2. sample 2
//   3. the polygon inside the circle: the answer is the polygon's area (6)
//   4. the circle inside the polygon: the answer is pi r^2 (r = 7 in the 200 x 200 square)
//   5. no overlap: a triangle far from a circle of radius 1 (answer 0)
//   6. an edge tangent to the circle: (0, 0), (9, 5), (-9, 5) with r = 5 (a sector, 25 atan2(9, 5))
//   7. every vertex on the circle: the 12 lattice points of x^2 + y^2 = 25 with r = 5 (the polygon's area)
//   8. the center on a vertex: (0, 0), (50, 0), (0, 50) with r = 30 (a quarter disc)
//   9. the center on an edge: (-50, 0), (50, 0), (0, 50) with r = 20 (a half disc)
//  10. the square [-100, 100]^2 with r = 100: four tangent edges (the whole disc)
//  11. a non-convex comb that crosses a circle of radius 8 many times
//  12. a thin triangle through the center: (-100, -1), (100, 0), (-100, 1) with r = 100
#include <algorithm>
#include <cmath>
#include <cstdio>
#include <cstdlib>
#include <random>
#include <string>
#include <utility>
#include <vector>
using namespace std;
using ll = long long;
using P = pair<ll, ll>;
mt19937_64 rng;
ll rnd(ll lo, ll hi) { return lo + (ll)(rng() % (unsigned long long)(hi - lo + 1)); }

ll cr(P o, P a, P b) { return (a.first - o.first) * (b.second - o.second) - (a.second - o.second) * (b.first - o.first); }
bool onseg(P a, P b, P q) {
    return cr(a, b, q) == 0 && min(a.first, b.first) <= q.first && q.first <= max(a.first, b.first) && min(a.second, b.second) <= q.second &&
           q.second <= max(a.second, b.second);
}
int sg(ll v) { return (v > 0) - (v < 0); }
bool inter(P a, P b, P c, P d) {
    int d1 = sg(cr(a, b, c)), d2 = sg(cr(a, b, d)), d3 = sg(cr(c, d, a)), d4 = sg(cr(c, d, b));
    if (d1 * d2 < 0 && d3 * d4 < 0) return true;
    return onseg(a, b, c) || onseg(a, b, d) || onseg(c, d, a) || onseg(c, d, b);
}
bool simple(const vector<P> &p) {
    int n = p.size();
    if (n < 3) return false;
    for (int i = 0; i < n; ++i)
        for (int j = i + 1; j < n; ++j) {
            if (p[i] == p[j]) return false;
            if (j == i + 1 || (i == 0 && j == n - 1)) continue;
            if (inter(p[i], p[(i + 1) % n], p[j], p[(j + 1) % n])) return false;
        }
    for (int i = 0; i < n; ++i) {                   // adjacent edges must not fold back
        P a = p[i], b = p[(i + 1) % n], c = p[(i + 2) % n];
        if (cr(a, b, c) == 0 && (b.first - a.first) * (c.first - b.first) + (b.second - a.second) * (c.second - b.second) < 0) return false;
    }
    ll twice = 0;
    for (int i = 0; i < n; ++i) twice += cr({0, 0}, p[i], p[(i + 1) % n]);
    return twice != 0;
}
void print(ll r, vector<P> p) {
    ll twice = 0;
    for (size_t i = 0; i < p.size(); ++i) twice += cr({0, 0}, p[i], p[(i + 1) % p.size()]);
    if (twice < 0) reverse(p.begin(), p.end());     // the statement gives counter-clockwise order
    printf("%zu %lld\n", p.size(), r);
    for (auto &[x, y] : p) printf("%lld %lld\n", x, y);
}
vector<P> star(int n, ll cx, ll cy, ll rmin, ll rmax, ll lim) {
    for (;;) {
        vector<P> p;
        for (int i = 0; i < n; ++i) {
            double ang = 2 * acos(-1.0) * (i + 0.1 + 0.8 * (rng() % 1000) / 1000.0) / n, rad = rmin + (rmax - rmin) * ((rng() % 1000) / 1000.0);
            ll x = cx + llround(rad * cos(ang)), y = cy + llround(rad * sin(ang));
            p.push_back({max(-lim, min(lim, x)), max(-lim, min(lim, y))});
        }
        if (simple(p)) return p;
    }
}
vector<P> comb(int teeth, ll w, ll lo, ll hi, ll base) {   // teeth of width w from y = base up to y = hi .. lo
    vector<P> p;
    ll x0 = -(ll)teeth * w;
    for (int t = 0; t < teeth; ++t) {
        ll x = x0 + 2 * t * w;
        p.push_back({x, base == lo ? lo : lo});
        p.push_back({x, hi});
        p.push_back({x + w, hi});
        p.push_back({x + w, lo});
    }
    p.push_back({x0 + 2 * teeth * w - w, base});
    p.push_back({x0, base});
    return p;
}
vector<P> lattice(ll R) {
    vector<pair<double, P>> v;
    for (ll x = -R; x <= R; ++x)
        for (ll y = -R; y <= R; ++y)
            if (x * x + y * y == R * R) v.push_back({atan2((double)y, (double)x), {x, y}});
    sort(v.begin(), v.end());
    vector<P> p;
    for (auto &e : v) p.push_back(e.second);
    return p;
}

int main(int argc, char **argv) {
    ll seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed * 1000003 + 5);
    if (mode == "edge") {
        switch (seed) {
            case 1: print(5, {{1, 1}, {4, 1}, {5, 5}}); break;
            case 2: print(5, {{0, 0}, {-3, -6}, {1, -3}, {5, -4}}); break;
            case 3: print(100, {{1, 1}, {4, 1}, {5, 5}}); break;
            case 4: print(7, {{-100, -100}, {100, -100}, {100, 100}, {-100, 100}}); break;
            case 5: print(1, {{50, 50}, {90, 50}, {70, 90}}); break;
            case 6: print(5, {{0, 0}, {9, 5}, {-9, 5}}); break;
            case 7: print(5, lattice(5)); break;
            case 8: print(30, {{0, 0}, {50, 0}, {0, 50}}); break;
            case 9: print(20, {{-50, 0}, {50, 0}, {0, 50}}); break;
            case 10: print(100, {{-100, -100}, {100, -100}, {100, 100}, {-100, 100}}); break;
            case 11: print(8, comb(5, 2, -9, 9, -12)); break;
            case 12: print(100, {{-100, -1}, {100, 0}, {-100, 1}}); break;
            default: return 3;
        }
        return 0;
    }
    if (mode == "small") {
        print(rnd(1, 6), star((int)rnd(3, 7), rnd(-2, 2), rnd(-2, 2), 1, 6, 6));
        return 0;
    }
    switch (seed % 4) {
        case 0: print(rnd(1, 100), star(100, rnd(-30, 30), rnd(-30, 30), 10, 100, 100)); break;
        case 1: print(rnd(20, 90), comb(24, 2, -95, 95, -99)); break;
        case 2: print(seed % 8 == 2 ? 65 : rnd(1, 100), lattice(65)); break;
        default: {
            ll r = rnd(20, 90);
            print(r, star(100, 0, 0, r - 10, r + 10, 100));
        }
    }
    return 0;
}
