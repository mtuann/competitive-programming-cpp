// Template: circle primitives (circle-line and circle-circle intersection, tangents from a point, common tangents,
//           circumcircle and incircle, circle-circle and circle-polygon intersection areas)
// Signal: "cross points of a circle and a line / of two circles", "how many common tangents", "tangent lines from a
//         point", "circle through three points", "inscribed circle", "area covered by both", "area of the polygon
//         inside the circle".
// Assumes: integer centers, radii and points, |x|, |y| <= 1e9 and 1 <= r <= 1e9 (circle_case, tangent_count,
//          common_tangents and circle_circle also take r = 0, a point); Point, dot, cross, norm2 are the
//          exact __int128 primitives of geometry-primitives.cpp (Vector And Orientation). Every DECISION (how many
//          points, tangent or not, inside or not) is an exact integer sign; only the constructed points, lengths and
//          areas are long double (PointF). Polygons are 0-based vector<Point>, either orientation.
// Exposes: Point, PointF, Circle {c, r}, CircleF {c, r}; circle_line_count, circle_line (two points sorted along
//          a -> b), circle_case (0..4, -1 for the same circle), tangent_count, circle_circle (first point left of
//          A -> B), tangents_from_point, common_tangents (pairs: point on A, point on B), circumcircle, incircle,
//          circle_circle_area, circle_polygon_area.
// Complexity: O(1) time and memory per primitive; circle_polygon_area O(n).
// Main trap: deciding tangency or containment with doubles and an epsilon (a touching pair reads as 0 or 2
//            points), sqrt of a radicand that rounding made negative (NaN), and acos of a value just above 1.
// Demo input: AOJ CGL_7_E, "c1x c1y c1r" and "c2x c2y c2r" with at least one common point.
// Demo output: the cross points x1 y1 x2 y2, smaller x first (then smaller y), a tangent point twice.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/geometry/circles/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/geometry/circles/crosspointsofcircles/

#include <algorithm>
#include <cmath>
#include <cstdio>
#include <iostream>
#include <utility>
#include <vector>

using namespace std;

using ll = long long;
using i128 = __int128;
using ld = long double;

// ---- exact primitives (as in geometry-primitives.cpp) ----
struct Point {
    ll x, y;
};
Point operator+(const Point &a, const Point &b) { return {a.x + b.x, a.y + b.y}; }
Point operator-(const Point &a, const Point &b) { return {a.x - b.x, a.y - b.y}; }
i128 dot(const Point &u, const Point &v) { return (i128)u.x * v.x + (i128)u.y * v.y; }
i128 cross(const Point &u, const Point &v) { return (i128)u.x * v.y - (i128)u.y * v.x; }
i128 norm2(const Point &u) { return dot(u, u); }

// ---- constructed points ----
struct PointF {
    ld x, y;
};
PointF operator+(const PointF &a, const PointF &b) { return {a.x + b.x, a.y + b.y}; }
PointF operator-(const PointF &a, const PointF &b) { return {a.x - b.x, a.y - b.y}; }
PointF operator*(const PointF &a, ld k) { return {a.x * k, a.y * k}; }
PointF to_f(const Point &p) { return {(ld)p.x, (ld)p.y}; }
PointF perp(const PointF &u) { return {-u.y, u.x}; }  // u turned 90 degrees counter-clockwise
ld dotf(const PointF &u, const PointF &v) { return u.x * v.x + u.y * v.y; }
ld crossf(const PointF &u, const PointF &v) { return u.x * v.y - u.y * v.x; }

struct Circle {
    Point c;
    ll r;
};
struct CircleF {
    PointF c;
    ld r;
};

// ---- circle and line ----
// Common points of C and the line through a != b: 2, 1 (tangent) or 0. dist^2 = cross^2 / |w|^2 against r^2.
int circle_line_count(const Circle &C, const Point &a, const Point &b) {
    Point w = b - a;
    i128 cr = cross(w, C.c - a);
    i128 lhs = cr * cr, rhs = (i128)C.r * C.r * norm2(w);  // <= 6.4e37 and 8e36: exact in __int128
    return lhs < rhs ? 2 : lhs == rhs ? 1 : 0;
}

// The points themselves, in the order of the direction a -> b: foot of the perpendicular -/+ the half-chord.
vector<PointF> circle_line(const Circle &C, const Point &a, const Point &b) {
    int k = circle_line_count(C, a, b);
    if (k == 0) return {};
    Point w = b - a;
    i128 w2 = norm2(w), cr = cross(w, C.c - a);
    PointF foot = to_f(a) + to_f(w) * ((ld)dot(C.c - a, w) / (ld)w2);
    if (k == 1) return {foot};
    ld h = sqrtl((ld)((i128)C.r * C.r * w2 - cr * cr)) / (ld)w2;  // radicand is an exact positive integer
    return {foot - to_f(w) * h, foot + to_f(w) * h};
}

