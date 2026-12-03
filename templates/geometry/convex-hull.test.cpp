// Stress test for convex-hull.cpp: both functions against an O(n^3) brute force on random small
// point sets (duplicates, many collinear points, all collinear, n = 1, 2), plus exact checks at
// |x|, |y| = 1e9. Checks the point set, the order (counter-clockwise, starting at the smallest
// (x, y) point) and that no point is repeated.
#define main template_demo_main
#include "convex-hull.cpp"
#undef main

#include <cassert>
#include <random>
#include <set>
#include <utility>

typedef pair<long long, long long> P;

__int128 orient(const Point &a, const Point &b, const Point &c) { return cross(b - a, c - a); }

// p is on the boundary of the hull of s iff some other point q has every point on the closed left of p -> q.
bool on_boundary(const vector<Point> &s, const Point &p) {
    bool other = false;
    for (const Point &q : s) {
        if (q.x == p.x && q.y == p.y) continue;
        other = true;
        bool ok = true;
        for (const Point &r : s)
            if (orient(p, q, r) < 0) ok = false;
        if (ok) return true;
    }
    return !other;  // a single distinct point is its own hull
}

// p is a corner iff it is on the boundary and not strictly inside a segment of two other points.
bool is_corner(const vector<Point> &s, const Point &p) {
    if (!on_boundary(s, p)) return false;
    for (const Point &a : s)
        for (const Point &b : s) {
            if ((a.x == p.x && a.y == p.y) || (b.x == p.x && b.y == p.y)) continue;
            if (orient(a, b, p) != 0) continue;
            __int128 t = (__int128)(p.x - a.x) * (b.x - a.x) + (__int128)(p.y - a.y) * (b.y - a.y);
            __int128 len = (__int128)(b.x - a.x) * (b.x - a.x) + (__int128)(b.y - a.y) * (b.y - a.y);
            if (t > 0 && t < len) return false;
        }
    return true;
}

void check(const vector<Point> &pts, bool boundary) {
    vector<Point> h = boundary ? convex_hull_boundary(pts) : convex_hull(pts);
    set<P> want, got;
    for (const Point &p : pts)
        if (boundary ? on_boundary(pts, p) : is_corner(pts, p)) want.insert({p.x, p.y});
    for (const Point &p : h) got.insert({p.x, p.y});
    assert(got.size() == h.size());  // no repeated point
    assert(got == want);
    // starts at the smallest (x, y) point
    assert(h.empty() || P(h[0].x, h[0].y) == *want.begin());
    // counter-clockwise when not degenerate: every turn left (corners) or left/straight (boundary)
    bool degenerate = true;
    for (size_t i = 2; i < h.size(); ++i)
        if (orient(h[0], h[1], h[i]) != 0) degenerate = false;
    if (h.size() >= 3 && !degenerate) {
        __int128 area2 = 0;
        for (size_t i = 0; i < h.size(); ++i) {
            const Point &a = h[i], &b = h[(i + 1) % h.size()], &c = h[(i + 2) % h.size()];
            __int128 t = orient(a, b, c);
            assert(boundary ? t >= 0 : t > 0);
            area2 += cross(a, b);
        }
        assert(area2 > 0);
    }
}

int main() {
    mt19937_64 rng(2195);
    for (int it = 0; it < 6000; ++it) {
        int n = 1 + rng() % 9;
        int r = 1 + rng() % 4;
        int mode = rng() % 4;
        vector<Point> pts;
        for (int i = 0; i < n; ++i) {
            long long x = (long long)(rng() % (2 * r + 1)) - r;
            long long y = (long long)(rng() % (2 * r + 1)) - r;
            if (mode == 1) y = 2 * x + 1;   // all collinear
            if (mode == 2) x = 0;           // vertical line
            pts.push_back({x, y});
        }
        if (mode == 3 && n > 1) pts.back() = pts.front();  // a duplicate
        check(pts, false);
        check(pts, true);
    }
    // exact arithmetic at the limits: (0, 0) lies on the diagonal, (1, 0) does not.
    const long long B = 1000000000;
    vector<Point> big = {{-B, -B}, {B, B}, {-B, B}, {B, -B}, {0, 0}, {B, 0}, {0, -B}};
    check(big, false);
    check(big, true);
    assert(convex_hull(big).size() == 4 && convex_hull_boundary(big).size() == 6);
    vector<Point> tri = {{-B, -B}, {B, B - 1}, {-B, B}, {0, 0}};
    check(tri, true);
    assert(convex_hull_boundary(tri).size() == 3);  // (0, 0) is strictly inside
    // the sample of CSES 2195: 3 corners, 4 boundary points
    vector<Point> s = {{2, 1}, {2, 5}, {3, 3}, {4, 3}, {4, 4}, {6, 3}};
    assert(convex_hull(s).size() == 3 && convex_hull_boundary(s).size() == 4);
    cout << "convex-hull: all tests passed\n";
    return 0;
}
