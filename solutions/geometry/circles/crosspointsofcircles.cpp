// Problem: Cross Points of Circles (CGL_7_E)
// Judge: AOJ
// Source URL: https://onlinejudge.u-aizu.ac.jp/problems/CGL_7_E
// Topic: geometry, circle-circle intersection
// Idea: tangent_count decides with exact integers whether the circles touch (one point) or cross (two points);
// the chord's midpoint is at distance (d^2 + r1^2 - r2^2) / (2d) from c1 along c1 -> c2, the half-chord is
// sqrt(K) / (2d) with the integer K = ((r1 + r2)^2 - d^2) (d^2 - (r1 - r2)^2), so the only rounding is one sqrt
// and a few divisions (templates/geometry/circles.cpp).
// Limits: |c1x|, |c1y|, |c2x|, |c2y| <= 1e4, 1 <= r <= 1e4, different centers, at least one common point; O(1).

#include <cmath>
#include <cstdio>
#include <utility>
#include <vector>

using namespace std;

using ll = long long;
using i128 = __int128;
using ld = long double;

struct Point {
    ll x, y;
};
Point operator-(const Point &a, const Point &b) { return {a.x - b.x, a.y - b.y}; }
i128 norm2(const Point &u) { return (i128)u.x * u.x + (i128)u.y * u.y; }

struct PointF {
    ld x, y;
};
PointF operator+(const PointF &a, const PointF &b) { return {a.x + b.x, a.y + b.y}; }
PointF operator-(const PointF &a, const PointF &b) { return {a.x - b.x, a.y - b.y}; }
PointF operator*(const PointF &a, ld k) { return {a.x * k, a.y * k}; }
PointF to_f(const Point &p) { return {(ld)p.x, (ld)p.y}; }
PointF perp(const PointF &u) { return {-u.y, u.x}; }

struct Circle {
    Point c;
    ll r;
};

int tangent_count(const Circle &A, const Circle &B) {
    i128 d2 = norm2(B.c - A.c), s = (i128)A.r + B.r, t = (i128)A.r - B.r;
    if (d2 == 0 && t == 0) return -1;
    if (d2 > s * s) return 4;
    if (d2 == s * s) return 3;
    if (d2 > t * t) return 2;
    if (d2 == t * t) return 1;
    return 0;
}

vector<PointF> circle_circle(const Circle &A, const Circle &B) {
    int t = tangent_count(A, B);
    if (t == -1 || t == 0 || t == 4) return {};
    Point v = B.c - A.c;
    i128 d2 = norm2(v), ra = A.r, rb = B.r;
    PointF mid = to_f(A.c) + to_f(v) * ((ld)(d2 + ra * ra - rb * rb) / (ld)(2 * d2));
    if (t == 1 || t == 3) return {mid};
    i128 K = ((ra + rb) * (ra + rb) - d2) * (d2 - (ra - rb) * (ra - rb));
    ld h = sqrtl((ld)K) / (ld)(2 * d2);
    return {mid + perp(to_f(v)) * h, mid - perp(to_f(v)) * h};
}

int main() {
    Circle A, B;
    if (scanf("%lld %lld %lld %lld %lld %lld", &A.c.x, &A.c.y, &A.r, &B.c.x, &B.c.y, &B.r) != 6) return 0;
    vector<PointF> p = circle_circle(A, B);
    if (p.empty()) return 0;                            // excluded by the statement
    if (p.size() == 1) p.push_back(p[0]);
    // Equal x happens exactly when c1 and c2 have the same y: then perp(v).x = 0 and both x are the same number.
    if (p[1].x < p[0].x || (p[1].x == p[0].x && p[1].y < p[0].y)) swap(p[0], p[1]);
    printf("%.10Lf %.10Lf %.10Lf %.10Lf\n", p[0].x, p[0].y, p[1].x, p[1].y);
    return 0;
}
