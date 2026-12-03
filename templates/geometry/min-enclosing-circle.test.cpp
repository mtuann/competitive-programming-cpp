// Stress test for min-enclosing-circle.cpp:
//  1. side() against an independent rational computation of the circumcenter (small coordinates);
//  2. min_enclosing_circle() against a brute force that uses a different characterisation of the answer:
//     the minimum circle is the circle with diameter a b that contains every point, or the circle through a
//     non-obtuse triangle a b c that contains every point (its center lies in the triangle); O(n^4);
//  3. ties: lattice points on x^2 + y^2 = 25 and 1105^2 (many cocircular points), collinear sets, duplicates;
//  4. large coordinates (|x|, |y| <= 5e8): every point inside, and two runs with different shuffles agree.
#define main template_demo_main
#include "min-enclosing-circle.cpp"
#undef main

#include <cassert>

mt19937_64 trng(20261203);
ll rnd(ll lo, ll hi) { return lo + (ll)(trng() % (unsigned long long)(hi - lo + 1)); }

// Same circle? (support points of each lie on the other; for two diameters that forces equal diameters)
bool same_circle(const Circle& A, const Circle& B) {
    for (int t = 0; t < A.k; ++t)
        if (side(B, A.p[t]) != 0) return false;
    for (int t = 0; t < B.k; ++t)
        if (side(A, B.p[t]) != 0) return false;
    return true;
}

Circle brute(const vector<Point>& pts) {
    int n = pts.size();
    bool all_same = true;
    for (auto& p : pts) all_same &= p == pts[0];
    if (all_same) return Circle{1, {pts[0]}};
    for (int a = 0; a < n; ++a)
        for (int b = a + 1; b < n; ++b) {
            if (pts[a] == pts[b]) continue;
            bool ok = true;
            for (auto& q : pts) ok &= dot(q, pts[a], pts[b]) <= 0;
            if (ok) return Circle{2, {pts[a], pts[b]}};
        }
    for (int a = 0; a < n; ++a)
        for (int b = a + 1; b < n; ++b)
            for (int c = b + 1; c < n; ++c) {
                const Point &A = pts[a], &B = pts[b], &C = pts[c];
                if (cross(A, B, C) == 0) continue;
                if (dot(A, B, C) < 0 || dot(B, A, C) < 0 || dot(C, A, B) < 0) continue;  // obtuse: center outside
                Circle K{3, {A, B, C}};
                bool ok = true;
                for (auto& q : pts) ok &= side(K, q) >= 0;
                if (ok) return K;
            }
    assert(false);
    return Circle{};
}

// Rational check of side() for a circle through three non-collinear points: with b, c, q taken relative to a,
// the center is U / d with U = (cy B - by D, bx D - cx B), d = 2 (bx cy - by cx); compare |d q - U|^2 with |U|^2.
int side_rational(Point a, Point b, Point c, Point q) {
    ll bx = b.x - a.x, by = b.y - a.y, cx = c.x - a.x, cy = c.y - a.y, qx = q.x - a.x, qy = q.y - a.y;
    ll B = bx * bx + by * by, D = cx * cx + cy * cy, d = 2 * (bx * cy - by * cx);
    ll ux = cy * B - by * D, uy = bx * D - cx * B;
    ll lhs = (d * qx - ux) * (d * qx - ux) + (d * qy - uy) * (d * qy - uy), rhs = ux * ux + uy * uy;
    return lhs < rhs ? 1 : lhs == rhs ? 0 : -1;
}

void check_against_brute(const vector<Point>& pts) {
    Circle C = min_enclosing_circle(pts), B = brute(pts);
    for (auto& q : pts) assert(side(C, q) >= 0);
    assert(same_circle(C, B));
    for (auto& q : pts) assert(side(C, q) == side(B, q));
}

