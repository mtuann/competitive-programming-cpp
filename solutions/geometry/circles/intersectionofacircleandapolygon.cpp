// Problem: Intersection of a Circle and a Polygon (CGL_7_H)
// Judge: AOJ
// Source URL: https://onlinejudge.u-aizu.ac.jp/problems/CGL_7_H
// Topic: geometry, circle-polygon intersection area (signed triangle-disc pieces)
// Idea: like the shoelace formula, sum over the edges p_i -> p_{i+1} the signed area of (disc) and (triangle
// center, p_i, p_{i+1}). Cut each edge where it crosses the circle: a piece inside adds its triangle, a piece
// outside adds the circular sector with the same angle. Parts outside the polygon cancel by sign
// (templates/geometry/circles.cpp, disc_triangle_area).
// Limits: 3 <= n <= 100, 1 <= r <= 100, |x|, |y| <= 100, the circle is centered at (0, 0); O(n).

#include <cmath>
#include <cstdio>
#include <vector>

using namespace std;

using ld = long double;

struct PointF {
    ld x, y;
};
PointF operator+(const PointF &a, const PointF &b) { return {a.x + b.x, a.y + b.y}; }
PointF operator-(const PointF &a, const PointF &b) { return {a.x - b.x, a.y - b.y}; }
PointF operator*(const PointF &a, ld k) { return {a.x * k, a.y * k}; }
ld dotf(const PointF &u, const PointF &v) { return u.x * v.x + u.y * v.y; }
ld crossf(const PointF &u, const PointF &v) { return u.x * v.y - u.y * v.x; }

ld disc_triangle_area(const PointF &a, const PointF &b, ld r) {
    PointF d = b - a;
    ld A = dotf(d, d), B = dotf(a, d), C = dotf(a, a) - r * r;
    if (A == 0) return 0;
    ld disc = B * B - A * C;
    if (disc <= 0) return r * r * atan2l(crossf(a, b), dotf(a, b)) / 2;
    ld ts[4] = {0, 0, 0, 1}, s = sqrtl(disc);
    int m = 1;
    for (ld t : {(-B - s) / A, (-B + s) / A})
        if (0 < t && t < 1) ts[m++] = t;
    ts[m++] = 1;
    ld res = 0;
    for (int i = 0; i + 1 < m; ++i) {
        PointF p = a + d * ts[i], q = a + d * ts[i + 1], mid = (p + q) * 0.5L;
        if (dotf(mid, mid) < r * r) res += crossf(p, q) / 2;
        else res += r * r * atan2l(crossf(p, q), dotf(p, q)) / 2;
    }
    return res;
}

int main() {
    int n;
    ld r;
    if (scanf("%d %Lf", &n, &r) != 2) return 0;
    vector<PointF> p(n);
    for (auto &q : p) scanf("%Lf %Lf", &q.x, &q.y);
    ld s = 0;
    for (int i = 0; i < n; ++i) s += disc_triangle_area(p[i], p[(i + 1) % n], r);
    printf("%.12Lf\n", fabsl(s));
    return 0;
}