// ---- two circles ----
// The case of two circles: 4 apart, 3 touching outside, 2 crossing, 1 touching inside, 0 one strictly inside
// the other (or concentric); -1 for the same circle. Compares d^2 with (rA + rB)^2 and (rA - rB)^2.
int circle_case(const Circle &A, const Circle &B) {
    i128 d2 = norm2(B.c - A.c), s = (i128)A.r + B.r, t = (i128)A.r - B.r;
    if (d2 == 0 && t == 0) return -1;
    if (d2 > s * s) return 4;
    if (d2 == s * s) return 3;
    if (d2 > t * t) return 2;
    if (d2 == t * t) return 1;
    return 0;
}

// Number of common tangent lines (-1: the same circle, infinitely many). For positive radii it is circle_case.
// A circle of radius 0 is a point, and its tangents pass through it: the outer and inner pairs coincide, so a
// point outside the other circle has 2, a point on it 1, a point inside 0, and two different points 1.
int tangent_count(const Circle &A, const Circle &B) {
    int t = circle_case(A, B);
    if (t < 0 || (A.r > 0 && B.r > 0)) return t;
    if (t == 4) return A.r + B.r == 0 ? 1 : 2;
    return t == 3 ? 1 : 0;
}

// Common points of two different circles: 0, 1 (tangent) or 2 (the first one is left of A -> B).
// The chord's midpoint is at distance (d^2 + rA^2 - rB^2) / (2d) from A.c along A -> B, the half-chord is
// sqrt(K) / (2d) with K = ((rA + rB)^2 - d^2) (d^2 - (rA - rB)^2) = 4 d^2 rA^2 - (d^2 + rA^2 - rB^2)^2.
vector<PointF> circle_circle(const Circle &A, const Circle &B) {
    int t = circle_case(A, B);
    if (t == -1 || t == 0 || t == 4) return {};
    Point v = B.c - A.c;
    i128 d2 = norm2(v), ra = A.r, rb = B.r;
    PointF mid = to_f(A.c) + to_f(v) * ((ld)(d2 + ra * ra - rb * rb) / (ld)(2 * d2));
    if (t == 1 || t == 3) return {mid};
    i128 K = ((ra + rb) * (ra + rb) - d2) * (d2 - (ra - rb) * (ra - rb));  // both factors > 0, product <= (2 rA rB)^2 <= 4e36
    ld h = sqrtl((ld)K) / (ld)(2 * d2);
    return {mid + perp(to_f(v)) * h, mid - perp(to_f(v)) * h};
}

// ---- tangents ----
// Touching points of the tangent lines from p: 2 if p is outside C, 1 (p itself) if p is on C, 0 if inside.
// With v = p - c and d = |v|: the point is c + v r^2 / d^2 -/+ perp(v) r sqrt(d^2 - r^2) / d^2.
vector<PointF> tangents_from_point(const Circle &C, const Point &p) {
    Point v = p - C.c;
    i128 d2 = norm2(v), r2 = (i128)C.r * C.r;
    if (d2 < r2) return {};
    if (d2 == r2) return {to_f(p)};
    PointF base = to_f(C.c) + to_f(v) * ((ld)r2 / (ld)d2);
    ld h = (ld)C.r * sqrtl((ld)(d2 - r2)) / (ld)d2;
    return {base + perp(to_f(v)) * h, base - perp(to_f(v)) * h};
}

// Common tangent lines of two circles, each as (touching point on A, touching point on B); at a point where
// the circles touch, both are that point. The unit normal n from A.c to its touching point satisfies
// n . v = k with k = rA - rB (outer tangents, both circles on one side) or k = rA + rB (inner tangents):
// n = (k v -/+ sqrt(d^2 - k^2) perp(v)) / d^2. The count is tangent_count(A, B) (none for the same circle).
vector<pair<PointF, PointF>> common_tangents(const Circle &A, const Circle &B) {
    vector<pair<PointF, PointF>> res;
    if (tangent_count(A, B) <= 0) return res;
    Point v = B.c - A.c;
    i128 d2 = norm2(v);
    for (int sg : {1, -1}) {                            // sg = 1 outer, sg = -1 inner
        if (sg == -1 && (A.r == 0 || B.r == 0)) break;  // a point: the inner pair is the outer pair
        i128 k = (i128)A.r - sg * (i128)B.r, h2 = d2 - k * k;
        if (h2 < 0) continue;
        ld s = sqrtl((ld)h2);
        for (int side : {1, -1}) {
            PointF n = (to_f(v) * (ld)k + perp(to_f(v)) * (side * s)) * (1 / (ld)d2);
            res.push_back({to_f(A.c) + n * (ld)A.r, to_f(B.c) + n * (ld)(sg * B.r)});
            if (h2 == 0 || A.r + B.r == 0) break;       // the two tangents coincide
        }
    }
    return res;
}

