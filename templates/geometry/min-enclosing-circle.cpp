// Template: minimum enclosing circle (Welzl's randomized incremental algorithm) with exact integer predicates
// Signal: the smallest circle that contains every point; "one antenna / one depot that covers all houses with the
//         smallest range"; the Euclidean 1-center; which points lie on that circle.
// Assumes: integer coordinates with |x|, |y| <= 5 * 10^8 (every predicate is exact in __int128); the points are in a
//          0-based vector<Point>, n >= 1, duplicates allowed. The circle is stored by its support: the 1, 2 or 3
//          input points that define it (one point, a diameter, or the circle through three points).
// Exposes: Point, Circle {k, p[3]}, side(C, q) in {1 inside, 0 on the circle, -1 outside},
//          min_enclosing_circle(pts) (shuffles a copy), center_radius(C) -> long double {x, y, r} for printing.
// Complexity: expected O(n) time (at most 10n side tests in expectation, see the page), O(n) memory for the copy.
// Main trap: skipping the random shuffle (O(n^2) on points sorted by distance, worse on adversarial orders), and
//            deciding "inside / on the circle" with doubles and an epsilon.
// Demo input: n, then n lines "x y". Demo output: the center and the radius with 6 decimals.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/geometry/minimum-enclosing-circle/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/geometry/minimum-enclosing-circle/minimumenclosingcircle/

#include <algorithm>
#include <chrono>
#include <cmath>
#include <cstdio>
#include <iostream>
#include <random>
#include <vector>

using namespace std;

using ll = long long;
using i128 = __int128;

struct Point {
    ll x, y;
};
bool operator==(const Point& a, const Point& b) { return a.x == b.x && a.y == b.y; }

// cross(b - o, c - o) > 0: o, b, c counter-clockwise. dot(b - o, c - o): the angle b o c is obtuse when < 0.
i128 cross(const Point& o, const Point& b, const Point& c) { return (i128)(b.x - o.x) * (c.y - o.y) - (i128)(b.y - o.y) * (c.x - o.x); }
i128 dot(const Point& o, const Point& b, const Point& c) { return (i128)(b.x - o.x) * (c.x - o.x) + (i128)(b.y - o.y) * (c.y - o.y); }

struct Circle {
    int k = 0;        // 0: empty, 1: the point p[0], 2: the circle with diameter p[0] p[1], 3: through p[0], p[1], p[2]
    Point p[3];
};

// 1 if q is strictly inside C, 0 if q is on the circle, -1 if q is outside.
int side(const Circle& C, const Point& q) {
    if (C.k == 0) return -1;
    if (C.k == 1) return q == C.p[0] ? 0 : -1;
    if (C.k == 2) {                                   // Thales: angle p0 q p1 > 90 degrees <=> inside
        i128 d = dot(q, C.p[0], C.p[1]);
        return d < 0 ? 1 : d == 0 ? 0 : -1;
    }
    const Point &a = C.p[0], &b = C.p[1], &c = C.p[2];
    i128 ax = a.x - q.x, ay = a.y - q.y, bx = b.x - q.x, by = b.y - q.y, cx = c.x - q.x, cy = c.y - q.y;
    i128 det = (ax * ax + ay * ay) * (bx * cy - by * cx) + (bx * bx + by * by) * (cx * ay - cy * ax) +
               (cx * cx + cy * cy) * (ax * by - ay * bx);  // in-circle determinant, > 0 inside for a, b, c ccw
    if (cross(a, b, c) < 0) det = -det;
    return det > 0 ? 1 : det == 0 ? 0 : -1;
}

Circle min_enclosing_circle(vector<Point> pts) {
    static mt19937_64 rng(chrono::steady_clock::now().time_since_epoch().count());
    shuffle(pts.begin(), pts.end(), rng);             // the expected O(n) bound needs a random order
    Circle C;
    int n = pts.size();
    for (int i = 0; i < n; ++i) {
        if (side(C, pts[i]) >= 0) continue;
        C.k = 1, C.p[0] = pts[i];                     // pts[i] is on the circle of pts[0..i]
        for (int j = 0; j < i; ++j) {
            if (side(C, pts[j]) >= 0) continue;
            C.k = 2, C.p[0] = pts[i], C.p[1] = pts[j];  // pts[i] and pts[j] are on it
            for (int k = 0; k < j; ++k) {
                if (side(C, pts[k]) >= 0) continue;
                C.k = 3, C.p[0] = pts[i], C.p[1] = pts[j], C.p[2] = pts[k];
            }
        }
    }
    return C;
}

struct CenterRadius {
    long double x, y, r;
};

// Only for printing: the predicates above never use these rounded numbers.
CenterRadius center_radius(const Circle& C) {
    const Point& a = C.p[0];
    if (C.k == 1) return {(long double)a.x, (long double)a.y, 0};
    if (C.k == 2) {
        const Point& b = C.p[1];
        long double dx = b.x - a.x, dy = b.y - a.y;
        return {(a.x + b.x) / 2.0L, (a.y + b.y) / 2.0L, sqrtl(dx * dx + dy * dy) / 2};
    }
    long double bx = C.p[1].x - a.x, by = C.p[1].y - a.y, cx = C.p[2].x - a.x, cy = C.p[2].y - a.y;
    long double d = 2 * (bx * cy - by * cx), B = bx * bx + by * by, D = cx * cx + cy * cy;
    long double ux = (cy * B - by * D) / d, uy = (bx * D - cx * B) / d;
    return {a.x + ux, a.y + uy, sqrtl(ux * ux + uy * uy)};
}

int main() {
    int n;
    if (!(cin >> n)) return 0;
    vector<Point> pts(n);
    for (auto& p : pts) cin >> p.x >> p.y;
    CenterRadius c = center_radius(min_enclosing_circle(pts));
    printf("%.6Lf %.6Lf %.6Lf\n", c.x, c.y, c.r);
    return 0;
}