int main() {
    // 1. side() against the rational center
    for (int it = 0; it < 200000; ++it) {
        Point a{rnd(-6, 6), rnd(-6, 6)}, b{rnd(-6, 6), rnd(-6, 6)}, c{rnd(-6, 6), rnd(-6, 6)}, q{rnd(-8, 8), rnd(-8, 8)};
        if (cross(a, b, c) == 0) continue;
        Circle K{3, {a, b, c}};
        assert(side(K, q) == side_rational(a, b, c, q));
        assert(side(K, a) == 0 && side(K, b) == 0 && side(K, c) == 0);
        if (a == b) continue;
        Circle D{2, {a, b}};
        ll lhs = (2 * q.x - a.x - b.x) * (2 * q.x - a.x - b.x) + (2 * q.y - a.y - b.y) * (2 * q.y - a.y - b.y);
        ll rhs = (a.x - b.x) * (a.x - b.x) + (a.y - b.y) * (a.y - b.y);
        assert(side(D, q) == (lhs < rhs ? 1 : lhs == rhs ? 0 : -1));
    }
    // 2. random small sets (many ties on a 11 x 11 grid) against the brute force
    for (int it = 0; it < 30000; ++it) {
        int n = rnd(1, 9), r = rnd(1, 5);
        vector<Point> pts(n);
        for (auto& p : pts) p = {rnd(-r, r), rnd(-r, r)};
        check_against_brute(pts);
    }
    for (int it = 0; it < 300; ++it) {
        int n = rnd(10, 40);
        vector<Point> pts(n);
        for (auto& p : pts) p = {rnd(-1000, 1000), rnd(-1000, 1000)};
        check_against_brute(pts);
    }
    // 3. cocircular lattice points, collinear points, duplicates
    for (ll R : {5LL, 1105LL}) {
        vector<Point> ring;
        for (ll x = -R; x <= R; ++x)
            for (ll y = -R; y <= R; ++y)
                if (x * x + y * y == R * R) ring.push_back({x, y});
        if (R == 1105) assert(ring.size() == 108);
        for (int it = 0; it < 200; ++it) {
            vector<Point> pts;
            for (auto& p : ring)
                if (trng() % 3 == 0) pts.push_back(p);
            int extra = rnd(0, 5);
            for (int e = 0; e < extra; ++e) pts.push_back({rnd(-R / 2, R / 2), rnd(-R / 2, R / 2)});
            if (pts.empty()) continue;
            if (pts.size() <= 40) check_against_brute(pts);
            Circle C = min_enclosing_circle(pts);
            for (auto& q : pts) assert(side(C, q) >= 0);
            assert(same_circle(C, min_enclosing_circle(pts)));
        }
        Circle C = min_enclosing_circle(ring);     // the whole ring: every ring point on the circle
        for (auto& q : ring) assert(side(C, q) == 0);
    }
    for (int it = 0; it < 2000; ++it) {
        int n = rnd(1, 8);
        ll dx = rnd(-3, 3), dy = rnd(-3, 3), x0 = rnd(-5, 5), y0 = rnd(-5, 5);
        vector<Point> pts(n);
        for (auto& p : pts) {
            ll t = rnd(-4, 4);
            p = {x0 + t * dx, y0 + t * dy};
        }
        check_against_brute(pts);
    }
    // 4. large coordinates
    const ll L = 500000000;
    for (int it = 0; it < 30; ++it) {
        int n = rnd(1, 3000);
        vector<Point> pts(n);
        for (auto& p : pts) p = {rnd(-L, L), rnd(-L, L)};
        if (it % 3 == 0)
            for (auto& p : pts) p.x = it % 2 ? L : -L;            // a vertical segment
        if (it % 5 == 0) pts[0] = {L, L}, pts[n - 1] = {-L, -L};
        Circle C = min_enclosing_circle(pts);
        for (auto& q : pts) assert(side(C, q) >= 0);
        assert(same_circle(C, min_enclosing_circle(pts)));
        if (n <= 40) check_against_brute(pts);
    }
    // the page's sample (Library Checker): support and center
    vector<Point> s = {{-1, 1}, {0, 0}, {0, -1}, {1, 3}, {1, -2}, {2, 0}, {3, 2}, {4, 1}};
    Circle C = min_enclosing_circle(s);
    string flags;
    for (auto& q : s) flags += side(C, q) == 0 ? '1' : '0';
    assert(flags == "10011001");
    CenterRadius cr = center_radius(C);
    assert(fabsl(cr.x - 1.5L) < 1e-12L && fabsl(cr.y - 0.5L) < 1e-12L && fabsl(cr.r * cr.r - 6.5L) < 1e-9L);
    puts("min-enclosing-circle: all tests passed");
    return 0;
}
