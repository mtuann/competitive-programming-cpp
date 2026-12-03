// Stress test for geometry-primitives.cpp.
// Checks: cross(a, b, c) and orientation against the 3x3 determinant expanded on absolute coordinates;
//         dot against the law-of-cosines identity |u - v|^2 = |u|^2 + |v|^2 - 2 u.v; antisymmetry and cyclic
//         symmetry of orientation; exact values at |x|, |y| <= 1e9 (4e18 for a shared vertex, 8e18 for two
//         free difference vectors); the double-precision trap of the page (exact cross 1, double gives 0);
//         angle_less against atan2 on small vectors (strict weak order, sorted output in angle order).
#define main template_demo_main
#include "geometry-primitives.cpp"
#undef main

#include <algorithm>
#include <cassert>
#include <climits>
#include <cmath>
#include <random>
#include <vector>

static_assert(sizeof(Point) == 16, "two long long: 16 bytes (memory numbers on the page)");

static mt19937_64 rng(12345);
static long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

// Determinant | ax ay 1 ; bx by 1 ; cx cy 1 | expanded along the last column, in __int128.
static i128 det3(const Point &a, const Point &b, const Point &c) {
    return (i128)a.x * b.y - (i128)b.x * a.y + (i128)b.x * c.y - (i128)c.x * b.y + (i128)c.x * a.y - (i128)a.x * c.y;
}

int main() {
    const long long C = 1000000000;
    // Random checks against the determinant, small and full-range coordinates.
    for (int it = 0; it < 200000; ++it) {
        long long R = it % 2 ? 5 : C;
        Point a{rnd(-R, R), rnd(-R, R)}, b{rnd(-R, R), rnd(-R, R)}, c{rnd(-R, R), rnd(-R, R)};
        i128 cr = cross(a, b, c);
        assert(cr == det3(a, b, c));
        int o = orientation(a, b, c);
        assert(o == (cr > 0) - (cr < 0));
        assert(orientation(b, c, a) == o && orientation(c, a, b) == o);  // cyclic shift keeps the turn
        assert(orientation(b, a, c) == -o);                               // swapping a and b flips it
        Point u = b - a, v = c - a, w = u - v;
        assert(norm2(w) == norm2(u) + norm2(v) - 2 * dot(u, v));
        assert(cross(u, v) == -cross(v, u));
        assert((u + v).x == u.x + v.x && (u + v).y == u.y + v.y);
    }
    // Extremes at |x|, |y| <= 1e9.
    Point A{-C, -C}, B{C, -C}, P{C, C};
    assert(cross(A, B, P) == (i128)4 * C * C);  // shared vertex: at most 4 C^2 = 4e18
    assert((i128)4 * C * C <= LLONG_MAX);
    Point u{2 * C, -2 * C}, v{2 * C, 2 * C};      // two free difference vectors: up to 8 C^2 = 8e18
    assert(cross(u, v) == (i128)8 * C * C && (i128)8 * C * C <= LLONG_MAX);
    const long long L = 1073741823;                // 2^30 - 1: the largest C with 8 C^2 <= LLONG_MAX
    assert((i128)8 * L * L <= LLONG_MAX && (i128)8 * (L + 1) * (L + 1) > LLONG_MAX);
    const long long S = 1518500249;                // the largest C with 4 C^2 <= LLONG_MAX
    assert((i128)4 * S * S <= LLONG_MAX && (i128)4 * (S + 1) * (S + 1) > LLONG_MAX);
    // The double trap from the page: exact cross = 1 (LEFT), double arithmetic gives 0 (TOUCH).
    {
        Point a{-C, -C}, b{999999999, 999999998}, p{C, 999999999};
        assert(cross(a, b, p) == 1 && orientation(a, b, p) == 1);
        // two separate statements: a fused multiply-add (clang may contract one expression) would hide the rounding
        volatile double p1 = (double)(b.x - a.x) * (double)(p.y - a.y);
        volatile double p2 = (double)(b.y - a.y) * (double)(p.x - a.x);
        assert(p1 - p2 == 0.0);
    }
    // Sample of the demo / CSES Point Location Test: LEFT RIGHT TOUCH.
    assert(orientation({1, 1}, {5, 3}, {2, 3}) == 1);
    assert(orientation({1, 1}, {5, 3}, {4, 1}) == -1);
    assert(orientation({1, 1}, {5, 3}, {3, 2}) == 0);
    // Angle order vs atan2 (small integer vectors: distinct angles differ by far more than rounding).
    auto ang = [](const Point &p) {
        double t = atan2((double)p.y, (double)p.x);
        return t < 0 ? t + 2 * M_PI : t;
    };
    for (int it = 0; it < 2000; ++it) {
        int n = (int)rnd(1, 12);
        vector<Point> pts;
        while ((int)pts.size() < n) {
            Point p{rnd(-6, 6), rnd(-6, 6)};
            if (p.x != 0 || p.y != 0) pts.push_back(p);
        }
        for (auto &p : pts)
            for (auto &q : pts) {
                bool same = cross(p, q) == 0 && dot(p, q) > 0;
                if (same) assert(!angle_less(p, q) && !angle_less(q, p));
                else assert(angle_less(p, q) == (ang(p) < ang(q)));
            }
        sort(pts.begin(), pts.end(), angle_less);
        for (int i = 0; i + 1 < n; ++i) assert(ang(pts[i]) <= ang(pts[i + 1]) + 1e-12);
    }
    // cross alone is not an order: (1,0) < (0,1) < (-1,-1) < (1,0) would be a cycle.
    Point e{1, 0}, f{0, 1}, g{-1, -1};
    assert(cross(e, f) > 0 && cross(f, g) > 0 && cross(g, e) > 0);
    assert(angle_less(e, f) && angle_less(f, g) && !angle_less(g, e));
    return 0;
}