// ---- triangle circles (a, b, c not collinear) ----
// Circumcircle: the center O solves |O - a| = |O - b| = |O - c|; with u = b - a, w = c - a and D = 2 cross(u, w),
// O - a = (w.y |u|^2 - u.y |w|^2, u.x |w|^2 - w.x |u|^2) / D.
CircleF circumcircle(const Point &a, const Point &b, const Point &c) {
    Point u = b - a, w = c - a;
    i128 D = 2 * cross(u, w), U = norm2(u), W = norm2(w);
    PointF o = {(ld)(w.y * U - u.y * W) / (ld)D, (ld)(u.x * W - w.x * U) / (ld)D};
    return {to_f(a) + o, sqrtl(dotf(o, o))};
}

// Incircle: the center is the average of the vertices weighted by the opposite side lengths,
// the radius is twice the area over the perimeter.
CircleF incircle(const Point &a, const Point &b, const Point &c) {
    ld la = sqrtl((ld)norm2(c - b)), lb = sqrtl((ld)norm2(a - c)), lc = sqrtl((ld)norm2(b - a)), per = la + lb + lc;
    PointF o = (to_f(a) * la + to_f(b) * lb + to_f(c) * lc) * (1 / per);
    i128 area2 = cross(b - a, c - a);
    return {o, (ld)(area2 < 0 ? -area2 : area2) / per};
}

// ---- areas ----
// Area of the intersection of two discs: two circular segments cut by the common chord. The half-angle at A.c
// is atan2(sqrt(K), d^2 + rA^2 - rB^2) (no acos, no clamping), and a segment of half-angle t has area
// r^2 (t - sin(2t) / 2).
ld circle_circle_area(const Circle &A, const Circle &B) {
    int t = circle_case(A, B);
    if (t >= 3) return 0;                               // apart or touching outside
    const ld PI = acosl(-1.0L);
    if (t <= 1) {                                       // one disc inside the other (or the same disc)
        ld r = min(A.r, B.r);
        return PI * r * r;
    }
    i128 d2 = norm2(B.c - A.c), ra = A.r, rb = B.r;
    ld sk = sqrtl((ld)(((ra + rb) * (ra + rb) - d2) * (d2 - (ra - rb) * (ra - rb))));
    ld ta = atan2l(sk, (ld)(d2 + ra * ra - rb * rb)), tb = atan2l(sk, (ld)(d2 + rb * rb - ra * ra));
    return (ld)A.r * A.r * (ta - sinl(2 * ta) / 2) + (ld)B.r * B.r * (tb - sinl(2 * tb) / 2);
}

// Signed area of (disc of radius r centered at the origin) and (triangle origin, a, b): positive when the
// origin, a, b turn counter-clockwise. The segment a b is cut where it crosses the circle; a piece inside
// the circle adds its triangle, a piece outside adds the sector of the same angle.
ld disc_triangle_area(const PointF &a, const PointF &b, ld r) {
    PointF d = b - a;
    ld A = dotf(d, d), B = dotf(a, d), C = dotf(a, a) - r * r;
    if (A == 0) return 0;
    ld disc = B * B - A * C;                            // |a + t d|^2 = r^2  <=>  A t^2 + 2 B t + C = 0
    if (disc <= 0) return r * r * atan2l(crossf(a, b), dotf(a, b)) / 2;  // the line misses or touches: a sector
    ld ts[4] = {0, 0, 0, 1}, s = sqrtl(disc);
    int m = 1;
    for (ld t : {(-B - s) / A, (-B + s) / A})
        if (0 < t && t < 1) ts[m++] = t;
    ts[m++] = 1;
    ld res = 0;
    for (int i = 0; i + 1 < m; ++i) {
        PointF p = a + d * ts[i], q = a + d * ts[i + 1], mid = (p + q) * 0.5L;
        if (dotf(mid, mid) < r * r) res += crossf(p, q) / 2;            // inside: the triangle origin, p, q
        else res += r * r * atan2l(crossf(p, q), dotf(p, q)) / 2;       // outside: the sector origin, p, q
    }
    return res;
}

// Area of the part of the simple polygon poly (either orientation) inside the circle C.
ld circle_polygon_area(const Circle &C, const vector<Point> &poly) {
    ld s = 0;
    int n = poly.size();
    for (int i = 0; i < n; ++i) s += disc_triangle_area(to_f(poly[i] - C.c), to_f(poly[(i + 1) % n] - C.c), (ld)C.r);
    return fabsl(s);
}

int main() {
    Circle A, B;
    if (!(cin >> A.c.x >> A.c.y >> A.r >> B.c.x >> B.c.y >> B.r)) return 0;
    vector<PointF> p = circle_circle(A, B);             // the statement guarantees 1 or 2 points
    if (p.size() == 1) p.push_back(p[0]);
    if (p[1].x < p[0].x || (p[1].x == p[0].x && p[1].y < p[0].y)) swap(p[0], p[1]);
    printf("%.10Lf %.10Lf %.10Lf %.10Lf\n", p[0].x, p[0].y, p[1].x, p[1].y);
    return 0;
}
